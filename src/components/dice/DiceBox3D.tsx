import {
  forwardRef,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import DiceBox from "@3d-dice/dice-box-threejs";
import { X } from "lucide-react";
import {
  buildThemeCustomColorset,
  MAGNUS_DICE_CUSTOM_TEXTURES,
  mapDiceMaterialToLibrary,
  type Dice3DThemeMaterial,
  type Dice3DVisualConfig,
} from "@/lib/dice3dVisualSettings";
import { Button } from "@/components/ui/button";

interface DiceBox3DProps {
  visualConfig: Dice3DVisualConfig;
  onClose?: () => void;
  onUnavailable: (message: string) => void;
  onReadyChange: (ready: boolean) => void;
}

export type DiceBox3DHandle = {
  rollDice3D: (notation: string) => Promise<void>;
};

interface DiceBoxInstance {
  renderer?: {
    domElement: HTMLCanvasElement;
    render: (...args: unknown[]) => void;
    dispose: () => void;
    forceContextLoss: () => void;
  };
  DiceColors: {
    getTexture: (key: unknown) => unknown;
    loadImage: (path: string) => Promise<HTMLImageElement | undefined>;
  };
  DiceFactory: { createMaterials: (...args: unknown[]) => unknown[] };
  initialize: () => Promise<void>;
  loadAudio: (path: string) => Promise<HTMLAudioElement | undefined>;
  resizeWorld: () => void;
  setDimensions: (size: { x: number; y: number }) => void;
  clearDice: () => void;
  roll: (notation: string) => Promise<unknown>;
}

const INIT_TIMEOUT_MS = 15_000;

function webglAvailable(): boolean {
  try {
    const c = document.createElement("canvas");
    const context = c.getContext("webgl2") || c.getContext("webgl");
    context?.getExtension("WEBGL_lose_context")?.loseContext();
    return context !== null;
  } catch {
    return false;
  }
}

const DICE_BOX_THEME_SURFACE = "taverntable" as const;

const TAVERN_TABLE_FLOOR = {
  textureUrl: (base: string) => `${base}assets/dice-box/textures/wood_table.jpg`,
  color: "#5c3f2a",
  blendMode: "multiply" as const,
};

function registerCustomDiceTextures(box: DiceBoxInstance) {
  const diceColors = box.DiceColors;
  const originalGetTexture = diceColors.getTexture.bind(diceColors);

  diceColors.getTexture = (key: unknown) => {
    if (typeof key === "string" && key in MAGNUS_DICE_CUSTOM_TEXTURES) {
      return { ...MAGNUS_DICE_CUSTOM_TEXTURES[key] };
    }
    return originalGetTexture(key);
  };
}

function patchDiceFactoryMaterials(box: DiceBoxInstance, material: Dice3DThemeMaterial) {
  const factory = box.DiceFactory;

  const libMaterial = mapDiceMaterialToLibrary(material);
  const envMapIntensity =
    libMaterial === "metal" ? 0.85 : libMaterial === "glass" ? 0.55 : libMaterial === "wood" ? 0.22 : 0;

  const original = factory.createMaterials.bind(factory);
  factory.createMaterials = (...args: unknown[]) => {
    const materials = original(...args) as Array<{
      isMeshStandardMaterial?: boolean;
      envMapIntensity?: number;
      roughness?: number;
      metalness?: number;
    }>;

    for (const mat of materials) {
      if (!mat?.isMeshStandardMaterial) continue;
      mat.envMapIntensity = envMapIntensity;
      if (libMaterial === "metal") {
        mat.roughness = 0.35;
        mat.metalness = 0.78;
      } else if (libMaterial === "glass") {
        mat.roughness = 0.08;
        mat.metalness = 0.04;
      } else if (libMaterial === "wood") {
        mat.roughness = 0.9;
        mat.metalness = 0;
      } else {
        mat.roughness = 0.65;
        mat.metalness = 0;
      }
    }
    return materials;
  };
}

function requireAsset<T>(load: (path: string) => Promise<T | undefined>) {
  return async (path: string) => {
    const asset = await load(path);
    if (!asset) throw new Error(`Nie udało się wczytać zasobu kości 3D: ${path}`);
    return asset;
  };
}

function disposeDiceBox(box: DiceBoxInstance | undefined) {
  const renderer = box?.renderer;
  if (!renderer) return;
  // clearDice and an already queued frame can call render after teardown.
  renderer.render = () => undefined;
  try {
    box.clearDice();
  } finally {
    renderer.domElement.remove();
    renderer.dispose();
    renderer.forceContextLoss();
  }
}

const DiceBox3D = forwardRef<DiceBox3DHandle, DiceBox3DProps>(function DiceBox3D(
  { visualConfig, onClose, onUnavailable, onReadyChange },
  ref,
) {
  const reactId = useId().replace(/:/g, "");
  const containerId = `dice-box-${reactId}`;
  const containerRef = useRef<HTMLDivElement>(null);
  const rollRef = useRef<DiceBox3DHandle["rollDice3D"]>();
  const [ready, setReady] = useState(false);
  const [mobile, setMobile] = useState(() => window.matchMedia("(max-width: 767px)").matches);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const onChange = () => setMobile(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useImperativeHandle(ref, () => ({
    rollDice3D: async (notation) => {
      if (!rollRef.current) throw new Error("Stół 3D nie jest gotowy");
      await rollRef.current(notation);
    },
  }), []);

  useLayoutEffect(() => {
    onReadyChange(false);
    setReady(false);
    const container = containerRef.current;
    if (!container || !webglAvailable()) {
      onUnavailable("WebGL jest niedostępny w tej przeglądarce.");
      return;
    }

    let box: DiceBoxInstance | undefined;
    let cancelled = false;
    let observer: ResizeObserver | undefined;
    let removeContextListener: (() => void) | undefined;
    let rolling = false;

    const cleanup = () => {
      if (cancelled) return;
      cancelled = true;
      window.clearTimeout(initTimeout);
      rollRef.current = undefined;
      observer?.disconnect();
      removeContextListener?.();
      disposeDiceBox(box);
    };

    const fail = (message: string) => {
      if (cancelled) return;
      onUnavailable(message);
      cleanup();
    };

    const initTimeout = window.setTimeout(
      () => fail("Ładowanie stołu 3D trwało zbyt długo."),
      INIT_TIMEOUT_MS,
    );

    const resize = () => {
      if (cancelled || rolling || !box?.renderer) return;
      const { clientWidth: width, clientHeight: height } = container;
      const canvas = box.renderer.domElement;
      if (!width || !height || (canvas.width === width && canvas.height === height)) return;
      try {
        box.setDimensions({ x: width, y: height });
      } catch {
        fail("Nie udało się dopasować rozmiaru stołu 3D.");
      }
    };

    void (async () => {
      try {
        const customColorset = buildThemeCustomColorset(visualConfig);
        const instance: DiceBoxInstance = new DiceBox(`#${containerId}`, {
          assetPath: `${import.meta.env.BASE_URL}assets/dice-box/`,
          sounds: visualConfig.sounds,
          shadows: visualConfig.shadows,
          theme_surface: DICE_BOX_THEME_SURFACE,
          color_spotlight: 0xffeedd,
          light_intensity: 1,
          gravity_multiplier: 400,
          baseScale: mobile ? 70 : 100,
          theme_customColorset: customColorset,
          theme_colorset: "white",
          theme_texture: "",
          theme_material: customColorset.material,
        });
        box = instance;

        registerCustomDiceTextures(instance);
        // This package swallows asset errors and installs an anonymous resize listener.
        instance.DiceColors.loadImage = requireAsset(instance.DiceColors.loadImage.bind(instance.DiceColors));
        instance.loadAudio = requireAsset(instance.loadAudio.bind(instance));
        instance.resizeWorld = () => undefined;

        const initialization = instance.initialize();
        const canvas = instance.renderer?.domElement;
        if (canvas) {
          const onContextLost = () => fail("Utracono połączenie ze stołem 3D.");
          canvas.addEventListener("webglcontextlost", onContextLost);
          removeContextListener = () => canvas.removeEventListener("webglcontextlost", onContextLost);
        }
        await initialization;
        if (cancelled) return;
        if (!canvas) throw new Error("Brak płótna stołu 3D");
        window.clearTimeout(initTimeout);

        canvas.style.backgroundColor = "transparent";
        patchDiceFactoryMaterials(instance, visualConfig.themeMaterial);

        observer = new ResizeObserver(resize);
        observer.observe(container);
        rollRef.current = async (notation) => {
          rolling = true;
          try {
            await instance.roll(notation);
          } finally {
            rolling = false;
            resize();
          }
        };
        setReady(true);
        onReadyChange(true);
      } catch {
        fail("Nie udało się wczytać stołu 3D.");
      }
    })();

    return cleanup;
  }, [containerId, mobile, onReadyChange, onUnavailable, visualConfig]);

  const floor = TAVERN_TABLE_FLOOR;
  const tableTextureUrl = floor.textureUrl(import.meta.env.BASE_URL);

  return (
    <div
      className="animate-slide-down flex min-h-0 flex-1 flex-col overflow-hidden border-0 bg-[#0e0d0b] shadow-none"
      style={{
        background: "linear-gradient(180deg, #0e0d0b 0%, #050504 100%)",
      }}
    >
      {onClose && (
        <div className="flex shrink-0 items-center justify-between border-b border-foreground/10 px-3 py-2">
          <span className="text-sm font-semibold text-foreground/90">Rzut 3D</span>
          <div className="flex items-center gap-1">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="px-2 text-muted-foreground hover:text-foreground"
              onClick={onClose}
              aria-label="Zamknij 3D"
            >
              <span className="sr-only">Zamknij 3D</span>
              <X className="h-4 w-4" aria-hidden />
            </Button>
          </div>
        </div>
      )}

      <div className="relative min-h-0 flex-1 p-0">
        <div
          id={containerId}
          ref={containerRef}
          className="absolute inset-0 overflow-hidden [&_canvas]:block [&_canvas]:h-full [&_canvas]:min-h-0 [&_canvas]:w-full [&_canvas]:bg-transparent"
          style={{
            touchAction: "manipulation",
            // The floor colour multiplied into the wood keeps the table as dark as the UI around it.
            backgroundColor: floor.color,
            backgroundImage: `url(${tableTextureUrl})`,
            backgroundSize: "auto",
            backgroundPosition: "center",
            backgroundRepeat: "repeat",
            backgroundBlendMode: floor.blendMode,
          }}
        />
        {!ready && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-muted-foreground" role="status">
            Ładowanie stołu 3D…
          </div>
        )}
      </div>
    </div>
  );
});

export default DiceBox3D;

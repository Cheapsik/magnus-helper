import { Suspense, lazy, useCallback, useEffect, useState } from "react";
import { Copy, Crop, Eye, EyeOff, ImagePlus, Loader2, Pencil, Plus, Presentation, RefreshCw, Share2, Trash2, UserMinus } from "lucide-react";
import { Entrance } from "@/components/motion/Entrance";
import { toast } from "sonner";
import { useCampaigns } from "@/context/CampaignContext";
import { useAuth } from "@/context/AuthContext";
import {
  type Material,
  type Member,
  type SharedCampaign,
  MAX_IMAGE_SIDE,
  deleteMaterial,
  enableSharing,
  getInviteToken,
  getSharedCampaign,
  hideMaterial,
  imageUrls,
  keepSignedUrls,
  inviteUrl,
  listMaterials,
  listMembers,
  regenerateInvite,
  removeMember,
  saveMaterial,
  shareMaterial,
} from "@/lib/sharedCampaigns";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MaterialViewer } from "@/components/materials/MaterialViewer";
import { FileDropZone } from "@/components/media/FileDropZone";
import { canvasToJpeg } from "@/lib/images";
import { markdownToPlainText } from "@/lib/markdownText";
import { mentionsAsLabels } from "@/components/mention/mentionUtils";

const ImageCropDialog = lazy(() => import("@/components/media/ImageCropDialog"));
const RichTextEditor = lazy(() => import("@/components/editor/RichTextEditor"));

/** The database refuses a longer text (see the player materials migration). */
const MAX_BODY_CHARS = 20000;
import { confirmDialog } from "@/components/ui/dialogs";

/** Rejects photos straight off a camera that would only be downscaled anyway after a long upload. */
const MAX_SOURCE_BYTES = 25 * 1024 * 1024;

const fail = (e: unknown) => toast.error(e instanceof Error ? e.message : "Coś poszło nie tak");

export default function MaterialsPage() {
  const { activeCampaign } = useCampaigns();
  const { user } = useAuth();
  const [shared, setShared] = useState<SharedCampaign | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!activeCampaign || !user) return;
    setShared(undefined);
    getSharedCampaign(activeCampaign.id).then(setShared, (e) => {
      fail(e);
      setShared(null);
    });
  }, [activeCampaign, user]);

  if (!user) {
    return <p className="text-sm text-muted-foreground">Zaloguj się, aby udostępniać materiały graczom.</p>;
  }
  if (!activeCampaign || shared === undefined) {
    return <p className="text-sm text-muted-foreground">Wczytuję…</p>;
  }

  if (!shared) {
    return (
      <Card className="max-w-xl border-dashed">
        <CardContent className="space-y-3 p-6">
          <p className="text-sm text-muted-foreground">
            Udostępnij kampanię „{activeCampaign.name}” graczom, aby zaprosić ich linkiem i pokazywać im obrazy oraz teksty.
            Do chmury trafią tylko nazwa kampanii, lista graczy i materiały, które tu dodasz; karty, notatki i reszta
            zostają na tym urządzeniu.
          </p>
          <Button
            disabled={busy}
            className="gap-2"
            onClick={async () => {
              setBusy(true);
              try {
                await enableSharing(activeCampaign.id, activeCampaign.name);
                setShared(await getSharedCampaign(activeCampaign.id));
              } catch (e) {
                fail(e);
              } finally {
                setBusy(false);
              }
            }}
          >
            <Share2 className="h-4 w-4" /> Udostępnij kampanię graczom
          </Button>
        </CardContent>
      </Card>
    );
  }

  return <SharedCampaignView key={shared.id} campaignId={shared.id} />;
}

function SharedCampaignView({ campaignId }: { campaignId: string }) {
  const [members, setMembers] = useState<Member[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState<Partial<Material> | null>(null);
  const [sharing, setSharing] = useState<Material | null>(null);
  const [viewing, setViewing] = useState<Material | null>(null);
  // False until the first list has rendered, so only statuses changed later (after the server confirmed) flash.
  const [listed, setListed] = useState(false);
  useEffect(() => {
    if (materials.length > 0) setListed(true);
  }, [materials]);

  const reload = useCallback(async () => {
    try {
      const [m, list] = await Promise.all([listMembers(campaignId), listMaterials(campaignId)]);
      setMembers(m);
      setMaterials(list);
      const fresh = await imageUrls(list.map((x) => x.image_path).filter((p): p is string => Boolean(p)));
      setUrls((previous) => keepSignedUrls(previous, fresh));
    } catch (e) {
      fail(e);
    }
  }, [campaignId]);
  useEffect(() => void reload(), [reload]);

  const act = async (fn: () => Promise<unknown>, done?: string) => {
    try {
      await fn();
      if (done) toast.success(done);
      await reload();
    } catch (e) {
      fail(e);
    }
  };

  const audienceText = (m: Material) =>
    !m.shared ? "Ukryty" : m.audience ? `Udostępniony: ${m.audience.length} ${m.audience.length === 1 ? "gracz" : "graczy"}` : "Udostępniony wszystkim";

  return (
    <div className="grid gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
      <PlayersPanel campaignId={campaignId} members={members} onRemove={(m) => act(() => removeMember(campaignId, m.user_id), `Usunięto: ${m.display_name}`)} />

      <section className="min-w-0 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-medium">Materiały</h2>
          <Button size="sm" className="gap-1.5" onClick={() => setEditing({ title: "", body: "" })}>
            <Plus className="h-4 w-4" /> Nowy materiał
          </Button>
        </div>
        {materials.length === 0 && (
          <p className="rounded-md border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
            Brak materiałów. Dodaj obraz lub tekst, który chcesz w którymś momencie pokazać graczom.
          </p>
        )}
        <ul className="grid gap-3 md:grid-cols-[repeat(auto-fill,minmax(260px,1fr))]">
          {materials.map((m) => (
            <li key={m.id}>
              <Card className="overflow-hidden">
                <button type="button" className="block aspect-video w-full bg-black" onClick={() => setViewing(m)} aria-label={`Podgląd: ${m.title}`}>
                  {m.image_path && urls[m.image_path] ? (
                    <img src={urls[m.image_path]} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <span className="line-clamp-4 whitespace-pre-line px-3 text-left text-xs text-white/70">{mentionsAsLabels(markdownToPlainText(m.body))}</span>
                  )}
                </button>
                <CardContent className="space-y-2 p-3">
                  <div className="flex items-start gap-1">
                    <p className="flex-1 truncate font-medium">{m.title}</p>
                    <Button variant="ghost" size="icon-sm" aria-label="Edytuj" onClick={() => setEditing(m)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="text-destructive"
                      aria-label="Usuń"
                      onClick={async () => (await confirmDialog(`Usunąć materiał „${m.title}”?`, { description: "Gracze też go stracą.", confirmLabel: "Usuń", destructive: true })) && act(() => deleteMaterial(m))}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  <Entrance as="p" key={audienceText(m)} enabled={listed} motion="motion-flash" className="text-xs text-muted-foreground">
                    {audienceText(m)}
                  </Entrance>
                  <div className="flex gap-1.5">
                    <Button size="sm" variant="outline" className="flex-1 gap-1.5" onClick={() => setSharing(m)}>
                      <Share2 className="h-3.5 w-3.5" /> Udostępnij…
                    </Button>
                    {m.shared && (
                      <Button size="sm" variant="ghost" className="gap-1.5" onClick={() => act(() => hideMaterial(m.id, m.campaign_id), "Ukryto przed graczami")}>
                        <EyeOff className="h-3.5 w-3.5" /> Ukryj
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      </section>

      <MaterialEditor
        material={editing}
        currentImageUrl={editing?.image_path ? urls[editing.image_path] : undefined}
        onClose={() => setEditing(null)}
        onSave={async (fields, image) => {
          await saveMaterial(campaignId, fields, image);
          setEditing(null);
          await reload();
        }}
      />
      <ShareDialog
        material={sharing}
        members={members}
        onClose={() => setSharing(null)}
        onShare={async (audience, show) => {
          if (!sharing) return;
          await act(() => shareMaterial(sharing.id, audience, show, sharing.campaign_id), show ? "Pokazano graczom" : "Udostępniono");
          setSharing(null);
        }}
      />
      <MaterialViewer
        material={viewing}
        imageUrl={viewing?.image_path ? urls[viewing.image_path] : undefined}
        materials={materials}
        onNavigate={setViewing}
        onClose={() => setViewing(null)}
      />
    </div>
  );
}

function PlayersPanel({ campaignId, members, onRemove }: { campaignId: string; members: Member[]; onRemove: (m: Member) => void }) {
  const [token, setToken] = useState<string | null>(null);
  useEffect(() => void getInviteToken(campaignId).then(setToken, fail), [campaignId]);
  const link = token ? inviteUrl(token) : "";

  return (
    <section className="space-y-3">
      <h2 className="text-sm font-medium">Gracze</h2>
      <Card>
        <CardContent className="space-y-2 p-3">
          <Label htmlFor="invite-link">Link zaproszenia</Label>
          <div className="flex gap-1.5">
            <Input id="invite-link" readOnly value={link} onFocus={(e) => e.target.select()} />
            <Button
              variant="outline"
              size="icon"
              aria-label="Kopiuj link"
              disabled={!link}
              onClick={() => navigator.clipboard.writeText(link).then(() => toast.success("Skopiowano link"), fail)}
            >
              <Copy className="h-4 w-4" />
            </Button>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="gap-1.5 px-2 text-muted-foreground"
            onClick={async () => {
              if (!(await confirmDialog("Wygenerować nowy link?", { description: "Stary przestanie działać; gracze, którzy już dołączyli, zostają.", confirmLabel: "Wygeneruj" }))) return;
              try {
                setToken(await regenerateInvite(campaignId));
              } catch (e) {
                fail(e);
              }
            }}
          >
            <RefreshCw className="h-3.5 w-3.5" /> Nowy link
          </Button>
        </CardContent>
      </Card>
      {members.length === 0 ? (
        <p className="text-xs text-muted-foreground">Nikt jeszcze nie dołączył. Wyślij graczom link.</p>
      ) : (
        <ul className="space-y-1">
          {members.map((m) => (
            <li key={m.user_id} className="flex items-center gap-2 rounded-md border border-border/70 px-2 py-1.5 text-sm">
              <span className="flex-1 truncate">{m.display_name}</span>
              <Button
                variant="ghost"
                size="icon-sm"
                className="text-muted-foreground hover:text-destructive"
                aria-label={`Usuń gracza ${m.display_name}`}
                onClick={async () => (await confirmDialog(`Usunąć gracza „${m.display_name}” z kampanii?`, { confirmLabel: "Usuń", destructive: true })) && onRemove(m)}
              >
                <UserMinus className="h-3.5 w-3.5" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function MaterialEditor({
  material,
  currentImageUrl,
  onClose,
  onSave,
}: {
  material: Partial<Material> | null;
  currentImageUrl?: string;
  onClose: () => void;
  onSave: (fields: { id?: string; title: string; body: string }, image: File | null) => Promise<void>;
}) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [cropping, setCropping] = useState(false);
  const [preview, setPreview] = useState<string>();
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (!image) return setPreview(undefined);
    const url = URL.createObjectURL(image);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);
  useEffect(() => {
    setTitle(material?.title ?? "");
    setBody(material?.body ?? "");
    setImage(null);
  }, [material]);

  return (
    <Dialog open={Boolean(material)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{material?.id ? "Edytuj materiał" : "Nowy materiał"}</DialogTitle>
        </DialogHeader>
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (body.length > MAX_BODY_CHARS) {
              toast.error(`Tekst jest za długi: ${body.length} znaków (maks. ${MAX_BODY_CHARS}).`);
              return;
            }
            setSaving(true);
            try {
              await onSave({ id: material?.id, title: title.trim(), body }, image);
            } catch (err) {
              fail(err);
            } finally {
              setSaving(false);
            }
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="material-title">Tytuł</Label>
            <Input id="material-title" autoFocus required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="np. List od burmistrza" />
          </div>
          <div className="space-y-1.5">
            <Label asChild>
              <p>Tekst (opcjonalnie)</p>
            </Label>
            <Suspense fallback={<div className="field h-40" aria-busy />}>
              <RichTextEditor value={body} onChange={setBody} mentions={false} placeholder="List, opis, zagadka…" aria-label="Tekst materiału" />
            </Suspense>
          </div>
          <div className="space-y-1.5">
            <Label asChild>
              <p>{material?.image_path ? "Zmień obraz (opcjonalnie)" : "Obraz (opcjonalnie)"}</p>
            </Label>
            <FileDropZone
              accept="image/jpeg,image/png,image/webp"
              formats="JPG, PNG, WebP"
              maxBytes={MAX_SOURCE_BYTES}
              onFile={setImage}
              pasteAnywhere
              aria-label={image ? `Wybrany obraz: ${image.name}. Kliknij, upuść lub wklej inny, aby go zmienić.` : undefined}
              className="flex w-full flex-col items-center justify-center gap-2 rounded-md border border-dashed border-input px-3 py-3 text-sm text-muted-foreground transition-colors duration-fast hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring data-[dragging]:border-ring data-[dragging]:text-foreground"
            >
              {(preview ?? currentImageUrl) && <img src={preview ?? currentImageUrl} alt="" className="max-h-40 max-w-full rounded-sm object-contain" />}
              <span className="flex items-center gap-2">
                <ImagePlus className="h-4 w-4 shrink-0" aria-hidden />
                {image ? image.name : "Przeciągnij obraz, wklej go lub kliknij, aby wybrać (JPG, PNG, WebP)"}
              </span>
            </FileDropZone>
            {image && (
              <div className="flex gap-2">
                <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={() => setCropping(true)}>
                  <Crop className="h-3.5 w-3.5" /> Kadruj
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => setImage(null)}>
                  Nie zmieniaj obrazu
                </Button>
              </div>
            )}
            {cropping && image && (
              <Suspense fallback={null}>
                <ImageCropDialog
                  file={image}
                  title="Kadr obrazu"
                  maxSide={MAX_IMAGE_SIDE}
                  onCancel={() => setCropping(false)}
                  onCrop={async (canvas) => {
                    setCropping(false);
                    try {
                      const name = image.name.replace(/\.[^.]+$/, "") + ".jpg";
                      setImage(new File([await canvasToJpeg(canvas)], name, { type: "image/jpeg" }));
                    } catch (err) {
                      fail(err);
                    }
                  }}
                />
              </Suspense>
            )}
            <p className="text-xs text-muted-foreground">Obraz zostanie zmniejszony do 2048 px, zanim trafi do chmury.</p>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Anuluj
            </Button>
            <Button type="submit" disabled={saving || !title.trim()} className="gap-2">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />} Zapisz
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ShareDialog({
  material,
  members,
  onClose,
  onShare,
}: {
  material: Material | null;
  members: Member[];
  onClose: () => void;
  onShare: (audience: string[] | null, show: boolean) => Promise<void>;
}) {
  const [everyone, setEveryone] = useState(true);
  const [picked, setPicked] = useState<string[]>([]);
  useEffect(() => {
    setEveryone(!material?.audience);
    setPicked(material?.audience ?? []);
  }, [material]);
  const audience = everyone ? null : picked;
  const empty = !everyone && picked.length === 0;

  return (
    <Dialog open={Boolean(material)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Udostępnij „{material?.title}”</DialogTitle>
        </DialogHeader>
        <div className="space-y-2 text-sm">
          <label className="flex items-center gap-2">
            <input type="radio" checked={everyone} onChange={() => setEveryone(true)} /> Wszyscy gracze kampanii
          </label>
          <label className="flex items-center gap-2">
            <input type="radio" checked={!everyone} onChange={() => setEveryone(false)} /> Wybrani gracze
          </label>
          {!everyone && (
            <ul className="space-y-1 pl-6">
              {members.length === 0 && <li className="text-xs text-muted-foreground">Nikt jeszcze nie dołączył.</li>}
              {members.map((m) => (
                <li key={m.user_id}>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={picked.includes(m.user_id)}
                      onChange={(e) => setPicked((p) => (e.target.checked ? [...p, m.user_id] : p.filter((id) => id !== m.user_id)))}
                    />
                    {m.display_name}
                  </label>
                </li>
              ))}
            </ul>
          )}
          <p className="text-xs text-muted-foreground">
            „Udostępnij” dodaje materiał do galerii graczy. „Pokaż teraz” dodatkowo otwiera go na pełnym ekranie u graczy, którzy mają
            otwartą aplikację.
          </p>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" disabled={empty} className="gap-1.5" onClick={() => onShare(audience, false)}>
            <Eye className="h-4 w-4" /> Udostępnij
          </Button>
          <Button disabled={empty} className="gap-1.5" onClick={() => onShare(audience, true)}>
            <Presentation className="h-4 w-4" /> Pokaż teraz
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

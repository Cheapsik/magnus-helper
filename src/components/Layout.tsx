import { GlobalDrawer } from "@/components/global-drawer/GlobalDrawer";
import { ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Home, Dice5, Target, MoreHorizontal, Search,
  Swords, Package, StickyNote, Users, Gem, Timer, MessageSquare, Music, Network, ScrollText,
  MapPin, Skull, SlidersHorizontal, Settings as SettingsIcon, LogOut,
  type LucideIcon,
  Waypoints, Lightbulb, Flag, Shuffle, CalendarDays, LayoutDashboard, BookMarked, Map as MapIcon, Route, ShieldCheck, Castle, Presentation, Store,
  Crosshair, KeyRound, ChevronRight, Pin, PinOff, HelpCircle, Library,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useScene } from "@/context/SceneContext";
import { hasOpenModal } from "@/lib/modalFocus";
import { useCommandPalette } from "@/context/CommandPaletteContext";
import { usePageHeaderSlots } from "@/context/PageHeaderContext";
import { cn } from "@/lib/utils";
import { artUrl } from "@/lib/campaignArt";
import { useCampaignArtChoice } from "@/components/campaign-dashboard/campaignArtChoice";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Collapsible, CollapsibleContent } from "@/components/ui/collapsible";
import { Button } from "@/components/ui/button";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { useApp } from "@/context/AppContext";
import { ABILITIES_REFERENCE_KEY } from "@/components/kodeks/AbilitiesReference";
import LiveBar from "@/components/LiveBar";
import SyncIndicator from "@/components/SyncIndicator";
import { useCampaignDate } from "@/components/calendar/useCampaignDate";
import CampaignSwitcher from "@/components/CampaignSwitcher";
import Logo from "./Logo";

const SIDEBAR_MIN_WIDTH = 200;
const SIDEBAR_MAX_WIDTH = 420;
const SIDEBAR_DEFAULT_WIDTH = 240;
const SIDEBAR_WIDTH_STORAGE_KEY = "magnus_sidebar_width";
const NAV_STORAGE_KEY = "magnus_nav";

const clampSidebarWidth = (w: number) =>
  Math.min(SIDEBAR_MAX_WIDTH, Math.max(SIDEBAR_MIN_WIDTH, Math.round(w)));

const EXTRA_TITLES: Record<string, string> = {
  "/settings": "Ustawienia",
  "/ui": "Magnus UI",
};

/** Pages whose masthead carries the campaign's header engraving (none when the GM chose none). */
const MASTHEAD_PAGES = new Set(["/tests"]);
/** Working screens that use the full window width. */
const WIDE_PAGES = new Set(["/gm-screen"]);

const NAV_TABS = [
  { path: "/", label: "Start", icon: Home },
  { path: "/dice", label: "Rzut kośćmi", icon: Dice5 },
  { path: "/tests", label: "Testy", icon: Target },
  { path: "/combat", label: "Tracker walki", icon: Swords },
];

type NavItem = { path: string; label: string; icon: LucideIcon };

/** Grouped by when the GM reaches for it; the first group has no heading and never folds. */
/** Baza wiedzy is listed only once it has an entry; empty, it is reachable from mentions. */
const CODEX_PATH = "/codex";

const SIDEBAR_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "",
    items: [
      { path: "/", label: "Start", icon: Home },
      { path: "/gm-screen", label: "Ekran MG", icon: LayoutDashboard },
    ],
  },
  {
    label: "Przy stole",
    items: [
      { path: "/combat", label: "Tracker walki", icon: Swords },
      { path: "/scena", label: "Scena", icon: MapPin },
      { path: "/dice", label: "Rzut kośćmi", icon: Dice5 },
      { path: "/tests", label: "Testy", icon: Target },
      { path: "/timers", label: "Timery", icon: Timer },
      { path: "/tables", label: "Tabele losowe", icon: Shuffle },
      { path: "/ambient", label: "Ambient", icon: Music },
    ],
  },
  {
    label: "Przygotowanie",
    items: [
      { path: "/prep", label: "Przygotowanie sesji", icon: Lightbulb },
      { path: "/encounters", label: "Kreator spotkań", icon: Crosshair },
      { path: "/quests", label: "Wątki", icon: Network },
      { path: "/loot", label: "Generator łupu", icon: Gem },
      { path: "/dungeon", label: "Generator podziemi", icon: Castle },
      { path: "/materials", label: "Materiały dla graczy", icon: Presentation },
    ],
  },
  {
    label: "Świat",
    items: [
      { path: "/heroes", label: "Bohaterowie", icon: ScrollText },
      { path: "/npcs", label: "NPC", icon: Users },
      { path: "/monsters", label: "Potwory", icon: Skull },
      { path: "/inventory", label: "Ekwipunek", icon: Package },
      { path: "/shop", label: "Sklep", icon: Store },
      { path: "/factions", label: "Frakcje", icon: Flag },
      { path: "/relations", label: "Mapa relacji", icon: Waypoints },
      { path: "/maps", label: "Mapy", icon: MapIcon },
      { path: "/travel", label: "Podróże", icon: Route },
      { path: "/calendar", label: "Kalendarz", icon: CalendarDays },
      { path: "/rumors", label: "Plotki", icon: MessageSquare },
      { path: "/secrets", label: "Sekrety", icon: KeyRound },
    ],
  },
  {
    label: "Zapiski",
    items: [
      { path: "/notes", label: "Notatki", icon: StickyNote },
      { path: "/chronicle", label: "Kronika", icon: BookMarked },
      { path: CODEX_PATH, label: "Baza wiedzy", icon: Library },
    ],
  },
  {
    label: "Kampania",
    items: [
      { path: "/settings?tab=karty", label: "System kampanii", icon: SlidersHorizontal },
      { path: "/safety", label: "Bezpieczeństwo", icon: ShieldCheck },
    ],
  },
];

const ALL_ITEMS = SIDEBAR_GROUPS.flatMap((g) => g.items);

/** Device preference: what the GM pinned on top and which groups are unfolded. */
type NavPrefs = { pinned: string[]; open: string[] };
const DEFAULT_NAV: NavPrefs = { pinned: [], open: ["Przy stole"] };

/** What a page is for, behind the "?" beside its title — read once, not on every visit. */
const PAGE_HELP: Record<string, string> = {
  "/calendar":
    "Czas w świecie gry, niezależny od dat sesji. Własne miesiące i dni tygodnia ustawisz w ustawieniach kalendarza. Przesuwaj „dziś” w miarę upływu czasu i wpisuj wydarzenia: święta, terminy, ultimatum.",
  "/chronicle":
    "Kronika sama zbiera, co wydarzyło się na sesji: upływ czasu, walki, koła postępu, ujawnione sekrety, reputację frakcji, odwiedzone sceny i decyzje. Dopisz podsumowanie i skopiuj je dla graczy.",
  "/travel":
    "Trasa to etapy z liczbą dni. Każdy „Kolejny dzień podróży” zużywa zapasy, losuje pogodę i zdarzenia z wybranych tabel, przesuwa kalendarz i trafia do dziennika oraz kroniki.",
  "/dungeon":
    "To samo ziarno zawsze daje tę samą mapę, więc zapisane ustawienia odtwarzają ją po powrocie. Kliknij mapę, aby otworzyć ją na pełnym ekranie.",
};

const MORE_LINKS = ALL_ITEMS.filter((l) => !NAV_TABS.some((n) => n.path === l.path));

export default function Layout({ children }: { children: ReactNode }) {
  const location = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);
  const { open: openPalette } = useCommandPalette();
  const searchButtons = useRef<{ mobile?: HTMLButtonElement; desktop?: HTMLButtonElement }>({});
  const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || event.isComposing || event.shiftKey || event.altKey) return;
      if (event.key.toLowerCase() !== "k" || event.metaKey !== isMac || event.ctrlKey === isMac) return;
      const target = event.target;
      if (target instanceof Element && target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"]')) return;
      if (hasOpenModal()) return;

      event.preventDefault();
      const trigger = [searchButtons.current.desktop, searchButtons.current.mobile]
        .find((button) => button?.getClientRects().length);
      openPalette(target instanceof HTMLElement && target !== document.body ? target : trigger);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isMac, openPalette]);
  const { activeScene } = useScene();
  const { signOut } = useAuth();
  const worldDate = useCampaignDate();
  const [nav, setNav] = useLocalStorage<NavPrefs>(NAV_STORAGE_KEY, DEFAULT_NAV, { global: true });
  const { codexEntries } = useApp();
  const [abilities] = useLocalStorage<Record<string, unknown[]>>(ABILITIES_REFERENCE_KEY, {});
  const hasCodex = codexEntries.length > 0 || Object.values(abilities).some((list) => list.length > 0);
  const shown = (it: NavItem) => it.path !== CODEX_PATH || hasCodex;
  const groups = SIDEBAR_GROUPS.map((g) => ({ ...g, items: g.items.filter(shown) }));
  const pinned = ALL_ITEMS.filter((it) => nav.pinned?.includes(it.path) && shown(it));
  const togglePin = (path: string) =>
    setNav((n) => ({ ...n, pinned: n.pinned?.includes(path) ? n.pinned.filter((p) => p !== path) : [...(n.pinned ?? []), path] }));
  const toggleGroup = (label: string) =>
    setNav((n) => ({ ...n, open: n.open?.includes(label) ? n.open.filter((l) => l !== label) : [...(n.open ?? []), label] }));

  const [storedWidth, setStoredWidth] = useLocalStorage<number>(
    SIDEBAR_WIDTH_STORAGE_KEY,
    SIDEBAR_DEFAULT_WIDTH,
    { global: true },
  );
  const [sidebarWidth, setSidebarWidth] = useState<number>(() => clampSidebarWidth(storedWidth));
  const [isResizing, setIsResizing] = useState(false);
  const dragStateRef = useRef<{ startX: number; startWidth: number } | null>(null);

  useEffect(() => {
    setSidebarWidth(clampSidebarWidth(storedWidth));
  }, [storedWidth]);

  const beginResize = useCallback((clientX: number) => {
    dragStateRef.current = { startX: clientX, startWidth: sidebarWidth };
    setIsResizing(true);
  }, [sidebarWidth]);

  useEffect(() => {
    if (!isResizing) return;
    const onMove = (e: MouseEvent) => {
      if (!dragStateRef.current) return;
      const delta = e.clientX - dragStateRef.current.startX;
      setSidebarWidth(clampSidebarWidth(dragStateRef.current.startWidth + delta));
    };
    const onUp = () => {
      setIsResizing(false);
      dragStateRef.current = null;
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    const prevUserSelect = document.body.style.userSelect;
    const prevCursor = document.body.style.cursor;
    document.body.style.userSelect = "none";
    document.body.style.cursor = "col-resize";
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      document.body.style.userSelect = prevUserSelect;
      document.body.style.cursor = prevCursor;
    };
  }, [isResizing]);

  useEffect(() => {
    if (isResizing) return;
    if (sidebarWidth === storedWidth) return;
    setStoredWidth(sidebarWidth);
  }, [isResizing, sidebarWidth, storedWidth, setStoredWidth]);

  const onResizeKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const STEP = e.shiftKey ? 32 : 8;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      setSidebarWidth((w) => clampSidebarWidth(w - STEP));
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      setSidebarWidth((w) => clampSidebarWidth(w + STEP));
    } else if (e.key === "Home") {
      e.preventDefault();
      setSidebarWidth(SIDEBAR_MIN_WIDTH);
    } else if (e.key === "End") {
      e.preventDefault();
      setSidebarWidth(SIDEBAR_MAX_WIDTH);
    }
  };

  const resetSidebarWidth = () => setSidebarWidth(SIDEBAR_DEFAULT_WIDTH);


  const isActive = (path: string) => {
    const [pathname, query] = path.split("?");
    if (query) return location.pathname === pathname && location.search === `?${query}`;
    return pathname === "/" ? location.pathname === "/" : location.pathname.startsWith(pathname);
  };

  const isMoreActive = MORE_LINKS.some((l) => isActive(l.path));
  const isDicePage = location.pathname === "/dice";
  /* Start brings its own header: the campaign chronicle. */
  const ownsHeader = isDicePage || location.pathname === "/";
  const pageTitle =
    ALL_ITEMS.find((item) => item.path === location.pathname)?.label ??
    EXTRA_TITLES[location.pathname] ??
    "Magnus Helper";

  return (
    <div className="h-screen flex overflow-hidden">
      <aside
        className="shell-sidebar hidden md:flex flex-col shrink-0 overflow-hidden sticky top-0 h-screen"
        style={{ width: sidebarWidth }}
      >
        <Link
          to="/"
          className="flex h-16 min-w-0 shrink-0 items-center gap-3 border-b border-sidebar-border px-5"
        >
          <Logo className="h-7 w-7" />
          <span className="font-app-brand min-w-0 truncate text-[1.4375rem] font-semibold leading-none text-foreground">
            Magnus Helper
          </span>
        </Link>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <nav className="px-3 py-3 animate-fade-in" aria-label="Narzędzia">
          {pinned.length > 0 && (
            <NavGroup label="Przypięte">
              {pinned.map((it) => (
                <SidebarLink key={it.path} item={it} active={isActive(it.path)} activeScene={activeScene?.name} pinned onTogglePin={togglePin} />
              ))}
            </NavGroup>
          )}
          {groups.map((g) => {
            const holdsActive = g.items.some((it) => isActive(it.path));
            const open = !g.label || holdsActive || !!nav.open?.includes(g.label);
            return (
              <NavGroup key={g.label} label={g.label} open={open} locked={holdsActive} onToggle={() => toggleGroup(g.label)}>
                {g.items.map((it) => (
                  <SidebarLink
                    key={it.path}
                    item={it}
                    active={isActive(it.path)}
                    activeScene={activeScene?.name}
                    pinned={!!nav.pinned?.includes(it.path)}
                    onTogglePin={togglePin}
                  />
                ))}
              </NavGroup>
            );
          })}
        </nav>
        </div>

        <div aria-hidden className="shell-heraldry" />

        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Zmień szerokość paska bocznego"
          aria-valuemin={SIDEBAR_MIN_WIDTH}
          aria-valuemax={SIDEBAR_MAX_WIDTH}
          aria-valuenow={sidebarWidth}
          tabIndex={0}
          onMouseDown={(e) => {
            e.preventDefault();
            beginResize(e.clientX);
          }}
          onDoubleClick={resetSidebarWidth}
          onKeyDown={onResizeKeyDown}
          title="Przeciągnij, aby zmienić szerokość. Dwuklik = reset."
          className={cn(
            "group absolute top-0 right-0 h-full w-1.5 -mr-[3px] z-20",
            "cursor-col-resize select-none",
            "focus:outline-none",
          )}
        >
          <span
            className={cn(
              "block h-full w-px mx-auto transition-colors",
              isResizing ? "bg-primary" : "bg-transparent group-hover:bg-primary/50 group-focus-visible:bg-primary/60",
            )}
            aria-hidden
          />
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col h-screen overflow-hidden">
        <header className="shell-topbar md:hidden shrink-0">
          <div className="flex items-center justify-between h-12 px-2 gap-1">
            <Link
              to="/"
              className="flex items-center gap-2 min-w-0 shrink"
              aria-label="Magnus Helper"
            >
              <Logo className="h-6 w-6 shrink-0" />
              <span className="hidden min-[480px]:inline font-app-brand text-base tracking-wide text-foreground truncate">
                Magnus Helper
              </span>
            </Link>
            <div className="flex items-center justify-end gap-0.5 min-w-0 shrink-0">
              <button
                ref={(button) => { searchButtons.current.mobile = button ?? undefined; }}
                onClick={(event) => openPalette(event.currentTarget)}
                aria-haspopup="dialog"
                aria-keyshortcuts={isMac ? "Meta+K" : "Control+K"}
                className="p-2 text-muted-foreground hover:text-foreground transition-colors"
                aria-label="Szukaj"
              >
                <Search className="h-4 w-4" />
              </button>
              <SyncIndicator compact />
              <CampaignSwitcher className="!px-2 max-w-[140px]" />
              <Tooltip>
                <TooltipTrigger asChild>
                  <Link
                    to="/settings"
                    className="p-2 text-muted-foreground hover:text-foreground transition-colors"
                    aria-label="Ustawienia"
                  >
                    <SettingsIcon className="h-[18px] w-[18px]" />
                  </Link>
                </TooltipTrigger>
                <TooltipContent>Ustawienia</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={() => void signOut()}
                    className="p-2 text-destructive hover:text-destructive/80 transition-colors"
                    aria-label="Wyloguj się"
                  >
                    <LogOut className="h-[18px] w-[18px]" />
                  </button>
                </TooltipTrigger>
                <TooltipContent>Wyloguj się</TooltipContent>
              </Tooltip>
            </div>
          </div>
        </header>

        <header className="shell-topbar hidden md:flex shrink-0 h-16 items-center justify-between px-8 gap-3">
          <button
            ref={(button) => { searchButtons.current.desktop = button ?? undefined; }}
            onClick={(event) => openPalette(event.currentTarget)}
            aria-haspopup="dialog"
            aria-keyshortcuts={isMac ? "Meta+K" : "Control+K"}
            className="field h-10 min-w-[320px] items-center gap-2.5 text-muted-foreground hover:text-foreground"
          >
            <Search className="h-4 w-4 text-primary" strokeWidth={1.75} />
            <span className="flex-1 text-left">Szukaj wszędzie…</span>
            <kbd className="rounded-[3px] border border-rim px-1.5 py-px text-2xs text-secondary-foreground">
              {isMac ? "⌘" : "Ctrl"}K
            </kbd>
          </button>
          <div className="flex items-center gap-2">
            <SyncIndicator />
            <Link
              to="/calendar"
              className="flex items-center gap-1.5 whitespace-nowrap px-2 text-[length:--fs-sm] text-muted-foreground transition-colors hover:text-foreground"
              title="Data w świecie gry — otwórz kalendarz"
            >
              <CalendarDays className="h-4 w-4" aria-hidden />
              {worldDate}
            </Link>
            <CampaignSwitcher />
            <Tooltip>
              <TooltipTrigger asChild>
                <Link
                  to="/settings"
                  className="p-2 text-muted-foreground hover:text-foreground transition-colors"
                  aria-label="Ustawienia"
                >
                  <SettingsIcon className="h-[18px] w-[18px]" />
                </Link>
              </TooltipTrigger>
              <TooltipContent>Ustawienia</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="p-2 text-destructive hover:text-destructive/80 transition-colors"
                  aria-label="Wyloguj się"
                >
                  <LogOut className="h-[18px] w-[18px]" />
                </button>
              </TooltipTrigger>
              <TooltipContent>Wyloguj się</TooltipContent>
            </Tooltip>
          </div>
        </header>

        <main
          tabIndex={-1}
          className={cn(
            "w-full min-w-0 flex-1",
            isDicePage ? "flex min-h-0 flex-col overflow-hidden" : "overflow-y-auto",
          )}
        >
          <div
            className={cn(
              "w-full max-w-none min-w-0",
              isDicePage
                ? "flex min-h-0 flex-1 flex-col overflow-hidden p-0 pb-20 md:pb-0"
                : "px-5 pb-32 md:px-8 md:pb-6",
            )}
          >
            {ownsHeader ? children : <PageFrame title={pageTitle}>{children}</PageFrame>}
          </div>
        </main>
        <LiveBar />
      </div>

      <GlobalDrawer />
      <nav className="shell-topbar md:hidden fixed bottom-0 left-0 right-0 z-50 border-t border-border safe-area-pb">
        <div className="flex justify-around items-center h-16 max-w-lg mx-auto">
          {NAV_TABS.map((tab) => (
            <Link
              key={tab.path}
              to={tab.path}
              className={cn(
                "flex flex-col items-center gap-0.5 px-3 py-1.5 text-[length:--fs-meta] font-medium transition-colors min-w-[56px] border-t-2 -mt-px",
                isActive(tab.path) ? "text-primary border-primary" : "text-muted-foreground hover:text-foreground border-transparent"
              )}
            >
              <tab.icon className="h-5 w-5" />
              <span>{tab.label}</span>
            </Link>
          ))}

          <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
            <SheetTrigger asChild>
              <button className={cn(
                "flex flex-col items-center gap-0.5 px-3 py-1.5 text-[length:--fs-meta] font-medium transition-colors min-w-[56px] border-t-2 -mt-px",
                isMoreActive ? "text-primary border-primary" : "text-muted-foreground hover:text-foreground border-transparent"
              )}>
                <MoreHorizontal className="h-5 w-5" />
                <span>Więcej</span>
              </button>
            </SheetTrigger>
            <SheetContent side="bottom" className="border-t border-primary/30">
              <SheetHeader>
                <SheetTitle className="text-foreground">Więcej narzędzi</SheetTitle>
              </SheetHeader>
              <div className="max-h-[70vh] space-y-4 overflow-y-auto py-4">
                {[{ label: "Przypięte", items: pinned }, ...groups].map((g) => {
                  const links = g.items.filter((l) => MORE_LINKS.includes(l));
                  if (links.length === 0) return null;
                  return (
                    <section key={g.label || "main"}>
                      {g.label && <h2 className="field-label mb-1 px-1">{g.label}</h2>}
                      <div className="grid grid-cols-2 gap-1">
                        {links.map((link) => (
                          <Link
                            key={link.path}
                            to={link.path}
                            onClick={() => setMoreOpen(false)}
                            className={cn(
                              "flex min-h-11 items-center gap-2.5 rounded-[--radius] px-3 transition-colors",
                              isActive(link.path) ? "bg-sidebar-accent text-primary" : "text-foreground hover:bg-sidebar-accent/50",
                            )}
                          >
                            <link.icon className="h-4 w-4 shrink-0" />
                            <span className="truncate text-sm font-medium">{link.label}</span>
                          </Link>
                        ))}
                      </div>
                    </section>
                  );
                })}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </nav>
    </div>
  );
}

function NavGroup({ label, open = true, locked, onToggle, children }: {
  label: string;
  open?: boolean;
  locked?: boolean;
  onToggle?: () => void;
  children: ReactNode;
}) {
  return (
    <div className={label ? "mt-3" : undefined}>
      {label && <div className="nav-rule mx-2 mb-3" aria-hidden />}
      {label &&
        (onToggle ? (
          <button
            type="button"
            onClick={onToggle}
            disabled={locked}
            aria-expanded={open}
            className="nav-heading flex h-7 w-full items-center gap-1 rounded-[--radius] px-3 transition-colors hover:text-highlight disabled:cursor-default disabled:hover:text-primary/85"
          >
            <span className="flex-1 text-left">{label}</span>
            {!locked && <ChevronRight className={cn("h-3.5 w-3.5 transition-transform duration-medium ease-standard", open && "rotate-90")} aria-hidden />}
          </button>
        ) : (
          <div className="nav-heading flex h-7 items-center px-3">{label}</div>
        ))}
      <Collapsible open={open}>
        <CollapsibleContent asChild>
          <ul>{children}</ul>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}

function SidebarLink({ item, active, activeScene, pinned, onTogglePin }: {
  item: NavItem;
  active: boolean;
  activeScene?: string;
  pinned: boolean;
  onTogglePin: (path: string) => void;
}) {
  const sceneName = item.path === "/scena" ? activeScene : undefined;
  const PinIcon = pinned ? PinOff : Pin;
  return (
    <li className="group/item relative">
      <Link
        to={item.path}
        aria-current={active ? "page" : undefined}
        className={cn(
          "nav-item group relative flex h-[--h-row] items-center gap-3 rounded-[--radius] pl-3 pr-7 text-[length:--fs-sm]",
        )}
      >
        <item.icon className="h-[1.125rem] w-[1.125rem] shrink-0" strokeWidth={1.5} />
        <span className="min-w-0 flex-1 truncate">{item.label}</span>
        {sceneName && (
          <span className="max-w-[45%] truncate text-[length:--fs-meta] text-primary">{sceneName}</span>
        )}
      </Link>
      <button
        type="button"
        onClick={() => onTogglePin(item.path)}
        aria-label={pinned ? `Odepnij: ${item.label}` : `Przypnij na górze: ${item.label}`}
        title={pinned ? "Odepnij" : "Przypnij na górze"}
        className="absolute right-1 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-[--radius] text-muted-foreground opacity-0 transition-opacity hover:text-foreground focus-visible:opacity-100 group-hover/item:opacity-100 [@media(pointer:coarse)]:opacity-60"
      >
        <PinIcon className="h-3.5 w-3.5" aria-hidden />
      </button>
    </li>
  );
}

/**
 * Every page is framed the same way: room above the title, the page's own
 * state on one line, then a single hairline. That rule is the only full-width
 * line on a page — the horizon its content hangs from.
 */
function PageFrame({ title, children }: { title: string; children: ReactNode }) {
  const { actions, meta } = usePageHeaderSlots();
  const { pathname } = useLocation();
  const help = PAGE_HELP[pathname];
  const [art] = useCampaignArtChoice();
  const engraving = MASTHEAD_PAGES.has(pathname) ? art.panorama : null;
  const shownMeta = meta.filter(Boolean);
  const wide = WIDE_PAGES.has(pathname);

  return (
    <div className={cn("mx-auto w-full", wide ? "max-w-[112rem]" : "max-w-[86rem]")}>
      <header className="relative pb-3 pt-4">
        {engraving && (
          <div
            aria-hidden
            className="masthead-art hidden md:block"
            style={{ backgroundImage: `url(${artUrl(engraving)})` }}
          />
        )}
        <div className="relative flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <div className="flex items-center gap-2">
            <h1 className="font-display text-[length:--fs-title] font-semibold leading-none tracking-[-0.01em]">
              {title}
            </h1>
            {help && (
              <Popover>
                <PopoverTrigger asChild>
                  <Button size="icon-sm" variant="ghost" aria-label="Jak to działa?" title="Jak to działa?">
                    <HelpCircle />
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="start" className="max-w-sm text-sm leading-relaxed">
                  {help}
                </PopoverContent>
              </Popover>
            )}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-1.5">{actions}</div>}
        </div>
        {shownMeta.length > 0 && (
          <div className="meta-row relative mt-2.5">
            {shownMeta.map((item, i) => (
              <span key={i}>{item}</span>
            ))}
          </div>
        )}
      </header>
      <hr className="border-t border-rim-quiet" />
      <div className="pt-4">{children}</div>
    </div>
  );
}

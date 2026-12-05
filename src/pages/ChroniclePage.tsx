import { lazy, Suspense, useState } from "react";
import { Copy, Download } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/context/AppContext";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { CHRONICLE_EVENTS_KEY, reviveChronicleEvents, type ChronicleEvent } from "@/lib/chronicle";
import { buildRecap, buildTimeline, CHRONICLE_SUMMARIES_KEY, recapCounts, recapToText, type TimelineEntry } from "@/lib/chronicleRecap";
import { FACTIONS_KEY, type Faction } from "@/lib/factions";
import { reviveSecrets, type Secret } from "@/lib/secrets";
import {
  EMPTY_STATE, EMPTY_STRUCTURE, NARRATIVE_STATE_KEY, NARRATIVE_STRUCTURE_KEY, narrativeRecapLines, narrativeTimeline,
  type NarrativeState, type NarrativeStructure,
} from "@/lib/narrativeEngine";
import type { RecapGroup } from "@/lib/chronicleRecap";
import { cn } from "@/lib/utils";

const RichTextEditor = lazy(() => import("@/components/editor/RichTextEditor"));

type View = "kind" | "time";
const VIEWS = [{ value: "kind", label: "Według rodzaju" }, { value: "time", label: "Po kolei" }] as const;

const clockTime = (at: number) => new Date(at).toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit" });

/** The session's records on a vertical line, in the order they were written. */
function Timeline({ entries }: { entries: TimelineEntry[] }) {
  const dated = entries.filter((e) => e.at !== null);
  const undated = entries.filter((e) => e.at === null);
  const list = (items: TimelineEntry[]) => (
    <ol className="space-y-2 border-l border-border pl-4 text-sm">
      {items.map((e, i) => (
        <li key={i} className="relative">
          <span aria-hidden className="absolute -left-[1.3rem] top-[0.45rem] size-2 rounded-full bg-muted-foreground" />
          {e.at !== null && <time dateTime={new Date(e.at).toISOString()} className="mr-2 tabular-nums text-muted-foreground">{clockTime(e.at)}</time>}
          <span className="mr-2 rounded-sm border border-border px-1 text-[length:--fs-meta] text-muted-foreground">{e.label}</span>
          <span className="whitespace-pre-wrap">{e.text}</span>
        </li>
      ))}
    </ol>
  );
  return (
    <div className="space-y-4">
      {dated.length > 0 && list(dated)}
      {undated.length > 0 && (
        <section className="space-y-1">
          <h2 className="text-sm font-medium text-muted-foreground">Bez godziny</h2>
          {list(undated)}
        </section>
      )}
    </div>
  );
}

export default function ChroniclePage() {
  const { noteSessionCatalog, sessionNotes } = useApp();
  const { sessions } = noteSessionCatalog;
  const [events] = useLocalStorage<ChronicleEvent[]>(CHRONICLE_EVENTS_KEY, [], { revive: reviveChronicleEvents });
  const [secrets] = useLocalStorage<Secret[]>("rpg_secrets", [], { revive: reviveSecrets });
  const [factions] = useLocalStorage<Faction[]>(FACTIONS_KEY, []);
  const [summaries, setSummaries] = useLocalStorage<Record<string, string>>(CHRONICLE_SUMMARIES_KEY, {});
  const [pickedSessionId, setPickedSessionId] = useState(noteSessionCatalog.activeSessionId);
  const [structure] = useLocalStorage<NarrativeStructure>(NARRATIVE_STRUCTURE_KEY, EMPTY_STRUCTURE);
  const [story] = useLocalStorage<NarrativeState>(NARRATIVE_STATE_KEY, EMPTY_STATE);
  const [view, setView] = useState<View>("kind");

  const sources = { events, notes: sessionNotes, secrets, factions };
  // Scenes visited and decisions taken (Przygotowanie → Fabuła) come first: they are the session's story.
  const recapFor = (id: string): RecapGroup[] => {
    const lines = narrativeRecapLines(structure, story, id);
    return [
      ...(lines.scenes.length ? [{ kind: "other" as const, label: "Odwiedzone sceny", lines: lines.scenes }] : []),
      ...(lines.decisions.length ? [{ kind: "other" as const, label: "Kluczowe decyzje", lines: lines.decisions }] : []),
      ...buildRecap(id, sources),
    ];
  };
  const sessionId = sessions.some((s) => s.id === pickedSessionId) ? pickedSessionId : sessions[0]?.id;
  const session = sessions.find((s) => s.id === sessionId);
  const groups = session ? recapFor(session.id) : [];
  const summary = (session && summaries[session.id]) || "";
  const timeline = session && view === "time" ? buildTimeline(session.id, sources, narrativeTimeline(structure, story, session.id)) : [];

  const copy = async () => {
    if (!session) return;
    try {
      await navigator.clipboard.writeText(recapToText(session.name, groups, summary));
      toast.success("Skopiowano kronikę sesji");
    } catch {
      toast.error("Nie udało się skopiować");
    }
  };

  const download = () => {
    if (!session) return;
    const blob = new Blob([recapToText(session.name, groups, summary)], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Kronika - ${session.name}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-[18rem_1fr]">
        <ul className="space-y-2" aria-label="Sesje">
          {sessions.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => setPickedSessionId(s.id)}
                aria-current={s.id === sessionId}
                className={cn(
                  "w-full rounded-md border p-2 text-left hover:bg-accent",
                  s.id === sessionId && "border-primary bg-accent",
                )}
              >
                <div className="truncate text-sm font-medium">{s.name}</div>
                <div className="truncate text-xs text-muted-foreground">{recapCounts(recapFor(s.id))}</div>
              </button>
            </li>
          ))}
        </ul>

        {session && (
          <Card>
            <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-base">{session.name}</CardTitle>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={copy}>
                  <Copy className="h-4 w-4" /> Kopiuj jako tekst
                </Button>
                <Button size="sm" variant="outline" onClick={download}>
                  <Download className="h-4 w-4" /> Pobierz
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <Suspense fallback={<div className="field h-[calc(7rem+var(--h-control-sm)+0.5rem)]" aria-busy />}>
                <RichTextEditor
                  value={summary}
                  onChange={(text) => setSummaries((all) => ({ ...all, [session.id]: text }))}
                  placeholder="Twoje podsumowanie sesji (@ wstawia wzmiankę)"
                  aria-label="Podsumowanie sesji"
                />
              </Suspense>
              {groups.length === 0 && (
                <p className="text-sm text-muted-foreground">Na tej sesji nic jeszcze nie zapisano.</p>
              )}
              {groups.length > 0 && (
                <SegmentedControl size="sm" value={view} onValueChange={setView} options={VIEWS} aria-label="Układ kroniki" />
              )}
              {view === "time" && <Timeline entries={timeline} />}
              {view === "kind" && groups.map((g) => (
                <section key={g.label} className="space-y-1">
                  <h2 className="text-sm font-medium text-muted-foreground">{g.label}</h2>
                  <ul className="list-disc space-y-0.5 pl-5 text-sm">
                    {g.lines.map((line, i) => (
                      <li key={i} className="whitespace-pre-wrap">{line}</li>
                    ))}
                  </ul>
                </section>
              ))}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

import { prefersReducedMotion } from "@/hooks/useReducedMotion";
import { useState, useMemo, useEffect, useCallback, useRef, type ReactNode } from "react";
import { toast } from "sonner";
import { Plus, Flag } from "lucide-react";
import { useApp } from "@/context/AppContext";
import type { Combatant } from "@/context/AppContext";
import { useLocation } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { logChronicleEvent } from "@/lib/chronicle";
import { announce } from "@/lib/announce";
import { restoreAt, undoToast } from "@/lib/undo";
import { cn } from "@/lib/utils";
import { FightTabsBar } from "@/components/combat/FightTabsBar";
import { CombatPresetsMobileTab } from "@/components/combat/CombatPresetsPanel";
import { CombatRosterPanel } from "@/components/combat/CombatRosterPanel";
import { CombatViewModeNav, type CombatViewMode } from "@/components/combat/CombatViewModeNav";
import { CombatTurnBar } from "@/components/combat/CombatTurnBar";
import { CombatantCard, type ResourceDelta } from "@/components/combat/CombatantCard";
import { CombatSidePanel } from "@/components/combat/CombatSidePanel";
import { FightConditions } from "@/components/combat/FightConditions";
import { CombatAttackPanel } from "@/components/combat/CombatAttackPanel";
import { CombatantFormFields, emptyCombatant } from "@/components/combat/CombatantFormFields";
import { ROSTER_CARD_DRAG, isCombatRosterDragEvent, parseRosterCardKey } from "@/lib/combatDrag";
import { readCards, useCampaignSystem } from "@/lib/cardStore";
import { cardToCombatant } from "@/lib/cardRoster";
import { readNumberRef } from "@/lib/cardSchema";
import { rollDie } from "@/lib/dice";
import { useFinePointer } from "@/hooks/useFinePointer";
import { useFlip } from "@/hooks/useFlip";
import {
  MAX_COMBAT_FIGHTS,
  addPresetFromFight,
  createEmptyFight,
  removeFight,
  replaceFightCombatants,
  updateFightById,
  renameFight,
  setActiveFightId,
  setFightStatus,
} from "@/lib/combatSessions";

/** A participant whose main resource ran out (only when the tracker knows a maximum). */
function isOut(c: Combatant): boolean {
  return c.resource.max > 0 && c.resource.current <= 0;
}

function clampResource(c: Combatant, value: number): number {
  const floored = Math.max(0, value);
  return c.resource.max > 0 ? Math.min(c.resource.max, floored) : floored;
}

/** How long the change readout stays beside a participant (its fade-out starts at 1400 ms in .motion-delta). */
const DELTA_HOLD_MS = 1600;

/** The participant list; each copy (desktop and phone layouts) slides its own rows when the order changes. */
function CombatantList({ order, children }: { order: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useFlip(ref, order);
  return <div ref={ref} className="space-y-2 min-h-[80px]">{children}</div>;
}

export default function CombatPage() {
  const location = useLocation();
  const {
    combatants,
    setCombatants,
    activeFight,
    combatTurn: { order: sorted, turn: combatTurn, participant },
    moveTurn,
    resetTurn,
    combatSessions,
    setCombatSessions,
  } = useApp();
  const [system] = useCampaignSystem();
  const conditionNames = useMemo(() => system.conditions.map((condition) => condition.name), [system.conditions]);
  const [combatTab, setCombatTab] = useState<CombatViewMode>("walka");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Combatant | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showDead, setShowDead] = useState(true);
  const [actionAttackerId, setActionAttackerId] = useState<string | null>(null);

  const [newCombatant, setNewCombatant] = useState<Combatant>(() => emptyCombatant());
  const [deltas, setDeltas] = useState<Record<string, ResourceDelta>>({});
  const deltaTimers = useRef(new Map<string, number>());
  const [roundPulse, setRoundPulse] = useState(0);
  const [showAddForm, setShowAddForm] = useState(false);

  const finePointer = useFinePointer();
  const [dragKey, setDragKey] = useState<string | null>(null);
  const [fightDropActive, setFightDropActive] = useState(false);
  const isDraggingRoster = dragKey !== null;

  const resetDragUi = useCallback(() => {
    setDragKey(null);
    setFightDropActive(false);
  }, []);

  useEffect(() => {
    if (!isDraggingRoster) return;
    document.addEventListener("dragend", resetDragUi);
    return () => document.removeEventListener("dragend", resetDragUi);
  }, [isDraggingRoster, resetDragUi]);

  useEffect(() => {
    const tab = (location.state as { combatTab?: string } | null)?.combatTab;
    if (tab === "potwory") setCombatTab("karty");
  }, [location.state]);

  const clearDeltas = useCallback(() => {
    deltaTimers.current.forEach((timer) => window.clearTimeout(timer));
    deltaTimers.current.clear();
    setDeltas({});
  }, []);
  useEffect(() => clearDeltas, [clearDeltas]);

  /** Shows the net change the GM just made; quick successive changes add up in one readout. */
  const showDelta = useCallback((id: string, delta: number) => {
    if (delta === 0) return;
    setDeltas((prev) => {
      const value = (prev[id]?.value ?? 0) + delta;
      const next = { ...prev };
      if (value === 0) delete next[id];
      else next[id] = { value, seq: (prev[id]?.seq ?? 0) + 1 };
      return next;
    });
    window.clearTimeout(deltaTimers.current.get(id));
    deltaTimers.current.set(
      id,
      window.setTimeout(() => {
        deltaTimers.current.delete(id);
        setDeltas((prev) => {
          const next = { ...prev };
          delete next[id];
          return next;
        });
      }, DELTA_HOLD_MS),
    );
  }, []);

  useEffect(() => {
    setEditingId(null);
    setEditDraft(null);
    setExpandedId(null);
    setActionAttackerId(null);
    setShowAddForm(false);
    clearDeltas();
  }, [combatSessions.activeFightId, clearDeltas]);

  const { combatRound } = activeFight;
  const prevDisabled = !participant || (combatTurn === 0 && combatRound === 1);
  const displayed = showDead ? sorted : sorted.filter((c) => !isOut(c));

  const addCombatant = () => {
    if (!newCombatant.name.trim()) return;
    setCombatants((prev) => [...prev, { ...newCombatant, id: crypto.randomUUID(), name: newCombatant.name.trim() }]);
    setNewCombatant(emptyCombatant({ isEnemy: newCombatant.isEnemy }));
    setShowAddForm(false);
  };

  const removeCombatant = (id: string) => {
    const index = combatants.findIndex((c) => c.id === id);
    const removed = combatants[index];
    const fightId = combatSessions.activeFightId;
    setCombatants((prev) => prev.filter((c) => c.id !== id));
    if (actionAttackerId === id) setActionAttackerId(null);
    if (removed)
      undoToast(`Usunięto: ${removed.name}`, () =>
        setCombatSessions((prev) => updateFightById(prev, fightId, (f) => replaceFightCombatants(f, restoreAt(f.combatants, removed, index)))),
      );
  };

  // The latest state for undo buttons that outlive this render.
  const sessionsRef = useRef(combatSessions);
  sessionsRef.current = combatSessions;

  const closeFight = (id: string) => {
    const index = combatSessions.fights.findIndex((f) => f.id === id);
    const fight = combatSessions.fights[index];
    setCombatSessions((prev) => removeFight(prev, id));
    setActionAttackerId(null);
    if (!fight) return;
    undoToast(`Zamknięto walkę „${fight.name}”`, () => {
      // Saved state keeps at most MAX_COMBAT_FIGHTS, so a fight over the limit would vanish on reload.
      if (sessionsRef.current.fights.length >= MAX_COMBAT_FIGHTS) {
        toast.error(`Można prowadzić najwyżej ${MAX_COMBAT_FIGHTS} walk naraz. Zamknij którąś, aby przywrócić „${fight.name}”.`);
        return;
      }
      setCombatSessions((prev) => ({ ...prev, fights: restoreAt(prev.fights, fight, index) }));
    });
  };

  const duplicateCombatant = (c: Combatant) => {
    setCombatants((prev) => [
      ...prev,
      { ...c, id: crypto.randomUUID(), name: `${c.name} (kopia)`, resource: { ...c.resource, current: c.resource.max }, statuses: [] },
    ]);
  };

  const adjustResource = (id: string, delta: number) => {
    const c = combatants.find((x) => x.id === id);
    if (c) {
      const left = clampResource(c, c.resource.current + delta);
      announce(`${c.name}: ${delta < 0 ? `−${-delta}` : `+${delta}`}, zostało ${left}${c.resource.max > 0 ? `/${c.resource.max}` : ""}`);
      // What actually changed after the limits, not what was asked for: −5 from 2 shows −2.
      showDelta(id, left - c.resource.current);
    }
    setCombatants((prev) =>
      prev.map((c) => (c.id === id ? { ...c, resource: { ...c.resource, current: clampResource(c, c.resource.current + delta) } } : c)),
    );
  };

  // Set when the GM moves the turn, so the effect below speaks and scrolls only then (not on load or fight switch).
  const turnMoved = useRef(false);
  const lastRound = useRef(combatRound);
  useEffect(() => {
    const roundChanged = lastRound.current !== combatRound;
    lastRound.current = combatRound;
    if (!turnMoved.current) return;
    turnMoved.current = false;
    if (roundChanged) setRoundPulse((n) => n + 1);
    if (participant) announce(`Runda ${combatRound}, tura: ${participant.name}`);
    // Never pull the page away from a field the GM is typing in.
    if (document.activeElement?.matches("input, textarea, select, [contenteditable='true']")) return;
    // The desktop and mobile layouts each render the card; scroll to the one on screen, and only if it is off it.
    const card = [...document.querySelectorAll("[data-active-combatant]")].find((el) => el.getClientRects().length > 0);
    card?.scrollIntoView({ block: "nearest", behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }, [participant, combatRound]);

  const stepTurn = (direction: 1 | -1) => {
    if (!participant || (direction === -1 && prevDisabled)) return;
    turnMoved.current = true;
    moveTurn(direction);
    setActionAttackerId(null);
  };

  // N / Shift+N move the turn without reaching for the mouse; ignored while typing.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "n" || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      e.preventDefault();
      stepTurn(e.shiftKey ? -1 : 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const resetCombat = () => {
    turnMoved.current = true;
    resetTurn();
    setActionAttackerId(null);
  };

  const rollAllInitiative = () => {
    setCombatants((prev) =>
      prev.map((c) => {
        let base = 0;
        if (c.card) {
          const cardType = system.cards[c.card.kind];
          const ref = cardType.roles.initiative;
          if (ref) {
            const card = readCards(c.card.kind).find((x) => x.id === c.card!.id);
            if (card) base = readNumberRef(card.values, ref);
          }
        }
        return { ...c, initiative: rollDie(20) + base };
      }),
    );
    toast.success("Wylosowano inicjatywę");
  };

  const toggleStatus = (id: string, status: string) => {
    setCombatants((prev) => prev.map((c) =>
      c.id === id ? { ...c, statuses: c.statuses.includes(status) ? c.statuses.filter((s) => s !== status) : [...c.statuses, status] } : c
    ));
  };

  const startEdit = (c: Combatant) => { setEditingId(c.id); setEditDraft({ ...c }); };
  const saveEdit = () => {
    if (!editDraft) return;
    setCombatants((prev) => prev.map((c) => c.id === editDraft.id ? editDraft : c));
    setEditingId(null); setEditDraft(null);
  };

  const canAddFight = combatSessions.fights.length < MAX_COMBAT_FIGHTS;

  const handleNewFight = (presetId?: string) => {
    const preset = presetId ? combatSessions.presets.find((p) => p.id === presetId) : undefined;
    setCombatSessions((prev) => createEmptyFight(prev, preset));
    setCombatTab("walka");
    setEditingId(null);
    setActionAttackerId(null);
    setShowAddForm(false);
  };

  const handleFightDrop = (e: React.DragEvent) => {
    e.preventDefault();
    resetDragUi();
    const parsed = parseRosterCardKey(e.dataTransfer.getData(ROSTER_CARD_DRAG));
    if (!parsed) return;
    const card = readCards(parsed.kind).find((x) => x.id === parsed.id);
    if (!card) return;
    const combatant = cardToCombatant(card, system.cards[parsed.kind], parsed.kind !== "hero");
    setCombatants((prev) => [...prev, combatant]);
    toast.success(`Dodano „${combatant.name}” do walki`);
  };

  const fightDropHandlers = finePointer
    ? {
        onDragOver: (e: React.DragEvent) => {
          if (!isCombatRosterDragEvent(e)) return;
          e.preventDefault();
          e.dataTransfer.dropEffect = "copy";
          setFightDropActive(true);
        },
        onDragLeave: () => setFightDropActive(false),
        onDrop: handleFightDrop,
      }
    : {};

  const renderFightBody = () => (
    <>
      {activeFight?.status === "finished" && (
        <div className="motion-reveal flex items-center gap-2 rounded-lg border border-border bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
          <Flag className="h-3.5 w-3.5 shrink-0" />
          <span>Ta walka jest zakończona. Wznów ją z menu zakładki (⋮).</span>
        </div>
      )}

      {isDraggingRoster && finePointer && (
        <p className="rounded-md border border-primary/40 bg-primary/10 px-3 py-2 text-center text-xs font-medium text-primary">
          Upuść kartę tutaj, aby dodać uczestnika do walki
        </p>
      )}

      <CombatTurnBar
        combatRound={combatRound}
        roundPulse={roundPulse}
        combatTurn={combatTurn}
        participantCount={sorted.length}
        showDead={showDead}
        onToggleShowDead={() => setShowDead(!showDead)}
        onReset={resetCombat}
        onRollAllInitiative={sorted.length > 0 ? rollAllInitiative : undefined}
        onPrevTurn={() => stepTurn(-1)}
        onNextTurn={() => stepTurn(1)}
        prevDisabled={prevDisabled}
        nextDisabled={!participant}
      />

      {actionAttackerId && (
        <CombatAttackPanel
          key={actionAttackerId}
          attackerId={actionAttackerId}
          combatants={combatants}
          setCombatants={setCombatants}
          onResourceDelta={showDelta}
          onClose={() => setActionAttackerId(null)}
        />
      )}

      <CombatantList order={displayed.map((c) => c.id).join(" ")}>
        {displayed.map((c) => {
          const isActive = c.id === participant?.id;
          const isEditing = editingId === c.id;
          const isExpanded = expandedId === c.id;
          const isDead = isOut(c);

          return (
            <div key={c.id} data-flip-id={c.id}>
              <CombatantCard
                combatant={c}
                isActive={isActive}
                isEditing={isEditing}
                isExpanded={isExpanded}
                isDead={isDead}
                editDraft={editDraft}
                onEditDraftChange={setEditDraft}
                onSaveEdit={saveEdit}
                onCancelEdit={() => {
                  setEditingId(null);
                  setEditDraft(null);
                }}
                onStartEdit={() => startEdit(c)}
                onDuplicate={() => duplicateCombatant(c)}
                onRemove={() => removeCombatant(c.id)}
                onAction={() => setActionAttackerId(c.id)}
                onToggleExpand={() => setExpandedId(isExpanded ? null : c.id)}
                onAdjustHp={(delta) => adjustResource(c.id, delta)}
                onToggleStatus={(status) => toggleStatus(c.id, status)}
                conditionNames={conditionNames}
                resourceDelta={deltas[c.id]}
              />
            </div>
          );
        })}
        {sorted.length === 0 && (
          <Card>
            <CardContent className="p-6 text-center text-sm text-muted-foreground">
              {finePointer
                ? "Brak uczestników. Przeciągnij kartę z prawej kolumny lub dodaj poniżej."
                : "Brak uczestników. Dodaj poniżej lub użyj zakładki „Karty”."}
            </CardContent>
          </Card>
        )}
      </CombatantList>

      {!showAddForm ? (
        <button
          type="button"
          onClick={() => setShowAddForm(true)}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-lg border border-dashed border-border text-sm font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:bg-muted/30 hover:text-foreground"
        >
          <Plus className="h-4 w-4" />
          Dodaj uczestnika
        </button>
      ) : (
        <Card>
          <CardContent className="space-y-2 p-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">Nowy uczestnik</h3>
              <Button size="sm" variant="ghost" onClick={() => setShowAddForm(false)}>
                Anuluj
              </Button>
            </div>
            <CombatantFormFields combatant={newCombatant} onChange={setNewCombatant} idPrefix="new" />
            <div className="flex justify-end">
              <Button size="sm" onClick={addCombatant} disabled={!newCombatant.name.trim()} className="gap-1">
                <Plus className="h-3 w-3" />
                Dodaj
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
      <FightConditions />
    </>
  );

  return (
    <div className="flex flex-col gap-4 animate-fade-in min-h-0">

      <FightTabsBar
        fights={combatSessions.fights}
        activeFightId={combatSessions.activeFightId}
        presets={combatSessions.presets}
        canAddFight={canAddFight}
        onSelectFight={(id) => {
          setCombatSessions((prev) => setActiveFightId(prev, id));
          setActionAttackerId(null);
          setEditingId(null);
        }}
        onRenameFight={(id, name) => setCombatSessions((prev) => renameFight(prev, id, name))}
        onRemoveFight={closeFight}
        onToggleFinished={(id) => {
          const fight = combatSessions.fights.find((f) => f.id === id);
          if (!fight) return;
          if (fight.status !== "finished") logChronicleEvent({ kind: "combat", text: `Walka „${fight.name}” zakończona` });
          announce(fight.status === "finished" ? `Walka „${fight.name}” wznowiona` : `Walka „${fight.name}” zakończona`);
          setCombatSessions((prev) =>
            setFightStatus(prev, id, fight.status === "finished" ? "active" : "finished"),
          );
        }}
        onNewFight={handleNewFight}
      />

      <div className="hidden lg:flex lg:items-start lg:gap-4">
        <div
          className={cn(
            "min-w-0 flex-1 space-y-3 rounded-lg border-2 border-transparent p-1 -m-1 transition-[border-color,background-color,box-shadow] duration-standard",
            fightDropActive && "border-primary/50 bg-primary/[0.06] shadow-md ring-1 ring-primary/20",
          )}
          {...fightDropHandlers}
        >
          {renderFightBody()}
        </div>

        <CombatSidePanel
          className="w-72 xl:w-80 shrink-0 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-11rem)]"
          setCombatants={setCombatants}
          presets={combatSessions.presets}
          onSavePresets={(presets) => setCombatSessions((prev) => ({ ...prev, presets }))}
          onSaveAsPresetFromFight={(name) => {
            setCombatSessions((prev) => addPresetFromFight(prev, name, combatants));
          }}
          dragKey={dragKey}
          onDragStart={setDragKey}
          onDragEnd={resetDragUi}
        />
      </div>

      <div className="lg:hidden space-y-3">
        <CombatViewModeNav value={combatTab} onChange={setCombatTab} />

        {combatTab === "walka" && <div className="space-y-3">{renderFightBody()}</div>}

        {combatTab === "karty" && (
          <div className="flex min-h-[200px] flex-col rounded-lg border border-border bg-card/40">
            <CombatRosterPanel
              kinds={["monster", "npc", "hero"]}
              setCombatants={setCombatants}
              dragKey={dragKey}
              onDragStart={setDragKey}
              onDragEnd={resetDragUi}
            />
          </div>
        )}

        {combatTab === "presety" && (
          <CombatPresetsMobileTab
            presets={combatSessions.presets}
            onSavePresets={(presets) => setCombatSessions((prev) => ({ ...prev, presets }))}
            onSaveAsPresetFromFight={(name) => {
              setCombatSessions((prev) => addPresetFromFight(prev, name, combatants));
            }}
          />
        )}
      </div>
    </div>
  );
}
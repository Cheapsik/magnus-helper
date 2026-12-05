import { readJson, writeJson } from "@/lib/storage";

/** Rumour templates (Plotki): segments of entries composed into one rumour. */

export interface RumorSegment {
  id: string;
  name: string;
  entries: string[];
}

export interface RumorTemplate {
  id: string;
  name: string;
  prefix: string;
  segments: RumorSegment[];
  history: string[];
}

export interface RumorsConfig {
  templates: RumorTemplate[];
  activeTemplateId: string | null;
}

export const DEFAULT_RUMORS_CONFIG: RumorsConfig = {
  templates: [
    {
      id: "t1",
      name: "Plotka karczmana",
      prefix: "Podobno ",
      segments: [
        { id: "s1", name: "Kto", entries: ["stary kowal", "tajemniczy elf", "kupiec z południa", "miejscowy pijak", "wędrowny mnich", "szlachcic w przebraniu"] },
        { id: "s2", name: "Co zrobił", entries: ["ukradł coś cennego", "zniknął bez śladu", "zawarł pakt z diabłem", "ożenił się potajemnie", "sprzedał coś czego nie powinien"] },
        { id: "s3", name: "Gdzie", entries: ["w miejskiej zbrojowni", "za starym młynem", "na targowisku w środku nocy", "w podziemiach zamku", "w opuszczonej świątyni"] },
        { id: "s4", name: "Dlaczego", entries: ["bo był zdesperowany", "dla złota", "z miłości do kogoś nieodpowiedniego", "pod przymusem", "bo nie miał wyboru"] },
      ],
      history: [],
    },
    {
      id: "t2",
      name: "Haczyk fabularny",
      prefix: "Mówi się, że ",
      segments: [
        { id: "s5", name: "Zleceniodawca", entries: ["miejscowy mag", "kapitan straży", "bogata wdowa", "tajemnicza organizacja", "sam burmistrz"] },
        { id: "s6", name: "Zadanie", entries: ["szuka kogoś do odzyskania zagubionego artefaktu", "potrzebuje eskorty przez niebezpieczne tereny", "oferuje nagrodę za informacje", "chce cicho pozbyć się problemu", "szuka świadków pewnego zdarzenia"] },
        { id: "s7", name: "Komplikacja", entries: ["ale coś jest nie tak z jego historią", "ale ktoś inny też tego szuka", "ale czas nagli", "ale poprzedni najemnicy zniknęli", "ale prawdziwy cel jest inny"] },
      ],
      history: [],
    },
  ],
  activeTemplateId: "t1",
};

export const RUMORS_KEY = "rpg_rumors_config";

export function loadRumorsConfig(): RumorsConfig {
  return readJson<RumorsConfig>(RUMORS_KEY, DEFAULT_RUMORS_CONFIG);
}

export function saveRumorsConfig(cfg: RumorsConfig) {
  writeJson(RUMORS_KEY, cfg);
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/** One rumour from a template: a random entry of every segment that has entries; "" when none has. */
export function composeRumor(template: RumorTemplate): string {
  const filled = template.segments.filter((s) => s.entries.length > 0);
  if (filled.length === 0) return "";
  return (template.prefix || "") + filled.map((s) => pickRandom(s.entries)).join(" ");
}

/** The template a quick roll uses: the active one if it has entries, else the first that has. */
export function rumorTemplateToRoll(config: RumorsConfig): RumorTemplate | undefined {
  const usable = (t: RumorTemplate) => t.segments.some((s) => s.entries.length > 0);
  const active = config.templates.find((t) => t.id === config.activeTemplateId);
  return active && usable(active) ? active : config.templates.find(usable);
}

/** Records a rolled rumour in its template's history (last 10). */
export function withRumorInHistory(config: RumorsConfig, templateId: string, text: string): RumorsConfig {
  return {
    ...config,
    templates: config.templates.map((t) => (t.id === templateId ? { ...t, history: [text, ...(t.history || [])].slice(0, 10) } : t)),
  };
}

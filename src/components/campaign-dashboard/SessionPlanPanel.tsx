import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { artUrl } from "@/lib/campaignArt";
import type { CampaignOverview } from "@/lib/campaignOverview";
import type { Secret } from "@/lib/secrets";
import { cn } from "@/lib/utils";

type Props = {
  overview: CampaignOverview;
  onAddScene: (text: string) => void;
  onRevealSecret: (secret: Secret, revealed: boolean) => void;
};

export function SessionPlanPanel({ overview, onAddScene, onRevealSecret }: Props) {
  const { nextSession, plan } = overview;
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    onAddScene(draft);
    setDraft("");
  };

  return (
    <section aria-labelledby="session-plan" className="panel px-6 pb-5 pt-6 md:px-8 md:pt-7">
      <div className="flex items-start justify-between gap-4">
        <h2 id="session-plan" className="font-display text-[1.5rem] font-semibold leading-tight">
          Plan sesji
        </h2>
        <Button asChild size="icon-sm" variant="ghost" aria-label="Edytuj w Przygotowaniu" title="Edytuj w Przygotowaniu">
          <Link to="/prep">
            <Pencil />
          </Link>
        </Button>
      </div>

      {!nextSession ? (
        <p className="mt-4 text-[length:--fs-sm] text-muted-foreground">
          Plan pojawi się, gdy kampania będzie miała sesję.{" "}
          <Link to="/notes" className="text-primary hover:underline">Utwórz ją w Zapiskach</Link>.
        </p>
      ) : (
        <>
          {plan.strongStart ? (
            <p className="mt-4 whitespace-pre-line text-[length:--fs-base] leading-relaxed text-foreground/90">
              {plan.strongStart}
            </p>
          ) : (
            <p className="mt-4 text-[length:--fs-sm] text-muted-foreground">
              Brak mocnego początku.{" "}
              <Link to="/prep" className="text-primary hover:underline">Zapisz go w Przygotowaniu</Link>.
            </p>
          )}

          <div className="ornament-rule mx-auto mt-4 max-w-[18rem]" aria-hidden />

          <h3 className="mt-5 font-display text-[1.3125rem] font-semibold leading-tight">Kluczowe sceny</h3>
          {plan.scenes.length === 0 ? (
            <p className="mt-2 text-[length:--fs-sm] text-muted-foreground">Nie zaplanowano jeszcze żadnej sceny.</p>
          ) : (
            <ol className="mt-3 space-y-2">
              {plan.scenes.map((scene, i) => (
                <li
                  key={i}
                  className="flex items-center gap-4 rounded-[--radius] border border-rim-quiet bg-[hsl(var(--secondary)/0.4)] px-4 py-3 shadow-[inset_0_1px_0_hsl(var(--lit-edge)/0.06),0_1px_2px_hsl(0_0%_0%/0.4)]"
                >
                  <span aria-hidden className="w-5 shrink-0 text-center font-display text-[length:--fs-base] text-primary/80 tabular-nums">
                    {i + 1}
                  </span>
                  <img src={artUrl(scene.icon)} alt="" className="h-8 w-8 shrink-0 object-contain" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[length:--fs-base] font-medium leading-snug text-foreground [overflow-wrap:anywhere]">
                      {scene.title}
                    </p>
                    {scene.description && (
                      <p className="mt-0.5 text-[length:--fs-sm] leading-snug text-muted-foreground [overflow-wrap:anywhere]">
                        {scene.description}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          )}

          {adding ? (
            <form onSubmit={submit} className="mt-3 flex gap-2">
              <input
                autoFocus
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    setAdding(false);
                    setDraft("");
                  }
                }}
                placeholder="Tytuł sceny: krótki opis"
                aria-label="Nowa scena"
                className="field flex-1"
              />
              <Button type="submit" disabled={!draft.trim()}>Dodaj</Button>
              <Button type="button" variant="ghost" onClick={() => { setAdding(false); setDraft(""); }}>
                Anuluj
              </Button>
            </form>
          ) : (
            <Button variant="ghost" size="sm" className="mt-2 -ml-2" onClick={() => setAdding(true)}>
              <Plus /> Dodaj scenę
            </Button>
          )}

          {plan.secrets.length > 0 && (
            <>
              <h3 className="mt-6 font-display text-[1.3125rem] font-semibold leading-tight">Sekrety do odkrycia</h3>
              <ul className="mt-2 space-y-1">
                {plan.secrets.map((secret) => {
                  const revealed = Boolean(secret.revealedInSessionId);
                  return (
                    <li key={secret.id}>
                      <label className="flex cursor-pointer items-start gap-3 rounded-[--radius] px-1 py-1.5 hover:bg-secondary/40">
                        <Checkbox
                          className="mt-0.5"
                          checked={revealed}
                          onCheckedChange={(checked) => onRevealSecret(secret, checked === true)}
                        />
                        <span
                          title={secret.text}
                          className={cn("line-clamp-2 [overflow-wrap:anywhere]", revealed ? "text-muted-foreground line-through" : "text-foreground")}
                        >
                          {secret.name?.trim() || secret.text}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </>
      )}
    </section>
  );
}

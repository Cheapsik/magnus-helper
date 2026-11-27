# Gdzie skończyliśmy: przebudowa na system uniwersalny

Gałąź `feat/campaigns`, commity lokalne (bez pusha, bez merge'a; merge robi właściciel repo).
Decyzje projektowe: `CONTEXT.md` + `docs/adr/0006`–`0009`. Plan IP: `IP_CLEANUP_PLAN.md`.

Stan: `tsc` 0 błędów, testy 149/149 (w tym „IP guard”), `vite build` OK, ESLint 7 błędów `no-empty` (wszystkie zastane, w nieruszanych plikach: `mobileAudioUnlock.ts`, `sessionNotesMigration.ts`).

## Zrobione
1. **Model** (`src/lib/cardSchema.ts`, `campaignSystem.ts`, `systemTemplates.ts`, `cardStore.ts`, `dataReset.ts`, `diceNotation.ts`): konfigurowalna struktura kart, role pól, rodzaje testów i ataku, stany, waluta; neutralny szablon i pusta struktura; reset danych sprzed przebudowy (bez migracji).
2. **Edytor struktury kart** (Ustawienia → Karty), **kreator kampanii**, **karty** bohaterów/NPC/potworów z generatorem „Losuj”.
3. **Testy**: `testEngine.ts` + `TestsPage` + edytor (Ustawienia → Testy). Stare `difficultyPresets`/`testHistory` usunięte z `AppContext` i `dice.ts`; Skrzynka MG linkuje do ustawień testów.
4. **Walka**: generyczny `Combatant`, roster z kart, stany z kampanii oraz
   - `src/lib/combatEngine.ts` (+ testy): `resolveHit` (self / vsDefense / opposed z zasadą remisu / manual) i `resolveDamage` (kości z karty, wartość stała lub ręczna, `+ pole atakującego`, `+ margines`, redukcja z minimum 0/1, lokacje z kością albo odwróconym k100, redukcja per lokacja). `resolveTest` przyjmuje `difficultyValue` (obrona celu w miejsce stopnia trudności);
   - `CombatAttackPanel.tsx`: wybór rodzaju ataku i celu, rzut, ręczne „Trafienie/Pudło”, kości obrażeń z karty, „Zadaj X” odejmujące od zasobu głównego (sprawdzone w przeglądarce na uczestnikach bez kart);
   - `CombatSettingsEditor.tsx` (Ustawienia → Walka): rodzaje ataku, typy obrony, tabela lokacji; w edytorze kart (`RolesEditor`) przypisanie pól do obron i redukcji per lokacja.
5. **Listy kampanii**: stany, waluta, łup i sklep na walucie kampanii.
6. **Sprzątanie IP**: usunięte tło logowania z okładkami cudzych podręczników (gradient CSS), martwe style `.sheet-*`/`.armor-*`, `og:image`, `raport-projektu-dla-konsultanta.md`; test `src/test/ipGuard.test.ts` skanuje `src/`, `public/`, `docs/` i `index.html` pod kątem listy z `IP_CLEANUP_PLAN.md` §4.2.

7. **Nowe moduły (2026-10-22, analiza w `docs/konkurencja-funkcje.md`)**:
   - `/prep`: przygotowanie sesji (mocny początek, sceny, sekrety i tropy z ujawnianiem, `src/lib/secrets.ts`);
   - `/clocks`: zegary postępu, także jako zakładka „Zegary” w trackerze (`src/lib/clocks.ts`);
   - `/calendar`: kalendarz kampanii, data świata na pasku statusu (`src/lib/campaignCalendar.ts`);
   - `/tables`: tabele losowe z `[[tabela tabel]]` (`src/lib/randomTables.ts`);
   - `/factions`: frakcje i drabina reputacji (`src/lib/factions.ts`);
   - `/player-screen`: ekran graczy w drugim oknie, sterowany z zakładki „Ekran” w trackerze (`src/lib/playerScreen.ts`);
   - wzmianki na kartach (`src/lib/mentionIndex.ts`), własne pliki audio w Ambiencie (IndexedDB, `src/lib/audioStore.ts`), PWA (`vite-plugin-pwa`).

   - `/chronicle` kronika sesji (dziennik zdarzeń `src/lib/chronicle.ts`, do którego zapisują zegary, kalendarz, walka, sekrety, frakcje i podróże), `/maps` mapy z pinezkami (obrazy w IndexedDB), `/gm-screen` ekran MG z kafelków, `/travel` podróże, `/safety` granice, zasłony i pauza (karta X) na ekranie graczy.

   - **Gracze i materiały (Supabase)**: 5 migracji w `supabase/migrations/`, wgrane do projektu `emrwiedgpxdccgcgqncz` (`supabase link` + `supabase db push`; projekt nie nadaje nowym tabelom uprawnień, stąd jawne GRANT). Dane w `src/lib/sharedCampaigns.ts` (błędy chmury tłumaczone w `friendlyError`), strona MG `/materials`, Panel gracza pod `/player` (`src/pages/PlayerApp.tsx`). Zaproszenie `/join/:token` → zapamiętany token → `/player`; rozpatrywane raz przez `invite_status` (członek → kampania, właściciel → widok MG, nowy → nazwa). Logowanie Google i potwierdzenie maila wracają na `/join/<token>` (w Supabase dodano Redirect URLs dla localhost i GitHub Pages). Tryb aplikacji `magnus_app_role` (Automatycznie/MG/Gracz): bez własnych kampanii, z członkostwem → `/player`. Ścieżka gracza nie była testowana na drugim koncie przez asystenta; użytkownik testuje w incognito.

   - **Kampanie w chmurze (2026-10-30, ADR 0010)**: migracja `supabase/migrations/20261030120000_campaign_data.sql` (tabele `campaigns`, `campaign_data`, bucket `campaign-files`), synchronizacja `src/lib/cloudSync.ts` + kolejka `src/lib/syncQueue.ts`. Pobranie kopii konta przed renderem (`main.tsx`), wysyłka zmian w tle co ~3 s, przy zmianie karty/offline i po powrocie sieci; pliki map i audio pobierane z chmury przy pierwszym użyciu. **Migracja nie jest jeszcze wgrana do projektu** (`supabase db push`); do tego czasu aplikacja działa jak dotąd, a lokalne kampanie wyślą się po wgraniu. Bez synchronizacji na żywo między urządzeniami (zmiany widać po przeładowaniu) i bez wskaźnika stanu synchronizacji w UI.

## Do zrobienia
1. **Ścieżka karta → atak w UI**: silnik ma testy jednostkowe, ale panel z uczestnikami z kart (źródła z `testType.sources`, obrona z karty, kości broni z tabeli) nie był jeszcze przeklikany w przeglądarce.
2. **Import/eksport systemu kampanii** (`*.magnus-rules.json`, `IP_CLEANUP_PLAN.md` §6): schemat Zod, limity rozmiaru, `rightsAttestation`, UI w `settings/DataManager.tsx`. Bez tego nie da się przenieść własnego systemu między kampaniami ani go udostępnić.
3. **Marka**: kontrola znaku „Magnus” (EUIPO/USPTO/UPRP, klasy 9/41/42) i decyzja o ewentualnej zmianie nazwy.
4. **ADR o polityce IP i treści użytkownika**, regulamin, procedura zgłaszania naruszeń, przegląd licencji zależności i assetów (`favicon`, dźwięki `dice-box`). Do ustalenia z prawnikiem od IP.
5. **Ekspozycja publiczna** (P0-1…P0-3 w planie IP, po stronie właściciela): push i merge `chore/ip-cleanup-p0`, przebudowa albo wyłączenie `gh-pages`, widoczność repo i historia gita.

6. **Po nowych modułach**:
   - `ShowToPlayersButton` (`src/components/player-screen/`) nie jest jeszcze podpięty w notatkach i kodeksie;
   - wzmianki nie przewijają do konkretnej notatki ani wpisu kodeksu (strony nie przyjmują id);
   - stara kategoria notatek „Tropy” nie jest połączona z nowymi sekretami;
   - ikony PWA są powiększone z favicon 256 px;
   - logowanie offline zależy od zapisanej sesji Supabase i nie było testowane;
   - mapy: nie przeklikane w przeglądarce (wgrywanie obrazu, pinezki, dotyk); brak przybliżania dwoma palcami;
   - obrazy map i pliki audio (IndexedDB) nie trafiają do eksportu danych.

## Uwagi
- Gałąź `chore/ip-cleanup-p0` (commit `e5cb367`, od `main`) usuwa treści WFRP z `main`; czeka na decyzję o pushu/merge'u.
- Przy pierwszym uruchomieniu nowej wersji dane w przeglądarce są czyszczone (ADR 0008).
- Atak: `vsDefense` podstawia pole obrony celu w miejsce wartości stopnia trudności; `opposed` wymaga sukcesu atakującego i wyższego wyniku (margines / suma / sukcesy zależnie od trybu).

## Redesign wnętrza — stan wyjściowy

Zrzuty przed zmianami (1440 i 390 px) zapisano poza repozytorium w `~/Documents/Codex/2026-11-27/wej/work/przed/`.

Wykończenie kontrolek (plan: `UI_CONTROLS_PLAN.md`, prompt: `UI_CONTROLS_PROMPT.md`):

- Kolory ramek i mosiądzu są w `:root` w `src/index.css` (`--rim`, `--rim-quiet`, `--rim-strong`, `--etch`, `--bronze`, `--ember`). Mosiądz ma jedną implementację: `.brass-action` (wariant `default` przycisku) i `.brass-choice` (wariant `chosen`), z teksturą `public/assets/worn-brass.webp`.
- `src/campaign-desktop.css`: wygląd kontrolek, zakładek, pól, odznak i okien obowiązuje na każdej trasie i szerokości (`:root body`, także w portalach). Blok `@media (min-width: 1024px)` ustawia tylko zaokrąglenie i wysokość kontrolek oraz wygląd menu bocznego. Dodatki układu spoza planu (nagłówek strony z grafiką, Ustawienia w dwóch kolumnach, gradient paska tury, wyłączona animacja treści, znacznik `campaign-interior`) zostały usunięte.
- Wybrane opcje w grupach używają `variant="chosen"` i `aria-pressed`; przełączniki segmentowe to `role="tablist"` / `role="tab"` z `aria-selected`.
- Przeróbka układu strony Testy została cofnięta (`65667fe`); strona ma układ z `987bc4c`.
- Kontrast: ciemny tekst na mosiądzu ≥ 4.75:1 w najciemniejszym punkcie tekstury.
- Nie sprawdzono: widok 390 px poza Testami i Startem (sprawdzone w ramce 390 px, bo okna przeglądarki nie da się zmniejszyć).

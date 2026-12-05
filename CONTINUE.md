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

## Redesign: Magnus UI — Grimdark Material

Wzór: makieta strony Testy (shell, kontrolki) i makieta przeglądu kampanii (tylko materiały: pergamin, pieczęć, ornamenty; jej nazwy i treść są cudzym IP). Etap 1: kontrolki i materiały; układ stron później.

- Tokeny i materiały są w `src/index.css`: `.mat-charcoal`, `.mat-panel`, `.mat-well`, `.mat-leather`, `.mat-parchment`, kontrolki `.control-leather`, `.control-board`, `.control-outline`, `.control-ghost`, `.control-destructive`, `.field`, shell `.shell-sidebar`, `.shell-topbar`, `.nav-item`, `.nav-heading`.
- `--primary` to mosiądz (tusz: `text-`, `border-`, `ring-primary`), a `bg-primary` to skóra oxblood (nadpisane w `tailwind.config.ts` → `backgroundColor`).
- Fonty (od 2026-12-06): Alegreya tylko w nagłówkach (strony, dialogi, panele) i tekście narracji; Alegreya Sans we wszystkim innym (przyciski, etykiety, pola, listy, liczby). Rozmiary tylko ze skali `--fs-*` (`text-2xs`…`text-lg` w Tailwindzie czytają te tokeny).
- `SegmentedControl` (`src/components/ui/segmented-control.tsx`) zastąpił ręczne przełączniki `role="tablist"` w Testach, Strukturze kart, Generatorze podziemi i trackerze walki.
- Katalog komponentów: `/ui`, tylko w `npm run dev`.
- Tekstury i ryciny: `public/assets/magnus/` (kopia wybranych plików z `magnus-ui-assets/`). Każdy materiał nakłada na teksturę zasłonę tonu; mosiężna ramka to warstwa `--tex-brass` przycięta do `border-box` pod przezroczystym obramowaniem, jej jasność ustawia `--rim-veil`. Rycina w nagłówku: `PAGE_ENGRAVINGS` w `Layout.tsx` (na razie tylko Testy).
- Nie sprawdzono: widok 390 px (okna przeglądarki nie da się zmniejszyć).

## Komponenty UI i ruch (2026-12-04)

Audyt bibliotek (Kibo UI, ReUI, Animate UI, shadcn, Intent UI), macierz decyzji, licencje i raport fazy 1 są w `docs/ui-komponenty.md`. Faza 1 (zachowanie i animacje Tabs, Dialog, Sheet, Accordion, Collapsible, sidebar, Popover, Dropdown, Select, Tooltip, Checkbox, Switch; tokeny `--dur-*`/`--ease-*`) zrobiona, bez nowych zależności, czeka na ocenę właściciela. Faza 2: edytor Markdown na TipTapie w Notatkach, Wątkach, Kronice, mocnym początku i Kalendarzu; ściągi, opisy kart i materiały czekają na decyzję o widoku tylko do odczytu; faza 3 (tabela w rejestrach kart, bez TanStack) zrobiona; faza 4 (dnd-kit w Wątkach i scenach, z klawiaturą) zrobiona; faza 5 (media: kadrowanie portretów i materiałów, przybliżanie i przechodzenie w podglądzie materiałów, wspólna strefa wgrywania) zrobiona; widok Markdown tylko do odczytu w ściągach i materiałach zrobiony (pola „Długi tekst” kart celowo bez zmian); faza 6 (klawiatura w siatce miesiąca kalendarza, oś czasu „Po kolei” w Kronice; bez wykresu Gantta) zrobiona; faza 7 (ogłoszenia dla czytnika ekranu przy rzutach, testach, turach i obrażeniach; „Cofnij” po usunięciu uczestnika, zamknięciu walki, obrażeniach z panelu ataku i usunięciu kafelka ekranu MG; aktywny uczestnik oznaczony i przewijany) zrobiona. UI Showcase (nowe bloki, `/dev/ui` bez logowania) i testy regresji wizualnej w Playwright (`npm run test:visual`) zrobione; to zamyka brief. Audyt UX/UI wszystkich stron (cztery przeglądy, propozycje poprawek z priorytetami) jest w `docs/ux-audyt-2026-12.md`. Pomysł na później: zapisywać przy zdarzeniu kroniki także datę w świecie (z kalendarza kampanii), żeby kiedyś zbudować oś czasu całej kampanii; to zmiana modelu danych. Animate UI ma licencję MIT + Commons Clause: nie kopiować jego kodu bez decyzji.

## Wygląd: ujednolicanie (2026-12-05/06, gałąź `theme-refinement`)

Właścicielowi chodzi o **wygląd**: układ, wygląd kontrolek, upraszczanie. Nie o szukanie błędów (te zgłaszać krótko i osobno). Zmiany idą strona po stronie, na podstawie jego zrzutów ekranu.

Zrobione:
- `211ba5c` naprawy z audytu UX (potwierdzenia usuwania, szkice formularzy, martwe przyciski).
- `de390ca` Ekran MG: kafelki przeciąga się w miejscu, bez trybu edycji; akcje kafelka w menu „⋯”.
- `1eecb13` jeden krój interfejsu i jedna skala rozmiarów (wyżej, w „Fonty”); bez `font-mono`, bez rozmiarów w pikselach.
- `d296e3e` jeden wygląd wybranej opcji: `control-chosen` (wciśnięta płytka, złota krawędź i napis). Czerwony jest tylko dla akcji. Przyciski: `variant={x ? "chosen" : "outline"}`; własne elementy: klasy `control-chosen` / `control-outline`; przełączniki: `SegmentedControl`.
- `0eb7722` serwer deweloperski przekierowuje `/magnus-helper` na `/magnus-helper/`.
- `fb607e6` luki między zakładkami: szybkie akcje Sceny używają Plotek (`src/lib/rumors.ts`) i Generatora łupu (`rollLoot` w `lootDb.ts`); kafelek Kości zapisuje historię; Baza wiedzy w menu, gdy ma treść; Sekrety łączą się z Wątkami (`questIds`); plan sesji ma „punkty planu” zamiast „scen”.
- `7a8911e` mapa aplikacji: `docs/app-map/` z `scripts/app-map.py` (`npm run map`). Folder „Magnus Helper” w sejfie Obsidiana właściciela to dowiązanie do `docs/app-map`.

Do zrobienia (zaproponowane, kolejność wg korzyści; robić po jednym, ze zrzutami przed i po):
1. ~~**Nagłówki stron**~~ zrobione: jeden zwarty nagłówek na wszystkich stronach (`PageFrame` w `Layout.tsx`, `--fs-title` zmniejszony), ok. 55 px zamiast 115; szerokość 112rem tylko na `WIDE_PAGES` (Ekran MG). W Testach „Edytuj rodzaje testów” jest przyciskiem w nagłówku.
2. ~~**Jeden styl zakładek**~~ zrobione: `tabClass(active)` w `ui/tabs.tsx` daje wygląd zakładki linkom Startu, panelowi bocznemu walki i mobilnemu przełącznikowi trybu walki; pasek mapy relacji to jeden rząd przycisków bez ramek (włączone: `chosen`), „Ukryj UI” i „Panel” jako ikony.
3. ~~**Szerokości formularzy**~~ zrobione w Testach: wybór karty 18rem, pola 16rem, modyfikator 12rem, „Z karty / Wpisz ręcznie” obok etykiety. Inne strony nieprzejrzane pod tym kątem.
4. ~~**Drobne kontrolki**~~ zrobione: koło postępu ma jedno menu „⋯” (Edytuj, Wyzeruj, Przesuń, Usuń) przy −/+; Kości używają `NumberInput` z licznikiem, a przycisk przywracania („↺ 1”, „↺ 0”) pokazuje się tylko po zmianie wartości.
- Na później: Ekwipunek jest prostą listą, osobną od bazy przedmiotów z Generatora łupu (decyzja właściciela, czy to łączyć).

Nie sprawdzone w przeglądarce: szybkie akcje Sceny (sprawdzone testami), lista wątków w edytorze sekretu (brak wątków w danych), przełącznik Stoper/Minutnik, okno `/player-screen` i widoki telefonowe po zmianie fontów. ESLint: jeden zastany błąd `no-empty` w `TimersPage.tsx`.

Dane w przeglądarce właściciela są prawdziwe i synchronizowane z chmurą: nie zapisywać w nich niczego testowego bez zgody.

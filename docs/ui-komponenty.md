# Komponenty UI: audyt, macierz i postęp faz

Zasada: z zewnętrznych bibliotek bierzemy zachowanie, nie wygląd. Materiały, tokeny i assety Magnusa zostają bez zmian (ADR 0011).

## Stan wyjściowy (2026-12-04)

- React 18.3, TypeScript, Vite, Tailwind 3.4 z `tailwindcss-animate`. Bez CSS Modules.
- Prymitywy: shadcn/ui na Radix (`src/components/ui`), stylowane neutralnymi klasami `surface-*` i `control-*` z `index.css`.
- Animacje: CSS (`tailwindcss-animate` i własne keyframes w `index.css`). Bez `motion`/framer-motion. Globalna reguła `prefers-reduced-motion` w `index.css` skraca każdą animację i przejście do ~0 ms.
- Drag-and-drop: natywne HTML5 (walka, wątki, sklep, łup, ambient, mapa relacji). Bez dnd-kit.
- Edytor tekstu: zwykłe `Textarea` (28 plików). Bez edytora rich text.
- Tabele: `ui/table` (sklep, łup, tabele losowe, ambient). Rejestry kart (Bohaterowie, NPC, Potwory) to siatka kafelków, nie tabela.
- Toasty: tylko sonner. Radix toast był martwym kodem.
- Katalog komponentów: `/ui` (`UiShowcasePage`, tylko `npm run dev`).
- Nieużywane prymitywy: `menubar`, `hover-card`, `context-menu`, `navigation-menu`. Nie ruszane w fazie 1.

## Licencje bibliotek (sprawdzone 2026-12-04)

| Biblioteka | Licencja | Płatne części | Zależności istotne dla nas | Uwagi |
|---|---|---|---|---|
| shadcn/ui | MIT | brak | Radix | Już w projekcie. |
| Kibo UI | MIT (repo `shadcnblocks/kibo`) | brak | shadcn, Radix; Kanban na dnd-kit, Editor na TipTap | Kod do skopiowania (copy-and-own). |
| ReUI | MIT dla darmowych komponentów | Pro: bloki, szablony, edytor rich text (licencja własnościowa) | TanStack Table + Virtual (Data Grid), dnd-kit (Kanban), Headless Tree | Brać tylko darmowe komponenty. Bloków Pro nie dotykać. |
| Animate UI | **MIT + Commons Clause** | nie stwierdzono | `motion` | Wolno używać w produkcie komercyjnym, nie wolno sprzedawać ani redystrybuować samych komponentów. W fazie 1 nie skopiowano kodu, tylko odtworzono zachowanie w CSS. |
| Intent UI | MIT (wg stopki strony; pliku LICENSE nie udało się odczytać) | bloki na osobnej stronie, niesprawdzone | React Aria | Inna rodzina prymitywów niż Radix; mieszanie zdublowałoby prymitywy. |
| 21st.dev | brak jednej licencji, każdy komponent osobno | platforma płatna | różne | Tylko po sprawdzeniu licencji konkretnego komponentu. |
| Untitled UI React | część MIT, reszta własnościowa | PRO | React Aria, Tailwind 4, React 19 | Niezgodny stos (Tailwind 4, React 19). Nie używać. |

Craftwork i Unstill: nie sprawdzane, nic z nich nie wzięto.

## Macierz komponentów

Decyzje: **zachować**, **rozszerzyć** (dopracować istniejący), **zaadaptować** (przenieść zewnętrzny kod pod Magnusa), **zastąpić**. Wiersze faz 2–7 są wstępne; każdą fazę zaczynamy od ich weryfikacji.

| Magnus | Odpowiednik zewnętrzny | Źródło | Korzyść | Ryzyko | Nowe zależności | Licencja | Zakres | Priorytet | Decyzja |
|---|---|---|---|---|---|---|---|---|---|
| Tabs | Animated Tabs | Animate UI (wzór) | przesuwany wskaźnik | pomiar pozycji w JS | brak | — | `ui/tabs.tsx` | P0 | rozszerzyć ✔ |
| SegmentedControl | Animated Toggle Group | Animate UI (wzór) | przesuwana „skóra” wyboru | materiał na elemencie, nie na wskaźniku | brak | — | `ui/segmented-control.tsx` | P1 | zachować na razie |
| Dialog, AlertDialog | Animated Dialog | Animate UI (wzór) | spokojniejsze wejście, tokeny | — | brak | — | `ui/dialog`, `ui/alert-dialog` | P0 | rozszerzyć ✔ |
| Sheet | — | — | czasy z tokenów (było 500 ms) | — | brak | — | `ui/sheet.tsx` | P0 | rozszerzyć ✔ |
| Accordion, Collapsible | Animated Accordion | Animate UI (wzór) | wysokość + opacity, brak ucinania fokusu | — | brak | — | `ui/accordion`, `ui/collapsible` | P0 | rozszerzyć ✔ |
| Grupy sidebara | Animated Sidebar | Animate UI (wzór) | płynne rozwijanie | — | brak | — | `Layout.tsx` (`NavGroup`) | P0 | rozszerzyć ✔ |
| Popover, Dropdown, Select, Tooltip | Animated Popover/Dropdown/Tooltip | Animate UI (wzór) | wyrastanie z punktu zakotwiczenia | — | brak | — | 4 pliki `ui/` | P0 | rozszerzyć ✔ |
| Checkbox | Animated Checkbox | Animate UI (wzór) | rysowany znacznik | — | brak | — | `ui/checkbox.tsx` | P0 | rozszerzyć ✔ |
| Switch | Animated Switch | Animate UI (wzór) | płynne przyciemnienie gałki | — | brak | — | `ui/switch.tsx` | P0 | rozszerzyć ✔ |
| Toast (sonner) | Animated Toast | — | sonner ma już animacje i reduced motion | — | brak | MIT | usunięty martwy Radix toast | P0 | zachować ✔ |
| Notatki, opisy (`Textarea`) | Editor | Kibo UI (TipTap) | formatowanie, listy, linki | zmiana formatu danych (tekst → dokument), duży bundle, sync per klucz | `@tiptap/*` | MIT | moduły notatek, scen, kroniki | P0 (faza 2) | do decyzji: migracja danych |
| Wgrywanie obrazów (`input type=file`) | Dropzone | Kibo / Intent UI (wzór) | przeciąganie plików | — | najpewniej brak (natywne zdarzenia) | MIT | Mapy, Materiały, karty | P1 | rozszerzyć |
| Rejestry kart (kafelki) | Data Grid | ReUI (TanStack Table) — tylko wzór | sortowanie, filtr, wybór kolumn | kolumny z ról i z pól wybranych przez MG (ADR 0003) | brak (własny kod na `ui/table`) | — | Bohaterowie, NPC, Potwory | P1 (faza 3) | zrobione ✔ |
| Wątki, przygotowanie sesji (natywne DnD) | Kanban | Kibo / ReUI (dnd-kit) | DnD z klawiatury, overlay | nowa biblioteka DnD obok natywnego | `@dnd-kit/*` | MIT | `QuestsPage`, `/prep` | P1 (faza 4) | zrobione (faza 4) |
| Kolejność w trackerze walki (natywne DnD) | Sortable List | Kibo / ReUI (dnd-kit) | DnD z klawiatury | jak wyżej | `@dnd-kit/*` | MIT | `combat/*` | P1 | bez zmian (decyzja w fazie 4) |
| Tagi, wyszukiwarki wyboru | Tags, Combobox | Kibo (cmdk) | — | — | brak (`cmdk` jest) | MIT | wg potrzeb | P1 | rozszerzyć |
| Hierarchie (lokacje, dokumenty) | Tree | ReUI (Headless Tree) | — | brak modelu hierarchii w danych | `@headless-tree/*` | MIT | — | P2 | nie wdrażać bez modelu |
| Portrety, grafiki | Image Crop | Kibo | kadrowanie | — | `react-image-crop` | ISC | portrety kart, materiały | P1 (faza 5) | zrobione (faza 5) |
| Podgląd map i rycin | Image Zoom | Kibo | powiększanie | MapCanvas ma już własny zoom | brak (funkcje zoomu mapy) | — | podgląd materiałów | P1 (faza 5) | zrobione (faza 5); portrety bez powiększenia |
| Kalendarz kampanii (`MonthGrid`, własny) | Calendar | Kibo | — | kalendarze światów nie są gregoriańskie | — | — | — | P2 | zachować |
| Daty spotkań (`react-day-picker`) | Calendar | shadcn | — | — | brak | MIT | — | P2 | zachować |
| — | Gantt / Timeline | Kibo / ReUI | — | brak funkcji, która tego potrzebuje | — | — | — | P2 | nie wdrażać |
| Rzut kośćmi, testy, tracker, timery | — | — | czytelniejsze zmiany stanu | `motion` dopiero jeśli CSS nie wystarczy | ew. `motion` | MIT | faza 7 | P1 | do decyzji w fazie 7 |

## Faza 1: Core Interactions (zrobione 2026-12-04)

### Tokeny ruchu

W `src/index.css` (warstwa neutralna, nie motyw) do zastanych `--dur-fast` (110 ms), `--dur` (180 ms) i `--ease-out` doszły `--dur-medium` (240 ms), `--dur-slow` (320 ms), `--ease-enter` i `--ease-exit`. W `tailwind.config.ts` są dostępne jako `duration-fast|standard|medium|slow` i `ease-standard|enter|exit`; `tailwindcss-animate` używa ich też dla `animation-duration`.

Wspólne klasy w `index.css`: `motion-pop` (menu, popovery, selecty, tooltipy), `motion-dialog`, `motion-fade` (tła), `motion-reveal` (panel zakładki), `motion-collapse` (zwijanie), `check-draw`. Keyframes animują właściwości `scale` i `translate`, nie `transform`, więc nie gryzą się z transformacjami pozycjonującymi (wyśrodkowany dialog, przesunięcia poppera).

### Zmiany w komponentach

| Komponent | Zmiana |
|---|---|
| Tabs | Jeden pasek wskaźnika przesuwa się i zmienia szerokość (240 ms). Do pierwszego pomiaru aktywna zakładka ma własne obramowanie, więc nie ma mignięcia. Panel odsłania się w 180 ms. |
| Dialog, AlertDialog | Wejście: opacity + `scale` 0,97 + 8 px w górę, 240 ms. Wyjście: 110 ms. Tło: zanikanie. Fokus i Escape bez zmian (Radix). |
| Sheet | 500/300 ms → 320/240 ms z tokenów. |
| Popover, Dropdown (i podmenu), Select, Tooltip | Wyrastają z punktu zakotwiczenia (`--radix-*-content-transform-origin`), przesunięcie 4 px od strony, po której się otwierają. Tooltip przełączany szybko między przyciskami (`instant-open`) pokazuje się bez animacji. |
| Accordion | Wysokość + opacity. Przycinanie (`overflow: hidden`) tylko w trakcie ruchu, więc obwódka fokusu w otwartej sekcji nie jest ucinana (wcześniej była). |
| Collapsible | Dotąd bez animacji; teraz jak Accordion. Dotyczy Frakcji, Sklepu i sidebara. |
| Sidebar | Grupy rozwijają się i zwijają płynnie (Collapsible), strzałka obraca się 240 ms. |
| Checkbox | Znacznik (ta sama ścieżka co ikona Lucide) rysuje się w 180 ms. |
| Switch | Gałka przesuwa się razem ze zmianą jasności i nasycenia; dotąd ta zmiana przeskakiwała. |
| Tooltip | Opóźnienie pokazania 700 → 300 ms (`TooltipProvider` w `App.tsx`). |
| Toast | Bez zmian (sonner ma animacje i obsługę reduced motion). Usunięte nieużywane `ui/toast.tsx`, `ui/toaster.tsx`, `ui/use-toast.ts`, `hooks/use-toast.ts` i paczka `@radix-ui/react-toast`. |
| `/ui` | Nowy blok „Ruch”: tokeny, zakładki z długą i wyłączoną etykietą, Accordion i Collapsible z polem przy krawędzi, Popover. |

### Zależności

Dodane: brak. Usunięte: `@radix-ui/react-toast`. Rozmiar bundla nie był mierzony przed zmianą; po zmianie `index.css` 189,9 kB (31,8 kB gzip).

### Weryfikacja

- `tsc` 0 błędów, testy 293/293, `vite build` OK.
- ESLint: 23 błędy, te same co przed zmianą (zastane `no-empty`); zmienione pliki bez błędów.
- Przeglądarka (Chrome, okno 1440×900, 100%, kampania testowa): zdjęcia „przed” i „po” ekranów Start, Ekran MG, Testy, Bohaterowie, NPC, Tracker walki, Notatki, `/ui`. W stanie spoczynku nie widać różnic. Porównanie robione na oko, bez porównania pikseli.
- Przeklikane w `/ui`: przesuwanie wskaźnika (pozycja i szerokość zgodne z zakładką), Accordion, Collapsible, Popover (punkt zakotwiczenia, Escape), Dropdown (fokus w menu), Dialog (fokus na pierwszym polu od razu, Escape, powrót fokusu na przycisk), Tooltip, Checkbox, Switch, grupa sidebara (stan przywrócony).

### Nie sprawdzono

- `prefers-reduced-motion` w przeglądarce (rozszerzenie nie przełącza ustawień systemu). Obsługuje go zastana globalna reguła w `index.css`.
- Widok mobilny (390 px) i dotyk.
- Zakładki w Ustawieniach, Ambiencie, Ściągawkach i panelu mapy relacji (te same komponenty, inne układy list: `grid`, `flex-wrap`).

### Zauważone przy okazji (poza zakresem)

- `/ui`, blok „Materiały”: ornament „Antique Brass — linia ozdobna” rysuje się jako wielki trójkąt na pół ekranu. Było tak już przed zmianami.

## Faza 2: edytor tekstu, etap 1 — Notatki (2026-12-04)

Decyzje właściciela: format Markdown w tych samych polach, silnik TipTap, start tylko w Notatkach, Enter = nowa linia, podglądy jako czysty tekst, wzmianki jako plakietki, stały pasek narzędzi, powierzchnia `.field`, szybka notatka bez zmian.

### Migracja danych

Nie ma osobnego kroku migracji i `DATA_VERSION` jest nietknięty (jego podbicie kasuje dane, ADR 0008). Stara notatka jest poprawnym Markdownem i otwiera się bez konwersji: pojedynczy Enter czytany jest jako złamanie linii (`breaks: true`) i tak też zapisywany (`\n`), więc otwarcie i zapis starej notatki nie zmienia jej treści. Wyjątek: znaki, które Markdown wziąłby za formatowanie, dostają ukośnik (`5*2` → `5\*2`), a linia zaczynająca się od `- ` lub `1. ` staje się listą. Stara wersja aplikacji na innym urządzeniu pokaże taki tekst ze znaczkami, ale go nie zgubi.

### Co powstało

| Plik | Rola |
|---|---|
| `src/components/editor/richTextExtensions.ts` | Zestaw rozszerzeń TipTap: StarterKit (bez kodu, linii poziomej i podkreślenia; nagłówki 2–3), checklista, wzmianka zapisywana jako `@[typ:id:etykieta]`, Enter = nowa linia, drugi Enter = nowy akapit, `- `/`1. `/`[ ] `/`> ` na początku linii zaczyna blok, Markdown. Testy: `richTextExtensions.test.ts` (19). |
| `src/components/editor/RichTextEditor.tsx` | Edytor ładowany leniwie: pasek narzędzi (przyciski `ghost`/`icon-sm`, podpowiedzi ze skrótami, `aria-pressed`), link w Popoverze (adresy filtruje rozszerzenie Link), checklista na komponencie `Checkbox`, lista wzmianek po `@` (indeks wyszukiwarki, strzałki, Enter, Escape zamyka listę, nie dialog), kliknięcie plakietki otwiera szufladę. |
| `src/lib/markdownText.ts` | `markdownToPlainText` dla podglądów (lekser `marked`). Testy: 6. |
| `src/index.css` | `.rich-text` (akapity, nagłówki, listy, checklista, cytat, link, plakietka, placeholder) i stan fokusu `.rich-text-field` — wyłącznie istniejące tokeny. |
| `SessionNotesPage` | Edytor w oknie notatki; podgląd na liście jako czysty tekst z `@etykietą` zamiast surowego tokenu (wcześniej token był widoczny). |
| `mentionIndex`, `chronicleRecap` | Fragmenty wzmianek i podsumowanie kroniki czytają notatki jako czysty tekst. |
| `MentionDropdown` | Materiał `surface-elevated` zamiast domyślnego stylu; „Brak wyników” z polskimi znakami. Zmiana widoczna też w starym `MentionTextarea`. |

### Zależności

Dodane (MIT, 3.35.1): `@tiptap/core`, `@tiptap/react`, `@tiptap/pm`, `@tiptap/starter-kit`, `@tiptap/markdown`, `@tiptap/extension-list`, `@tiptap/extension-mention`, `@tiptap/extension-hard-break`, `@tiptap/suggestion`, `@tiptap/extensions`; `marked` 17 (MIT, był już w drzewie jako zależność TipTapa). Kod Kibo UI nie został skopiowany; wzorem była tylko jego kompozycja edytora na TipTapie.

Rozmiar: osobny plik edytora 474 kB (151,6 kB gzip), ładowany dopiero przy otwarciu okna notatki. Główny pakiet: 718 → 732 kB gzip (`marked` do podglądów).

### Weryfikacja

- `tsc` 0 błędów, testy 318/318, `vite build` OK, ESLint czysty w nowych i zmienionych plikach.
- Przeglądarka (kampania testowa): pisanie linii, pogrubienie skrótem, lista z `- ` po złamaniu linii, wyjście z listy podwójnym Enterem, wzmianka z klawiatury, zapis i ponowne otwarcie bez zmian w treści, podgląd na liście, Escape przy otwartej liście wzmianek, zamknięcie bez zapisu, checklista z zaznaczeniem, link z Popovera, plakietka otwierająca szufladę z „Wzmiankami” w czystym tekście. Notatki testowe usunięte.

### Nie zrobione / do decyzji

- Pozostałe pola długiego tekstu: zob. etap 2 niżej.
- Prawy klik na plakietce (zamiana na zwykły tekst) ze starego `MentionTextarea` nie został przeniesiony; wzmiankę usuwa się Backspace.
- Pasek narzędzi w wąskim oknie notatki (`max-w-md`) zawija cofnij/ponów do drugiego rzędu.
- Nie sprawdzono: dotyk i widok 390 px, czytnik ekranu.

## Faza 2, etap 2 — Wątki, kronika, przygotowanie sesji, kalendarz (2026-12-04)

Ta sama zasada co w Notatkach: Markdown w tym samym polu, stary tekst czytany bez zmian, każde miejsce, które tylko wyświetla tekst, pokazuje go jako czysty tekst (`markdownToPlainText`, wzmianki jako nazwy).

| Pole | Edytor | Kto jeszcze czyta |
|---|---|---|
| Notatki wątku | karta na tablicy (tryb kompaktowy), okno „Nowy wątek”, podgląd z wyszukiwarki (`QuestDrawerView`, wcześniej zwykły textarea) | wyszukiwarka (opis i słowa kluczowe jako czysty tekst), indeks wzmianek |
| Podsumowanie sesji (Kronika) | pełny edytor | „Kopiuj jako tekst” i „Pobierz” — czysty tekst |
| Mocny początek (Przygotowanie) | pełny edytor | ekran MG i pulpit kampanii przez `campaignOverview` — czysty tekst, wzmianki jako nazwy (wcześniej był tam widoczny surowy token); ekran MG zachowuje złamania linii |
| Opis wydarzenia (Kalendarz) | tryb kompaktowy | nikt poza kalendarzem |

**Tryb kompaktowy** (`compact`) na pola wśród wielu innych (karta na tablicy, wydarzenie): niższe pole, pasek tylko podczas edycji (fokus lub otwarty popover linku) i *pod* tekstem, żeby jego pojawienie się nie przesuwało tekstu pod kursorem; jeden rząd: pogrubienie, kursywa, trzy listy, cytat, link. Przekreślenie, nagłówki i cofnij/ponów działają skrótami i znacznikami (`~~`, `## `, ⌘Z).

**Poprawione po drodze:** karta wątku ma `user-select: none`, które edytor dziedziczył (textarea był na to odporny) — `.rich-text` ma teraz `user-select: text`. Przeciąganie karty za nagłówek działa dalej; zaznaczanie myszą w notatce nie przeciąga karty.

**Bez zmian (do decyzji):**
- **Ściągi**: treść jest pokazywana poza edytorem (pierwsza linia jako skrót, reszta po rozwinięciu). Sam edytor dałby formatowanie widoczne tylko podczas edycji; potrzebny jest bezpieczny widok tylko do odczytu (Markdown → elementy React, bez `innerHTML`).
- **Sekrety** w przygotowaniu sesji: krótkie pozycje listy, zostają przy `MentionTextarea`.
- Opisy kart, sceny, materiały dla graczy i pozostałe pola `Textarea` — nieruszone. Materiały trafiają do graczy, więc też wymagają widoku tylko do odczytu.

**Weryfikacja:** `tsc` 0 błędów, testy 319/319 (nowy: mocny początek jako czysty tekst), ESLint 23 błędy jak przed zmianą (żaden w zmienionych plikach), build OK, rozmiar pliku edytora bez zmian. Przeglądarka (kampania testowa): wątek z listą i wzmianką zapisany jako Markdown, pasek kompaktowy, zaznaczanie myszą w karcie, przeciąganie karty, opis w wyszukiwarce, edytor w podglądzie; mocny początek z pogrubieniem i wzmianką → ekran MG pokazuje „Burza nad portem, Losowa karta (NPC)”; istniejące podsumowanie kroniki otwiera się z plakietkami i nie zmienia zapisu; wydarzenie z pogrubieniem. Dane testowe usunięte, „XXXXX” w mocnym początku przywrócone.

## Faza 3: tabela w rejestrach kart (2026-12-04)

Decyzje właściciela: tabela jako drugi widok obok kafelków (kafelki domyślne), bez TanStack Table, kolumny z ról plus pola wybrane przez MG, grupa jako kolumna z filtrem, bez edycji w komórkach, sortowanie i filtr do przeładowania strony, przewijanie w poziomie z przyklejoną nazwą, od razu wszystkie trzy rejestry.

### Co powstało

| Plik | Rola |
|---|---|
| `src/lib/cardTable.ts` | Czysta logika: dostępne kolumny (podtytuł, grupa, zasób główny, inicjatywa, obrony z ról, potem proste pola: tekst, liczba, aktualne/maks., wybór, wielokrotny wybór, pole wyboru, kości), domyślne kolumny (wszystko poza zwykłymi polami), sortowanie (liczby jak liczby, tekst po polsku, puste zawsze na końcu), filtr (każde słowo, bez wielkości liter i polskich znaków, tylko w widocznych kolumnach), cykl nagłówka. Pole, które kolumna roli pokazuje w całości, nie jest proponowane drugi raz. Testy: `cardTable.test.ts` (10). |
| `src/components/card/CardTable.tsx` | Widok: pole „Szukaj w widocznych kolumnach”, filtr grupy, menu „Kolumny” (zaznaczanie kilku bez zamykania, „Przywróć domyślne”), nagłówki-przyciski z `aria-sort`, nazwa jako przycisk (Enter otwiera kartę) przyklejona przy przewijaniu w poziomie, grupa jako lista wyboru w komórce, akcje na końcu wiersza. |
| `src/components/card/CardActions.tsx` | „Walka” i usuwanie z potwierdzeniem oraz lista grup — wydzielone z kafelka, wspólne dla kafelka i wiersza. |
| `CardsPage` | Przełącznik „Kafelki / Tabela” (`SegmentedControl`). Stan w kluczu kampanii `rpg_card_view_<rodzaj>`: `{ mode, toggled }`. |

**Zapis kolumn:** zapamiętywane są tylko kolumny przełączone względem domyślnych (`toggled`). Kolumna, która pojawi się później — pierwsza grupa, nowa rola — pokazuje się sama także u MG, który już zmieniał kolumny.

**Zależności:** brak nowych. Główny pakiet 732,8 → 735,5 kB gzip.

### Weryfikacja

- `tsc` 0 błędów, testy 329/329, ESLint 23 błędy jak przed zmianą, build OK.
- Przeglądarka (kampania testowa, 1440 i 700 px): kafelki bez zmian poza przełącznikiem; tabela NPC i Potworów; sortowanie po zasobie malejąco (`aria-sort="descending"`); menu kolumn bez duplikatów ról; dodanie kolumny zapisane w kampanii; wyszukiwanie „losowa”; Enter na nazwie otwiera kartę, „wstecz” wraca do tabeli; przyklejona nazwa przy przewijaniu; nowa grupa → kolumna „Grupa” i filtr pojawiają się same; przeniesienie karty i filtr grupy. Grupa testowa usunięta, widoki wrócone na kafelki.
- Zrzuty (przed/po): `/private/tmp/claude-501/s/832374807711/scratchpad/faza3/`.

### Nie zrobione / zauważone

- Edycja w komórkach (np. bieżący zasób) — odłożona zgodnie z decyzją.
- Kafelek z listą grup przy ~700 px nie ma miejsca na nazwę (było tak przed fazą 3).
- Licznik w nagłówku: „2 kart” zamiast „2 karty” (było tak przed fazą 3).
- Nie sprawdzono: dotyk, czytnik ekranu, kilkaset kart (bez wirtualizacji; przy dziesiątkach kart nie jest potrzebna).

## Faza 4: przeciąganie w Wątkach i scenach (2026-12-04)

Decyzje właściciela: dnd-kit tylko w Wątkach i scenach przygotowania sesji; kolejność w kolumnie zapisywana w istniejącym `order`; przeciąganie za uchwyt (⋮⋮), nie za całą kartę; menu „Przenieś” na każdym urządzeniu; sceny dalej jako lista tekstów; tracker walki i kolejność kolumn bez zmian.

### Co powstało

| Plik | Rola |
|---|---|
| `src/components/dnd/sortable.tsx` | Wspólne elementy: czujniki (wskaźnik od 4 px, klawiatura), przejścia i animacja upuszczenia z tokenów ruchu (wyłączone przy ograniczonym ruchu), wykrywanie celu dla tablicy list (`listsFirst`: najpierw kolumna pod wskaźnikiem, potem najbliższa karta w niej), polskie instrukcje i komunikaty dla czytnika ekranu, uchwyt `DragHandle`, klasa miejsca upuszczenia (przerywany obrys). |
| `src/lib/boardOrder.ts` | Czysta logika przeniesienia: w tej samej kolumnie zmiana kolejności, do innej przed wskazaną kartą albo na koniec kolumny. Testy: `boardOrder.test.ts` (4). |
| `QuestsPage` | Natywne DnD zastąpione dnd-kit. Uchwyt przy tytule, unoszony podgląd (`surface-elevated`), przerywane miejsce w docelowej kolumnie, obramowanie kolumny pod kartą, pusta kolumna jako cel. Zapis kolumny wątku i `order` jednym zapisem po upuszczeniu. |
| `SessionPrepPage` | Sceny z uchwytem, podglądem i przerywanym miejscem; zapis jako ta sama lista tekstów w nowej kolejności. |

**Klawiatura:** Tab do uchwytu, Spacja/Enter podnosi, strzałki przesuwają (w Wątkach także między kolumnami), Spacja/Enter upuszcza, Escape anuluje i przywraca kolejność.

**Zależności:** `@dnd-kit/core` 6.3, `@dnd-kit/sortable` 10, `@dnd-kit/utilities` 3.2 — wszystkie MIT. Główny pakiet 735,5 → 754,7 kB gzip.

**Pułapka:** dnd-kit animuje upuszczenie przez Web Animations API, które nie przyjmuje `var(...)` w `easing` — wyjątek wywracał stronę Wątków. Wartości tokenów są więc w `sortable.tsx` przepisane wprost (komentarz przy stałych).

### Weryfikacja

- `tsc` 0 błędów, testy 333/333, ESLint 23 błędy jak przed zmianą, build OK.
- Przeglądarka (kampania testowa, 1440 px): klawiatura — zmiana kolejności w kolumnie i przeniesienie strzałką w prawo do „Uśpione”, Escape przywraca kolejność, komunikaty po polsku w regionie na żywo; mysz za uchwyt — do pustej kolumny „Zamknięte” i przed wskazaną kartą w innej kolumnie; menu „Przenieś” na komputerze; sceny w górę i w dół z klawiatury z podglądem. Wątki testowe usunięte, kolejność scen przywrócona, brak nowych błędów w konsoli.
- Zrzuty: `/private/tmp/claude-501/s/832374807711/scratchpad/faza4/`.

### Nie sprawdzono

- Dotyk na prawdziwym urządzeniu (uchwyt ma `touch-action: none`, reszta strony przewija się normalnie).
- Czytnik ekranu na żywo (sprawdzona tylko treść regionu na żywo).
- Ograniczony ruch w przeglądarce (kod wyłącza animacje, nie przełączałem ustawienia systemu).
- Automatyczne przewijanie przy przeciąganiu wzdłuż długiej kolumny.

## Faza 5: media (2026-12-04)

Decyzje właściciela: kadrowanie portretów (kwadrat, `react-image-crop`), opcjonalne kadrowanie obrazu materiału, przybliżanie w podglądzie materiału bez nowej biblioteki, przechodzenie między materiałami w podglądzie zamiast osobnej galerii, jedna strefa wgrywania w pięciu miejscach, bez powiększania portretów (mają 256 px).

### Co powstało

| Plik | Rola |
|---|---|
| `src/components/media/FileDropZone.tsx` | Kliknięcie, upuszczenie lub wklejenie pliku. Sprawdza typ (także pliku upuszczonego lub wklejonego, który omija filtr okna wyboru) i rozmiar, błędy jako komunikat. Podświetlenie obramowaniem `ring` podczas przeciągania. `pasteAnywhere` (okno materiału) przyjmuje obraz wklejony w dowolnym miejscu okna, ale tekst wklejany do pola tekstowego zostaje w polu. |
| `src/components/media/ImageCropDialog.tsx` | Okno kadrowania, ładowane na żądanie (osobny plik 5 kB gzip). Ramka o stałych proporcjach albo swobodna, siatka trójpodziału, polskie etykiety uchwytów, klawiatura: Tab do ramki lub narożnika, strzałki (Shift szybciej). Kolory ramki z tokenu `--ring`. |
| `src/components/media/ZoomableImage.tsx` | Kółko, szczypanie, przeciąganie, dwuklik (cały obraz ↔ rozmiar rzeczywisty), klawisze + − 0, przyciski i procent powiększenia. Obliczenia przybliżenia z `src/lib/maps.ts` (te same co na mapie). Nie powiększa małego obrazu ponad jego rozmiar przy dopasowaniu. |
| `src/lib/files.ts`, `src/lib/images.ts` | `matchesAccept` (czy plik pasuje do `accept`) i `cropRect`/`cropToCanvas` (kadr w procentach → piksele, z limitem boku). Testy: `files.test.ts` (2), `images.test.ts` (2). |
| `MaterialViewer` | Przybliżany obraz; przy kilku materiałach licznik „2 / 3”, przyciski po bokach i strzałki ←/→. Ten sam podgląd u MG i w panelu gracza. |

**Miejsca wgrywania:** portret karty (kwadrat portretu jest strefą, potem kadr 1:1 → JPEG 256×256 w karcie, format danych bez zmian), materiał (miniatura przed zapisem, „Kadruj”, „Nie zmieniaj obrazu”), mapa (przycisk „Wgraj mapę” i pusta lista), obraz na ekranie graczy, plik dźwięku w Ambient.

**Zależności:** `react-image-crop` 11.1 (ISC). Główny pakiet 754,7 → 758,2 kB gzip; kadrowanie w osobnym pliku.

### Weryfikacja

- `tsc` 0 błędów, testy 337/337, ESLint 23 błędy jak przed zmianą, build OK.
- Przeglądarka (kampania testowa, 1440–1492 px): portret — upuszczenie obrazu 800×400, przesunięcie kadru strzałkami, zapis 256×256 (7 KB), wklejenie na zaznaczony kwadrat otwiera kadr, plik `.txt` odrzucony z komunikatem; materiał — obraz wklejony przy kursorze w polu tytułu trafia do strefy, tekst z obrazkiem (jak z Worda) zostaje w polu, kadr swobodny narożnikiem z klawiatury (1600×900 → 1230×530, `mapa.jpg`), zapis do chmury; podgląd — kółko, przeciąganie, + − 0, dwuklik 100% ↔ 200%, szczypanie (zdarzenia dotyku), strzałki między trzema materiałami z wyłączonymi przyciskami na końcach; mapy — upuszczony obraz tworzy mapę, `.txt` odrzucony, podświetlenie przycisku podczas przeciągania; Ambient — upuszczony `.mp3` wypełnia nazwę. Dane testowe usunięte (portret, dwa materiały, mapa).
- Zrzuty: przed `/private/tmp/claude-501/s/832374807711/scratchpad/faza5/przed/`, po `/private/tmp/claude-501/s/832374807711/scratchpad/faza5/po/`.

**Błędy znalezione przy testach i poprawione:** przeciąganie obrazu, które zgubiło zdarzenie puszczenia przycisku, przesuwało obraz przy zwykłym ruchu myszy (teraz ruch bez wciśniętego przycisku kończy przeciąganie); efekt zerujący stan przy zmianie obrazu po przeładowaniu modułu (HMR) gubił rozmiar obrazu i blokował „0” — usunięty, podgląd montuje komponent od nowa dla każdego obrazu (`key`).

### Nie sprawdzono

- Wąski ekran i prawdziwy dotyk (okno przeglądarki nie dało się zmniejszyć; szczypanie sprawdzone zdarzeniami syntetycznymi).
- Panel gracza na żywo (ten sam komponent podglądu, lista z `PlayerApp`).
- Wklejanie z prawdziwego schowka systemu (sprawdzone zdarzeniami `paste` z plikiem).
- Ponowne kadrowanie istniejącego portretu lub obrazu materiału — celowo tylko dla nowo wybranego pliku (oryginał nie jest przechowywany).

## Widok Markdown tylko do odczytu (2026-12-04)

Decyzje właściciela: jeden widok dla ściąg i materiałów; ściągi z edytorem i klikalnymi wzmiankami; materiały z edytorem bez wyboru wzmianek (gracze nie otwierają kart MG); pola „Długi tekst” i notatki kart bez zmian, dopóki karta nie ma trybu tylko do odczytu.

### Co powstało

| Plik | Rola |
|---|---|
| `src/components/editor/MarkdownView.tsx` | Markdown → elementy React przez `marked` (już w projekcie), bez `innerHTML`. Akapity i przejścia linii, pogrubienie, kursywa, przekreślenie, H2/H3, listy (także zadań, pola tylko do odczytu), cytat, kod, linki tylko `http(s)` w nowej karcie z `rel="noopener noreferrer"`. Surowy HTML i obrazki jako tekst. Wzmianki: `mentions="link"` otwiera kartę w panelu bocznym, `"label"` pokazuje samą nazwę. Te same znaczniki i klasy co treść edytora (`.rich-text`), więc bez nowych stylów. Lista zadań zaraz po zwykłej (Markdown łączy je w jedną) jest rozdzielana jak w edytorze. Testy: `MarkdownView.test.tsx` (3). |
| `RichTextEditor` | Nowa właściwość `mentions` (domyślnie włączona); `false` wyłącza okienko wyboru po „@”. |
| `CheatSheetsPage` | Edytor zamiast pola ze wzmiankami (dodawanie i edycja). Pierwsza linia jako czysty tekst z nazwami (wcześniej widać było tokeny `@[typ:id:nazwa]`), rozwinięcie w widoku Markdown, wyszukiwanie po czystym tekście. |
| Kafelek „Kodeks” na ekranie MG, indeks wzmianek | Treść wpisu w widoku Markdown; fragment we „Wzmiankach” karty jako czysty tekst. |
| `MaterialsPage`, `MaterialViewer`, `PlayerApp` | Edytor bez wzmianek (okno poszerzone do `max-w-xl`, żeby pasek narzędzi mieścił się w jednej linii), sprawdzenie limitu 20 000 znaków przed zapisem (limit bazy), treść w podglądzie w widoku Markdown u MG i u gracza, skróty na kafelkach jako czysty tekst. Materiał bez obrazu zajmuje w podglądzie cały ekran w kolumnie o szerokości do czytania (wcześniej tekst był przyklejony do dołu pustego ekranu). |

**Zgodność danych:** stare wpisy i materiały to zwykły tekst; Markdown czyta je tak samo, przejścia linii zostają. Zapis zmienia się dopiero przy edycji.

**Zależności:** brak nowych. Główny pakiet 758,2 → 759,6 kB gzip.

### Weryfikacja

- `tsc` 0 błędów, testy 340/340, ESLint 23 błędy jak przed zmianą, build OK, brak błędów w konsoli.
- Przeglądarka (kampania testowa): nowa ściąga z pogrubieniem, listą i wzmianką wybraną z okienka → zapis `Inicjatywa: **rzut na start** …\n\n- remis…\n- pytaj @[NPC:…:Losowa karta (NPC)]`, podgląd pierwszej linii bez gwiazdek, rozwinięcie z listą i plakietką, kliknięcie otwiera kartę w panelu, a jej „Wzmianki” pokazują fragment bez znaczników; edycja wczytuje pogrubienie, listę i plakietkę. Materiał z nagłówkiem i kursywą: „@” nie otwiera okienka, kafelek pokazuje czysty tekst, podgląd nagłówek i kursywę w kolumnie 18 px. Dane testowe usunięte.
- Zrzuty: `/private/tmp/claude-501/s/832374807711/scratchpad/markdown-widok/`.

### Nie sprawdzono

- Kafelek „Kodeks” na ekranie MG w przeglądarce (ta sama zamiana co w ściągach).
- Panel gracza na żywo (podgląd materiału ten sam, wzmianki jako nazwy).
- Komunikat o zbyt długim tekście materiału (prosty warunek przed zapisem).

## Faza 6: kalendarz i oś czasu (2026-12-05)

Najpierw sprawdzona zgodność z modelem czasu. Kalendarz kampanii ma własne miesiące, tygodnie i erę (`campaignCalendar.ts`), więc gotowy kalendarz z Kibo UI się nie nada. Wątki, wydarzenia i sesje to punkty w czasie, bez zakresów i zależności, a podróże już mają pasek etapów.

Decyzje właściciela: bez wykresu Gantta; siatka miesiąca zostaje własna, dostaje zachowanie z Kibo UI (klawiatura, opisy); oś czasu w Kronice jako drugi układ; listy wydarzeń w Kalendarzu bez zmian; data w świecie przy zdarzeniach kroniki zapisana jako pomysł w `CONTINUE.md`.

### Co powstało

| Plik | Rola |
|---|---|
| `campaignCalendar.ts`: `dayForKey` | Dzień docelowy dla klawisza: strzałki o dzień lub tydzień (także do sąsiedniego miesiąca i roku), Home/End na brzegi tygodnia, PageUp/PageDown o miesiąc (ten sam dzień albo ostatni dzień krótszego miesiąca). Działa dla dowolnego kalendarza; bez dni tygodnia wiersze zaczynają się od 1. dnia miesiąca. Testy w `campaignCalendar.test.ts`. |
| `MonthGrid` | Jeden przystanek Tab na całą siatkę (wcześniej każdy dzień osobno), klawisze z `dayForKey`, Enter lub Spacja wybiera dzień. Każdy dzień ma opis z pełną datą, „dziś” i tytułami wydarzeń; `aria-current="date"` i `aria-pressed` dla wybranego. Nagłówki dni tygodnia ukryte przed czytnikiem (opis dnia zawiera nazwę). Wygląd bez zmian. |
| `chronicleRecap.ts`: `buildTimeline`, `narrativeEngine.ts`: `narrativeTimeline` | Te same wpisy co w podsumowaniu sesji, ułożone według czasu zapisu: zdarzenia, zmiany reputacji, notatki, odwiedzone sceny i decyzje. Każde tyknięcie zegara osobno (w układzie według rodzaju zostaje ostatnie). Ujawnione sekrety nie mają godziny, więc idą na koniec. Test w `chronicleRecap.test.ts`. |
| `ChroniclePage` | Przełącznik „Według rodzaju / Po kolei” (domyślnie według rodzaju, niezapamiętywany). „Po kolei”: pionowa linia, godzina, znacznik rodzaju, sekrety pod „Bez godziny”. Kopiowanie i pobieranie bez zmian. |

**Zależności:** brak nowych. Główny pakiet 759,6 → 760,7 kB gzip.

### Weryfikacja

- `tsc` 0 błędów, testy 344/344, ESLint 23 błędy jak przed zmianą, build OK, brak błędów w konsoli.
- Przeglądarka: w siatce 31 dni i jeden przystanek Tab (dziś); strzałka w prawo i w dół → 9 stycznia, PageDown → 9 lutego z nagłówkiem „Luty 2026”, End → niedziela 11 lutego, Enter wybiera ten dzień i ustawia go w polu daty nowego wydarzenia. Kronika „Po kolei” pokazuje dwa tyknięcia zegara i zmianę reputacji z godzinami; powrót do układu według rodzaju działa. Danych nie zmieniano.
- Zrzuty: `/private/tmp/claude-501/s/832374807711/scratchpad/faza6/`.

### Nie sprawdzono

- Czytnik ekranu na żywo (sprawdzone tylko atrybuty).
- Kronika ze scenami, decyzjami i ujawnionymi sekretami w przeglądarce (pokryte testem).

## Faza 7: interakcje przy stole (2026-12-05)

Przegląd: rzuty (animacja z ograniczonym ruchem, Enter/R), testy (karta wyniku), walka (N / Shift+N), timery (komunikat i dźwięk), sceny i ekran MG działały. Braki: żadnych ogłoszeń dla czytnika ekranu, natychmiastowe i nieodwracalne usuwanie w trakcie gry, aktywny uczestnik walki oznaczony tylko kolorem.

Decyzje właściciela: wspólne ogłoszenia; „Cofnij” w komunikacie zamiast okienek potwierdzenia; oznaczenie i przewijanie aktywnego uczestnika; zasady, silniki, timery i sceny bez zmian, bez nowych skrótów i animacji.

### Co powstało

| Plik | Rola |
|---|---|
| `src/lib/announce.ts` | `announce(text)`: jedno ukryte miejsce `role="status"` / `aria-live="polite"` w `<body>`, czytane bez przenoszenia fokusu; ten sam tekst dwa razy jest czytany dwa razy. Ograniczenie: modalne okno Radix ukrywa elementy obok siebie, więc w otwartym oknie ogłoszeń nie słychać (opisane w kodzie). Test. |
| `src/lib/undo.tsx` | `restoreAt` (wstawia element z powrotem na jego miejsce, jeśli go nie ma) i `undoToast` (komunikat na 6 s z przyciskiem „Cofnij”). Przycisk to nasz `Button`, bo przycisk akcji Sonnera nadpisuje klasy motywu (był biały). Test. |
| Rzuty (`DicePage`) | Ogłoszenie sumy po zakończeniu animacji (2D i 3D), np. „2k6+1: 9 (4, 4)”. |
| Testy (`TestsPage`) | Ogłoszenie: rodzaj testu, wynik słowny i liczba. |
| Walka (`CombatPage`, `CombatantCard`, `CombatAttackPanel`) | Ogłoszenie zmiany tury („Runda 2, tura: Goblin”) tylko po ruchu MG (nie przy wczytaniu ani zmianie walki) oraz rany i leczenia z karty („Goblin: −4, zostało 6/10”). Karta aktywnego uczestnika ma `aria-current="step"` i po zmianie tury przewija się do widoku (płynnie albo od razu przy ograniczonym ruchu; nic, gdy już widać). „Cofnij” po usunięciu uczestnika (wraca do tej walki, na swoje miejsce), zamknięciu walki (odmowa z komunikatem, gdy jest już 6 walk, bo zapis i tak obciąłby nadmiar) i obrażeniach z panelu ataku (oddaje dokładnie to, co odjęto). |
| Ekran MG (`GmScreenPage`) | „Cofnij” po usunięciu kafelka, na to samo miejsce. |

**Zależności:** brak nowych. Główny pakiet 760,7 → 761,7 kB gzip.

### Weryfikacja

- `tsc` 0 błędów, testy 347/347, ESLint 23 błędy jak przed zmianą, build OK, brak błędów w konsoli.
- Przeglądarka (kampania testowa, trzech uczestników testowych): N ogłasza „Runda 1, tura: Test Beta”, po pełnym kole „Runda 2, tura: Test Alfa”; rana 4 i leczenie 2 ogłaszają „−4, zostało 6/10” i „+2, zostało 8/10”; usunięcie uczestnika i „Cofnij” przywraca go na to samo miejsce; obrażenia 3 z panelu ataku i „Cofnij” zostawiają punkty bez zmian; zamknięcie walki i „Cofnij” przywraca ją ze stanami; usunięcie kafelka i „Cofnij” daje układ identyczny jak przed. Przycisk „Cofnij” sprawdzony przed poprawką (biały) i po niej (w motywie).
- Sprzątanie: walka wróciła do stanu sprzed testu (jedna walka, runda 1, stany właściciela bez zmian). Podczas testu skrypt usunął kafelek „Data świata” i komunikat zniknął przed kliknięciem „Cofnij”; kafelek dodany ponownie przez „Dodaj kafelek”, w tym samym miejscu lewej kolumny (nowy identyfikator, kafelek nie ma ustawień).
- Zrzuty: `/private/tmp/claude-501/s/832374807711/scratchpad/faza7/`.

### Nie sprawdzono

- Ogłoszenia rzutów i testów w przeglądarce: rzut dopisałby wpisy do historii właściciela, których nie da się usunąć pojedynczo. Kod to jedno wywołanie w każdym miejscu.
- Prawdziwy czytnik ekranu (sprawdzona treść miejsca ogłoszeń).
- Przewijanie do aktywnego uczestnika na telefonie (wybór widocznej karty sprawdzony na komputerze).

## UI Showcase i testy regresji wizualnej (2026-12-05)

### Co powstało

| Plik | Rola |
|---|---|
| `UiShowcasePage` | Nowe bloki po „Tabeli”: „Edytor i widok Markdown” (edytor i widok tylko do odczytu obok siebie), „Kalendarz” (`MonthGrid` z przykładowymi wydarzeniami), „Kolejność” (lista dnd-kit z klawiaturą), „Media” (`FileDropZone`, `ZoomableImage` z planem w SVG), „Informacja zwrotna” (`undoToast`, `announce`). |
| `App.tsx`: `/dev/ui` | Ten sam katalog bez logowania i bez powłoki aplikacji, tylko w `npm run dev` (jak `/dev/kronika`). Na nim działają testy wizualne. `/ui` zostaje w aplikacji. |
| `tabs.tsx` | `TabsList` zawija zakładki (`max-w-full flex-wrap`). Wcześniej długi pasek zakładek rozpychał stronę na telefonie (604 px przy ekranie 412 px), przez co cała strona przewijała się w bok. |
| `playwright.config.ts`, `e2e/ui-showcase.spec.ts` | Playwright (był już w zależnościach). Dwa profile: komputer 1280×900 i telefon (Pixel 7, skala 1). Ciemny motyw, ograniczony ruch, animacje wyłączone, tolerancja 1% pikseli. Zrzut każdego z 15 bloków `/dev/ui` osobno, test klawiatury siatki kalendarza (tylko komputer) i zrzut całej strony `/dev/kronika?grafika=bez`. Serwer uruchamia się sam na porcie 5179. |

### Jak używać

```sh
npm run test:visual          # porównanie z wzorcami w e2e/__screenshots__
npm run test:visual:update   # nowe wzorce po zamierzonej zmianie wyglądu
```

Wzorce są zrobione na macOS (nazwa pliku kończy się na `-darwin.png`); na innym systemie fonty renderują się inaczej i trzeba zrobić własne. Razem 32 pliki, ok. 10 MB (najwięcej zajmują tekstury: zrzuty kroniki po ok. 1,5 MB). Raport z różnicami ląduje w `playwright-report/`, pliki robocze w `test-results/` (oba w `.gitignore`).

### Weryfikacja

- `tsc` 0 błędów, testy 347/347, ESLint 23 błędy jak przed zmianą, build OK.
- `npm run test:visual` dwa razy z rzędu: 33 zaliczone, 1 pominięty (test klawiatury na telefonie), bez różnic między przebiegami.

### Nie sprawdzono

- Wzorce na Linuksie i w CI (nie ma CI w repo).
- Strony aplikacji za logowaniem: testy obejmują tylko publiczne strony deweloperskie, bo reszta wymaga konta i danych z chmury.

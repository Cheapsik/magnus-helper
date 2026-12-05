# Audyt UX/UI Magnus Helper (2026-12-05)

Czterech recenzentów przejrzało wszystkie strony aplikacji w Chrome (okno ok. 1490×810, ciemny motyw, dane kampanii testowej) i przeczytało ich kod. Pracowali tylko w trybie odczytu, więc stany po zapisie (rzut, generowanie, przeciąganie, edycja w oknach) i widok na telefonie oceniali z kodu. Takie punkty mają dopisek „(z kodu)”. Zakres:

1. Przy stole i Start: Start, Ekran MG, Tracker walki, Scena, Rzut kośćmi, Testy, Timery, Tabele losowe, Ambient, Ekran graczy.
2. Przygotowanie: Przygotowanie sesji, Kreator spotkań, Wątki, Generator łupu, Generator podziemi, Materiały, Baza wiedzy, Bezpieczeństwo.
3. Świat: Bohaterowie, NPC, Potwory, Ekwipunek, Sklep, Frakcje, Mapa relacji, Mapy, Podróże, Kalendarz.
4. Zapiski i powłoka: Plotki, Sekrety, Notatki, Kronika, Ustawienia i System kampanii, menu boczne, górny pasek, paleta ⌘K, panel boczny, 404, Panel gracza.

Każda tabela ma kolumny: problem, dlaczego to źle albo nieintuicyjnie, propozycja, priorytet (wysoki / średni / niski) i kategoria.

## Najpilniejsze

To błędy, które tracą dane albo psują działanie. Warto je poprawić przed zmianami układu.

| # | Gdzie | Problem | Propozycja |
|---|---|---|---|
| 1 | Generator łupu → Rangi | Kosz przy randze usuwa ją razem ze **wszystkimi przedmiotami tej rangi** (`deleteRank` w `LootGeneratorPage.tsx`, sprawdzone w kodzie), bez pytania i bez cofnięcia. | Potwierdzenie z liczbą przedmiotów albo przeniesienie ich do innej rangi. |
| 2 | Frakcje | Kosz tuż obok wyboru koloru usuwa frakcję razem z historią reputacji, bez pytania. | Potwierdzenie. |
| 3 | Ambient | Usunięcie dźwięku od razu kasuje wgrany plik z IndexedDB. | Potwierdzenie albo „Cofnij” z opóźnionym usunięciem pliku. |
| 4 | Notatki | Escape albo kliknięcie obok okna porzuca wpisaną notatkę bez ostrzeżenia. | Pytać „Porzucić zmiany?” albo zachować szkic. |
| 5 | Sekrety | „Pokaż graczom” jest pierwszym przyciskiem karty i od razu wysyła sekret na ekran graczy; kosz usuwa sekret bez pytania. | Pokazanie w menu albo z potwierdzeniem; „Cofnij” przy usuwaniu. |
| 6 | Strona 404 | „Wróć na stronę główną” to `<a href="/">`, czyli link poza `/magnus-helper/`, który na GitHub Pages wyprowadza z aplikacji. | `<Link to="/">`. |
| 7 | Paleta ⌘K | „Szybkie akcje” (Nowy NPC, Nowy Potwór, Nowy Wątek, Generuj łup) otwierają panel „Ten typ widoku nie jest jeszcze obsługiwany.” | Podłączyć albo ukryć. |
| 8 | Panel boczny | Przycisk zamykania wychodzi poza ekran (przesunięcie i skala także dla jedynej warstwy); „Pełny widok” nic nie robi. | Bez przesunięcia dla ostatniej warstwy; podłączyć albo ukryć martwe przyciski. |
| 9 | Kreator spotkań, Sklep | Wybór uczestników i wygenerowany asortyment znikają po przejściu na inną stronę. | Zapisywać szkic. |
| 10 | Panel gracza | Notatki gracza zapisywane jako klucz globalny mogą nie być na liście `GLOBAL_KEYS`, więc mogą nie trafiać do chmury (z kodu, do sprawdzenia). | Sprawdzić i dopisać klucz albo oznaczyć notatki jako lokalne. |

## Wzorce w całej aplikacji

Te problemy powtarzają się na wielu stronach. Jedna wspólna poprawka załatwia kilkanaście punktów z tabel niżej.

| # | Wzorzec | Gdzie najbardziej | Propozycja | Priorytet |
|---|---|---|---|---|
| 1 | **Usuwanie bez jednej zasady.** Raz okno potwierdzenia, raz ✓/X w miejscu, raz od razu. „Cofnij” jest tylko przy stole (faza 7). | Frakcje, Sekrety, Ekwipunek, Sklep, Timery, Ambient, Plotki, System kampanii (ataki, obrony, stany, waluta), Bezpieczeństwo, Przygotowanie (sceny, sekrety) | Drobiazgi: `undoToast` z „Cofnij”. Rzeczy z historią lub plikami: `confirmDialog`. Dotyczy też zmian, które nie są usuwaniem: „+1 dzień”, reset rund, „Ułóż” w Mapie relacji, „Wyczyść” historii. | wysoki |
| 2 | **Wysoki nagłówek strony** (ok. 120–180 px) zabiera miejsce narzędziom i płótnom. Mapa relacji i Mapy przewijają się, bo wysokość jest liczona stałym `calc`. Wynik testu i przyciski generowania lądują pod zgięciem. | Mapa relacji, Mapy, Testy, Podziemia, Sklep, Kalendarz, cała grupa „Przy stole” | Kompaktowy nagłówek (`COMPACT_PAGES`) dla płócien i narzędzi stołowych; wysokość płócien flexem. | wysoki |
| 3 | **Wybór wygląda jak akcja.** Wybrana opcja ma to samo czerwone wypełnienie co główny przycisk. Każda strona ma też własny przełącznik. | Testy, Kości, Timery, Generator łupu (zakładki jak przyciski) | Jeden komponent wyboru (`SegmentedControl` albo wariant „chosen” z obwódką); czerwień tylko dla akcji. | wysoki |
| 4 | **Trzy style zakładek** i zagnieżdżone zakładki nie do odróżnienia. Zakładka zwykle nie trafia do adresu. | Przygotowanie, Generator łupu, Baza wiedzy, Ustawienia | Jeden komponent `Tabs` dla pierwszego poziomu, przełącznik segmentowy dla drugiego; zakładka i otwarty obiekt w adresie (`?tab=`, `?id=`). | średni |
| 5 | **Kontrolki bez nazw.** Przyciski z samą ikoną (czasem tylko `title`), pola opisane wyłącznie placeholderem, `<label>` jako nagłówek sekcji, elementy widoczne tylko po najechaniu, `div` udające przyciski. | Timery, Ambient, Ekwipunek, Plotki, Sekrety, kafelki kart, Mapa relacji, edytor scen | `aria-label` z nazwą obiektu i `Tooltip`; stałe etykiety; prawdziwe przyciski; `focus-within` zamiast samego hover. | średni |
| 6 | **Teksty.** Brak polskich znaków i angielskie wtręty w starszych komponentach powłoki („Pokaz wiecej”, „Suggestions”, „quickAction”, „snapshot”, „NEW”, „read-only”). Liczebniki bez odmiany („2 kart”, „1 rund”, „5 stany”, „{n} wyniki”). Data „Poniedziałek, 1 Styczeń 2026”. | Paleta, panel boczny, Sklep, Mapa relacji, rejestry kart, Ekran MG, Kalendarz i górny pasek | Jeden przegląd tekstów; wspólna funkcja odmiany w `lib` (jest kilka kopii); forma dopełniacza miesiąca w definicji kalendarza. | średni |
| 7 | **Założenia konkretnego systemu** w aplikacji niezależnej od systemu (ADR 0003). | Tracker (inicjatywa zawsze k20), Kości (k10 wyciszone, stałe szybkie rzuty), przykłady w Sekretach, Łupie i Walce, „PD” | Kość inicjatywy i szybkie rzuty z Systemu kampanii; neutralne przykłady. | średni |
| 8 | **Wyniki nie przechodzą dalej.** Mapa podziemi bez zapisu, monety z łupu przepadają, sklep nie dodaje do ekwipunku, sceny z „Ta sesja” nie trafiają do Sceny. | Podziemia, Łup, Sklep, Przygotowanie, Start | „Zapisz w Mapach”, „Do ekwipunku drużyny”, jedno pojęcie sceny. | średni |
| 9 | **Jedno pojęcie, kilka nazw**, albo jedna nazwa na dwie rzeczy: sceny (plan sesji, „Ta sesja”, Fabuła, Scena), Baza wiedzy / Kodeks / zasady / ściągi, System kampanii / Ustawienia / System mechaniczny, „Efekty” (dźwięki i stany walki). | Start, Przygotowanie, Baza wiedzy, Ustawienia, Ekran MG, Ambient | Ustalić nazwy w `CONTEXT.md` i wyrównać interfejs. | średni |
| 10 | **Emoji i kolory spoza motywu** (ADR 0011). | Wątki, Ambient, Sklep, paleta ⌘K, Mapa relacji (`text-purple-300`) | Ikony lucide, kolory z tokenów. | niski |
| 11 | **Natywne kontrolki** obok stylowanych (`<select>`, checkbox, radio, `<details>`, `type="number"`). | Przygotowanie, Podziemia, Materiały, Tabele, Podróże | Komponenty z `src/components/ui` i `NumberInput`. | niski |
| 12 | **Pomoc tylko miejscami.** „?” jest na 4 stronach; najtrudniejsze pojęcia (frakcje, role pól) jej nie mają. | Frakcje, System kampanii, Mapa relacji | Krótki opis albo „?” na każdej złożonej stronie. | niski |

## Nawigacja w liczbach

- Menu boczne ma ok. 1125 px przy ok. 867 px widocznych na laptopie. Grupa „Świat” ma 12 pozycji (z Plotkami i Sekretami), a „Zapiski” tylko 2.
- Ekran graczy steruje się z trzeciej zakładki panelu trackera walki. Nie ma go w menu ani w domyślnym układzie Ekranu MG.
- Baza wiedzy nie ma pozycji w menu. Bezpieczeństwo jest na samym dole, bez szybkiej „Przerwy”.
- Dolny pasek na telefonie ma stałe skróty (Start, Kości, Testy, Tracker), niezależne od przypiętych stron.

## Proponowana kolejność

1. Punkty z „Najpilniejszych” (dane i martwe funkcje): mało kodu, duży zysk.
2. Wzorzec 1 (usuwanie i cofanie): `undoToast` i `confirmDialog` już są, trzeba je tylko podpiąć.
3. Wzorce 2 i 3 (kompaktowy nagłówek, wybór i akcja): zmiany w kilku wspólnych miejscach.
4. Wzorce 6 i 9 (teksty i nazwy): jeden przegląd, najlepiej razem z `CONTEXT.md`.
5. Reszta tabel według priorytetu, strona po stronie.

---

## Przy stole i Start

### Start (`/`)

| # | Problem | Dlaczego to źle / nieintuicyjne | Propozycja poprawki | Priorytet | Kategoria |
|---|---|---|---|---|---|
| 1 | „Kluczowe sceny” w „Planie sesji” to inny zbiór niż „Sceny” na Ekranie MG i na `/scena`; „+ Dodaj scenę” na Starcie dopisuje do planu, nie do Sceny. | Jedno słowo „scena” oznacza dwa byty; MG dodaje scenę na Starcie i nie widzi jej w Scenie. | Albo „Kluczowe sceny” to obiekty Sceny, albo nazwać je „Punkty planu” z informacją, gdzie są właściwe Sceny. | wysoki | spójność |
| 2 | Pasek „Przegląd / Przygotowanie / Zapiski / Wątki / Powiązania / Kronika” pod tytułem wygląda jak zakładki, a to linki do innych stron (z kodu). | Oczekuje się przełączenia treści w miejscu, a trafia się na inną stronę; pasek powtarza menu boczne. | Usunąć albo zostawić 2–3 skróty ze strzałką; ewentualnie wspólny nagłówek kampanii na wszystkich tych stronach. | średni | intuicyjność |
| 3 | Data: „Poniedziałek, 1 Styczeń 2026” (też w górnym pasku). | Po liczbie miesiąc stoi w dopełniaczu: „1 stycznia”; widać to na każdej stronie. | Forma dopełniacza miesiąca w definicji kalendarza; „pon., 1 stycznia 2026”. | średni | tekst |
| 4 | Karta „Kolejna sesja” ma `mb-24` na dekoracyjną pieczęć; „Status kampanii” spada pod zgięcie, „Szybkie narzędzia” zaczynają się ok. 630 px. | Ok. 100 px pustego miejsca na ozdobę; narzędzia stołowe niżej niż treści do przeglądania. | Mniejszy margines (np. `mb-10`); „Szybkie narzędzia” na górę prawej kolumny. | średni | układ |
| 5 | Pole wyboru w „Sekretach do odkrycia” jednym kliknięciem oznacza sekret jako ujawniony; cały wiersz jest etykietą (z kodu). | Kliknięcie, żeby przeczytać sekret, zapisuje stan w chmurze. | Komunikat z „Cofnij” albo przełączanie tylko kwadracikiem. | średni | element UI |
| 6 | Baner walki pisze „{n} przeciwników na polu”; ma też „Następna tura” (z kodu). | `CONTEXT.md` każe unikać słowa „Przeciwnik”; zmiana tury ze Startu bez kontekstu. | „{n} potworów w walce”; zamiast przycisku link „Przejdź do walki”. | niski | tekst |
| 7 | Placeholder „Tytuł sceny: krótki opis” przy „Dodaj scenę” (z kodu). | Składnia z dwukropkiem znika po pierwszym znaku. | Dwa pola: „Tytuł” i „Opis (opcjonalnie)”. | niski | intuicyjność |

### Ekran MG (`/gm-screen`)

| # | Problem | Dlaczego to źle / nieintuicyjne | Propozycja poprawki | Priorytet | Kategoria |
|---|---|---|---|---|---|
| 1 | Kafelek „Data świata”: duży „+1 dzień”, bez „−1”, cofnięcia i potwierdzenia (z kodu). | Przypadkowe kliknięcie przy stole przesuwa datę kampanii. | „Dzień +1 · Cofnij” albo para „−1 / +1”; mniejszy przycisk. | wysoki | element UI |
| 2 | „Inicjatywa” bez walki: „Runda 1”, „Brak uczestników…” i duży wyłączony „Następna tura”. | Martwy przycisk sugeruje, że coś trwa. | Bez walki jedna linia „Brak walki” i link „Rozpocznij w trackerze”. | średni | układ |
| 3 | Linki wewnętrzne („Otwórz tracker”, „Otwórz timery”, „Wszystkie wątki”) mają ikonę `ExternalLink`. | Ikona zapowiada nowe okno, a link zostaje w karcie. | `ArrowRight`; `ExternalLink` tylko dla „Otwórz ekran graczy”. | średni | spójność |
| 4 | Ikona księżyca na pergaminie „Narracja” bez podpisu (tylko `title`). | Nie wiadomo, że przełącza tło; kojarzy się z porą dnia w świecie. | Przenieść do trybu „Edytuj układ” albo podpis „Tło”. | niski | intuicyjność |
| 5 | „Drużyna”: „adfasdfdasfdasf 0”, pod spodem „Ochrona 0” i osobno „Pasek: Zdrowie”. | Liczba bez nazwy zasobu i maksimum; legenda „Pasek:” nic nie wyjaśnia. | „Zdrowie 0”; przy maksimum 0 „—/—” z podpowiedzią; usunąć „Pasek:”. | średni | tekst |
| 6 | „Efekty” pokazują stany walki z licznikiem „{n} rund” (z kodu). | „1 rund”, „2 rund”; „Efekty” zderzają się z kategorią dźwięków w Ambiencie; w `CONTEXT.md` to „Stan”. | Odmiana liczebnika; kafelek „Stany w walce”. | średni | tekst |
| 7 | Lewa kolumna kończy się na „Dacie świata” (ok. 140 px pustki niżej); w „Szybkich narzędziach” 5 pozycji w siatce 3×2. | Ważne kafelki z prawej („Inicjatywa”, „Timery”) są pod zgięciem, a z lewej marnuje się miejsce. | „Inicjatywa” lub „Timery” do lewej kolumny w domyślnym układzie; narzędzia w 5 kolumnach albo szósta pozycja. | średni | układ |
| 8 | Szybki rzut w kafelku „Kości” nie trafia do historii, a na `/dice` tak (z kodu). | Ta sama czynność działa różnie. | Zapisywać także z kafelka albo podpisać „rzut bez zapisu”. | niski | spójność |

### Tracker walki (`/combat`)

| # | Problem | Dlaczego to źle / nieintuicyjne | Propozycja poprawki | Priorytet | Kategoria |
|---|---|---|---|---|---|
| 1 | Żeby zmienić zasób uczestnika (±1, „Rana/Leczenie”), trzeba najpierw rozwinąć kartę (z kodu). | Najczęstsza czynność w walce wymaga dodatkowego kliknięcia. | „−”, „+” i małe pole liczby w zwiniętym wierszu; rozwijanie dla stanów, notatek i menu. | wysoki | intuicyjność |
| 2 | „Rzuć inicjatywę wszystkim” liczy zawsze `rollDie(20) + wartość` (z kodu). | Aplikacja ma być niezależna od systemu; przy innej kości wynik jest błędny. | Kość inicjatywy z Systemu kampanii; bez niej ukryć przycisk. | wysoki | spójność |
| 3 | Pasek tury: oko i „Reset rund i tur” bez podpisów (tylko `title`); reset działa od razu, bez cofnięcia. | Dwie podobne ikony; reset kasuje postęp walki. | Reset w menu „⋮” albo z „Cofnij”; oko jako przełącznik „Polegli: pokaż/ukryj”. | wysoki | element UI |
| 4 | „Stany całej walki” dużym krojem nagłówkowym, większym niż nazwy uczestników; pole „np. Gęsta mgła” bez nazwy dostępnej; duplikat kończy się ciszą (z kodu). | Odwrócona hierarchia; czytnik nie poda nazwy pola. | Krój bazowy; `aria-label="Nowy stan całej walki"`; komunikat „Ten stan już jest”. | średni | układ |
| 5 | Zmiana nazwy walki tylko dwuklikiem (podpowiedź w `title`); skróty N i Shift+N też tylko w podpowiedziach. | Ukryte funkcje. | „Zmień nazwę” w menu „⋮”; dyskretna podpowiedź „N: następna tura” przy pasku tury. | średni | intuicyjność |
| 6 | Zwinięta karta: inicjatywa bez podpisu, licznik „{n} stan/stany” zamiast nazw, imiona potworów w kolorze `destructive` (z kodu). | Liczby bez etykiet; „5 stany”; czerwień ma trzy znaczenia. | „Ini 14”; pierwsze 2 stany jako znaczniki; wrogowie wyróżnieni ikoną lub obramowaniem; odmiana. | średni | element UI |
| 7 | Sterowanie ekranem graczy („Otwórz ekran graczy”, „Przerwa”, materiały) jest w zakładce „Ekran” bocznego panelu trackera. | Funkcja potrzebna poza walką schowana w narzędziu walki. | Pozycja „Ekran graczy” w grupie „Przy stole” albo kafelek na Ekranie MG. | średni | intuicyjność |
| 8 | Przyciski −/+ zasobu bez `aria-label` (z kodu). | Czytnik mówi tylko „przycisk”. | `aria-label="Odejmij 1: {zasób}"` i analogicznie. | niski | dostępność |

### Scena (`/scena`)

| # | Problem | Dlaczego to źle / nieintuicyjne | Propozycja poprawki | Priorytet | Kategoria |
|---|---|---|---|---|---|
| 1 | Przy aktywnej scenie cała strona zamienia się w jej widok, a lista znika (z kodu). | Żeby przejść dalej, trzeba „Dezaktywować”; na Ekranie MG jest „Następna”. | Aktywna scena na górze, lista pod spodem z „Aktywuj”; przycisk „Następna scena”. | wysoki | intuicyjność |
| 2 | Menu „⋮” to własny `div` (bez nazwy, Escape, zamykania kliknięciem obok); okienko „Szybkich akcji” bez roli dialogu i pułapki fokusu (z kodu). | Inaczej niż reszta aplikacji, niedostępne z klawiatury. | `DropdownMenu` i `Dialog` z shadcn. | średni | dostępność |
| 3 | Karta sceny nie reaguje na kliknięcie; edycja tylko przez „⋮ → Edytuj”. | Klik w nazwę nic nie robi, edycja dwa kliknięcia w głąb. | Klik w kartę otwiera edycję; „Aktywuj” zostaje. | średni | intuicyjność |
| 4 | Metadane karty: „♫ —  0 NPC  0 wątk.”. | Skróty niejasne, zera to szum. | Pełne, odmienione słowa; puste pozycje ukryć. | niski | tekst |
| 5 | Znacznik „Aktywna” w tym samym rogu co „Dezaktywuj” i „⋮” (z kodu). | Nachodzi na przyciski. | Znacznik w linii obok nazwy. | niski | układ |
| 6 | „+ Nowa scena” to mały przycisk w treści, a nie w nagłówku. | Główna akcja w innym miejscu niż na sąsiednich stronach. | Akcja nagłówka w zwykłym rozmiarze. | niski | spójność |

### Rzut kośćmi (`/dice`)

| # | Problem | Dlaczego to źle / nieintuicyjne | Propozycja poprawki | Priorytet | Kategoria |
|---|---|---|---|---|---|
| 1 | Brak tytułu strony; pusta tacka 3D zajmuje ok. 40% wysokości przed pierwszym rzutem. | Jedyna strona grupy bez tytułu; duża pusta plansza bez podpowiedzi. | Kompaktowy nagłówek; mniejsza tacka albo ostatni wynik i „Naciśnij R lub Enter, aby rzucić”. | średni | układ |
| 2 | „k10” jest przygaszone (spoza listy głównych kości) i wygląda na wyłączone; wybrane „k20” różni się tylko cienką obwódką. | Aplikacja niezależna od systemu nie powinna wyróżniać k20; wybór słabo widoczny. | Wszystkie kości jednakowe; wybrana z wypełnieniem i `aria-pressed`. | średni | spójność |
| 3 | „Szybkie presety” to stała, nieedytowalna lista; „presety” to anglicyzm. | Nie da się dopasować do systemu. | Zestawy z Systemu kampanii albo „Dodaj bieżący rzut do skrótów”; nazwa „Szybkie rzuty”. | średni | intuicyjność |
| 4 | „Wyczyść” w historii kasuje wszystko od razu (z kodu). | Jedno kliknięcie traci zapis sesji. | Komunikat z „Cofnij”. | średni | element UI |
| 5 | Wiersz historii: „1k20” po lewej, wynik daleko po prawej, bez godziny i rozbicia. | Oko skacze przez 1000 px; nie da się odtworzyć rzutu. | Wynik przy etykiecie, godzina, rozbicie i modyfikator. | niski | układ |
| 6 | Pola „Ilość” i „Modyfikator” mają nazwę dostępną równą wartości („1”, „0”). | Czytnik mówi „pole tekstowe 1”. | Powiązana etykieta albo `NumberInput` jak w Testach. | niski | dostępność |
| 7 | Na telefonie panel sterowania przewija się pod tacką z własnym przewijaniem (z kodu). | „Rzuć” może wypaść z widoku. | Przyklejony „Rzuć” nad dolnym paskiem. | średni | mobile |

### Testy (`/tests`)

| # | Problem | Dlaczego to źle / nieintuicyjne | Propozycja poprawki | Priorytet | Kategoria |
|---|---|---|---|---|---|
| 1 | Wynik testu pojawia się pod „Rzuć” (ok. 690 px przy oknie 812 px), czyli pod zgięciem. | Po kliknięciu nic nie widać. | Wynik w kafelku formuły po prawej albo przewinięcie do wyniku. | wysoki | układ |
| 2 | Wybrane opcje („Test cechy”, „Bohater”, „Przeciętny (12)”, „Normalny”) mają to samo czerwone wypełnienie co „Rzuć”. | Pięć czerwonych przycisków: nie widać, co jest wyborem, a co akcją. | Wybór jak w przełączniku segmentowym (ciemne tło, mosiężna obwódka); czerwień tylko dla „Rzuć”. | wysoki | spójność |
| 3 | Przy jednym rodzaju testu sekcja pokazuje jeden duży, wybrany przycisk. | Pozorny wybór zajmuje wiersz. | Sam tekst z linkiem „Edytuj rodzaje testów”; przyciski od dwóch rodzajów. | niski | element UI |
| 4 | „Z karty / Wpisz ręcznie” stoi ok. 1000 px od pól; etykiety to `<label>` bez pola (z kodu). | Słaby związek przełącznika z polami. | Przełącznik zaraz przy „Wartość”; nagłówki jako `fieldset/legend`. | średni | dostępność |
| 5 | Atrybuty jako „Siła (0)”: zero nie odróżnia się od braku danych. | Puste pole karty wygląda jak 0. | „Siła (brak)” z ostrzeżeniem. | niski | tekst |
| 6 | „Przewaga (2×, lepszy)”, „Utrudnienie (2×, gorszy)”. | Skrót niejasny. | „Przewaga” z podpowiedzią „rzuć 2 razy, weź lepszy”. | niski | tekst |
| 7 | „Wyczyść” w „Ostatnich testach” bez cofnięcia (z kodu). | Jak w Kościach. | Komunikat z „Cofnij”. | niski | element UI |

### Timery (`/timers`)

| # | Problem | Dlaczego to źle / nieintuicyjne | Propozycja poprawki | Priorytet | Kategoria |
|---|---|---|---|---|---|
| 1 | Reset i kosz na karcie timera to same ikony bez nazw; usuwanie bez cofnięcia (z kodu). | Łatwo pomylić; działający timer znika. | `aria-label` i `title` („Zeruj”, „Usuń timer”); „Cofnij” po usunięciu. | wysoki | dostępność |
| 2 | Gotowe „Pochodnia · 1 h” i „Odpoczynek · 10 min” odliczają czas rzeczywisty. | Pochodnia pali się w czasie gry, nie przy stole. | Podpis „czas rzeczywisty”; gotowe timery tylko na czas przy stole („Narada graczy”, „Przerwa”). | średni | intuicyjność |
| 3 | Nazwa timera to przycisk z placeholderem kursywą; edycja po kliknięciu w tekst. | Nie wygląda na klikalne. | Ołówek przy nazwie albo pole tekstowe; nowy timer „Timer 1”. | niski | intuicyjność |
| 4 | Pola GG:MM:SS tylko z placeholderami, zapis przy każdym klawiszu (z kodu). | Po wpisaniu nie wiadomo, które pole to godziny. | Stałe podpisy „godz.”, „min”, „sek” i `aria-label`. | średni | dostępność |
| 5 | „Stoper / Minutnik” to własne przyciski, nie przełącznik segmentowy; brak `aria-pressed`. | Inna kontrolka na każdej stronie. | `SegmentedControl`. | niski | spójność |
| 6 | „Zatrzymaj wszystko” to przyklejony czerwony pasek na całą szerokość, także na komputerze. | Dominuje nad treścią. | Na komputerze zwykły przycisk u góry; przyklejony tylko na telefonie; wariant konturowy. | niski | układ |

### Tabele losowe (`/tables`)

| # | Problem | Dlaczego to źle / nieintuicyjne | Propozycja poprawki | Priorytet | Kategoria |
|---|---|---|---|---|---|
| 1 | Pusta tabela otwiera się w edycji z wyszarzonym „Losuj” i jednocześnie „Edytuj”; „Nazwa”, „Folder”, „1k1” tylko jako placeholdery. | Nie wiadomo, czy to edycja; „1k1” niezrozumiałe. | Stałe etykiety; kość liczona z liczby wpisów („auto (1k6)”); ukryć „Edytuj” w wymuszonej edycji. | średni | element UI |
| 2 | Placeholder wpisów to wielolinijkowy przykład czcionką stałej szerokości. | Wygląda jak prawdziwa treść. | Przykład w zwijanej pomocy pod polem; placeholder „Jeden wpis na linię”. | średni | intuicyjność |
| 3 | W historii „0 (tabela niedostępna w obecnym kontekście)”. | Techniczne; zero wygląda jak wynik. | „Nie losowano: warunek niespełniony (Pora dnia: noc)”, bez 0. | średni | tekst |
| 4 | Nazwa dostępna „Losuj z Tabela 1”. | Błąd odmiany. | „Losuj z tabeli „Tabela 1””. | niski | tekst |
| 5 | „Importuj JSON” jako drugi duży przycisk; „Usuń tabelę” czerwony w środku formularza. | Funkcja zaawansowana na równi z główną; czynność niszcząca zbyt blisko pól. | Import w menu „⋯”; „Usuń tabelę” na dole jako przycisk tekstowy. | niski | układ |
| 6 | „Wpisy (0)” to natywny `<details>` domyślnie zwinięty (z kodu). | Niespójna kontrolka; sedno tabeli schowane. | Poza edycją lista rozwinięta, nagłówek w stylu panelu. | niski | spójność |

### Ambient (`/ambient`)

| # | Problem | Dlaczego to źle / nieintuicyjne | Propozycja poprawki | Priorytet | Kategoria |
|---|---|---|---|---|---|
| 1 | Usunięcie dźwięku z menu kafelka działa od razu i kasuje plik z IndexedDB (z kodu). | Wgrany plik przepada bezpowrotnie. | Potwierdzenie albo „Cofnij” z opóźnionym usunięciem pliku. | wysoki | element UI |
| 2 | „Zatrzymaj wszystko” z ikoną `Square` wygląda w stanie wyłączonym jak pusty checkbox. | Przycisk udaje pole wyboru. | `CircleStop` lub `VolumeX`; ukryć, gdy nic nie gra. | średni | element UI |
| 3 | Ikony kategorii to emoji (🌍 🎵 ✨ 📌 📂 🔊); przyciski wyboru emoji mają nazwę równą znakowi. | Gryzie się z motywem i ikonami lucide; czytnik czyta „kula ziemska”. | Ikony lucide lub z motywu; `aria-label="Zmień ikonę kategorii {nazwa}"`. | średni | spójność |
| 4 | Zwijanie kategorii bez `aria-label` i `aria-expanded`; kosz kategorii widoczny tylko po najechaniu (z kodu). | Niedostępne z klawiatury i dotyku. | Etykieta i stan rozwinięcia; kosz w menu albo widoczny przy fokusie. | średni | dostępność |
| 5 | Suwaki głośności bez nazwy dostępnej. | Czytnik mówi tylko „suwak”. | `aria-label="Głośność główna"`, `"Głośność: {nazwa}"`. | średni | dostępność |
| 6 | Kategoria „Efekty” (dźwięki) koliduje z kafelkiem „Efekty” (stany walki); „Ambient” to anglicyzm. | Jedno słowo w dwóch znaczeniach. | „Odgłosy” / „Efekty dźwiękowe”; strona „Dźwięki” albo „Tło dźwiękowe”. | niski | tekst |
| 7 | „Dodaj kategorię” od razu tworzy „Nową kategorię”; zmiana nazwy ukryta w kliknięciu tekstu; pusty stan to drobny tekst. | Powstają śmieciowe kategorie; pusty stan mało widoczny. | Okno z nazwą; pusty stan jako karta „Dodaj pierwszy dźwięk”. | niski | intuicyjność |

### Ekran graczy (`/player-screen`)

| # | Problem | Dlaczego to źle / nieintuicyjne | Propozycja poprawki | Priorytet | Kategoria |
|---|---|---|---|---|---|
| 1 | Przy materiale i mapie tekst zajmuje lewą połowę, a prawą mapa w całości pod mgłą (czarny prostokąt). | Gracze widzą pustą połowę ekranu; MG nie wie, że mapa „jest wyświetlana”. | Mapę w całości pod mgłą pomijać albo podpisać „Mapa: nieodkryta”; pojedynczy materiał wyśrodkować. | wysoki | układ |
| 2 | Tytuł materiału to ucięty początek treści, a pod nim cała treść. | Powtórzenie. | Gdy tytuł jest początkiem treści, pokazać tylko treść; przy „Pokaż graczom” z sekretu tytuł „Odkrycie”. | średni | tekst |
| 3 | Jedyna kontrolka (pełny ekran) jest niewidoczna, pojawia się po najechaniu w rogu. | Na telewizorze nikt jej nie znajdzie. | Podpowiedź „F: pełny ekran” przez 3 s po otwarciu i obsługa klawisza F. | średni | intuicyjność |
| 4 | Sterowanie ekranem jest w zakładce „Ekran” trackera; w domyślnym Ekranie MG nie ma kafelka „Ekran graczy” (z kodu). | Trudno znaleźć; nie widać, co gracze oglądają. | Kafelek „Ekran graczy” z podglądem i „Przerwą” oraz pozycja w nawigacji. | średni | spójność |
| 5 | Pusty ekran pokazuje logo aplikacji (z kodu). | Logo narzędzia na telewizorze psuje klimat. | Grafika kampanii albo jej nazwa do wyboru. | niski | element UI |

**Wzorce wspólne (Przy stole):** czynności nieodwracalne bez „Cofnij” („+1 dzień”, reset rund, „Wyczyść” historii, usuwanie timera i dźwięku, odhaczanie sekretu); wybór wygląda jak akcja (ten sam czerwony co główny przycisk) i każda strona ma własny przełącznik; przyciski tylko z ikoną albo `title`, `<label>` jako nagłówki; brak wspólnej odmiany liczebników („1 rund”, „5 stany”, „wątk.”, „Losuj z Tabela 1”, „1 Styczeń”); założenia konkretnego systemu (inicjatywa k20, wyciszone k10, stałe szybkie rzuty, „Pochodnia 1 h”); duży nagłówek zabiera miejsce narzędziom stołowym (kompaktowy jest tylko Ekran MG, Kości nie mają tytułu); dolny pasek na telefonie ma „Testy”, a nie ma Ekranu MG.

**Nie sprawdzono:** prawdziwy wąski ekran (mobile z klas CSS); stany po akcjach zapisujących (rzut, test, losowanie, timer, dźwięk, aktywna scena, walka z uczestnikami, edycja układu Ekranu MG); okna dodawania i edycji; mgła na mapie; tryb „Przerwa”; pełny kontrast WCAG; prawdziwy czytnik ekranu.

---

## Przygotowanie i Bezpieczeństwo

Najpilniejsze: w Generatorze łupu usunięcie rangi (kosz) jednym kliknięciem kasuje też wszystkie przedmioty tej rangi, bez pytania i bez cofania.

### Przygotowanie sesji (`/prep`)

| # | Problem | Dlaczego to źle / nieintuicyjne | Propozycja poprawki | Priorytet | Kategoria |
|---|---|---|---|---|---|
| 1 | „Sceny” są w dwóch niepowiązanych miejscach: proste pola tekstowe w „Ta sesja” i pełny graf z wyjściami w „Fabuła → Akty i sceny”. | Nie wiadomo, gdzie planować sceny. Scena wpisana w „Ta sesja” nie pojawia się w „Przebiegu sesji” ani w „Aktywnej scenie”. | Sekcję w „Ta sesja” nazwać „Szkic scen (lista)” i dodać akcję „Przenieś do Aktów i scen” albo pozwolić wybrać sceny z grafu fabuły. | wysoki | intuicyjność |
| 2 | Edytor sceny: pola „Warunek wejścia”, etykieta wyjścia i „Tag decyzji” są opisane tylko placeholderem. Po wypełnieniu zostają same wartości, np. „Pierścień \| Nowa scena \| Śmierć”. | Po wpisaniu nie wiadomo, co oznacza które pole. | Stałe etykiety albo nagłówki kolumn nad listą wyjść („Jeśli drużyna…”, „→ Scena”, „Tag decyzji”); warunek opisany jako „Wymaga decyzji:”. | wysoki | element UI |
| 3 | Lista wyboru sceny docelowej pokazuje kilka pozycji „Nowa scena”: domyślne nazwy bez numeru. | Wybór celu i reguły „zamień X na Y” w „Konsekwencjach” to zgadywanie. | Numerować domyślne nazwy („Scena 1.2”), w listach pokazywać „Akt › Scena”, ostrzegać przy zduplikowanych nazwach. | wysoki | element UI |
| 4 | Usuwanie bez pytania i bez cofnięcia: X przy scenie, kosz przy nieujawnionym sekrecie, „Usuń scenę” w edytorze fabuły (z kodu). Usunięcie aktu jest potwierdzane. | Ta sama operacja zachowuje się różnie; sekret znika na zawsze jednym kliknięciem. | Komunikat z „Cofnij” po usunięciu, jak przy stole; ewentualnie potwierdzenie dla sekretów i scen grafu. | średni | spójność |
| 5 | Ikona X znaczy w sąsiednich kartach co innego: w „Scenach” usuwa, w „Sekretach i tropach” odkłada sekret na później (z kodu). | Strach przed kliknięciem „odłóż” albo przypadkowe usunięcie. | Dla „Odłóż” ikona strzałki w dół lub archiwum z podpisem; X tylko do usuwania. | średni | element UI |
| 6 | Zagnieżdżone zakładki („Ta sesja / Fabuła”, pod nimi „Przebieg sesji / Akty i sceny / Konsekwencje”) wyglądają identycznie. | Hierarchii nie widać; wygląda jak sześć równorzędnych zakładek. | Drugi poziom jako przełącznik segmentowy albo mniejsze zakładki z wcięciem. | średni | układ |
| 7 | Numery scen są tylko w opisie dla czytnika; „Ujawnione w innych sesjach” to drobny szary tekst; lista wyboru sesji nie ma etykiety. | Przy stole mówi się „scena 2”; bez etykiety nie wiadomo, że lista zmienia cały widok. | Numer przy uchwycie przeciągania; etykieta „Przygotowujesz:” przed listą sesji. | niski | czytelność |
| 8 | Natywne `<select>` w „Konsekwencjach” i edytorze sceny obok stylowanej listy w „Ta sesja” (z kodu); „×” w „Podjętych decyzjach” to goły znak. | Dwa style kontrolek na jednej stronie, mały cel kliknięcia. | Wszędzie `Select` i `Button size="icon-sm"` z ikoną X. | niski | spójność |

### Kreator spotkań (`/encounters`)

| # | Problem | Dlaczego to źle / nieintuicyjne | Propozycja poprawki | Priorytet | Kategoria |
|---|---|---|---|---|---|
| 1 | Wybór uczestników żyje tylko w stanie komponentu (z kodu); wyjście ze strony, np. żeby dodać potwora, go kasuje. | Typowy przebieg „brakuje potwora → dodaję → wracam” niszczy pracę. | Zapisywać szkic spotkania albo tworzyć kartę w panelu bocznym bez opuszczania strony. | wysoki | intuicyjność |
| 2 | Werdykt („Łatwe / Zrównoważone / Trudne / Śmiertelne”) ma zawsze ten sam kolor (z kodu); „Akcje wrogów do drużyny 0.00” jest niezrozumiałe. | Najważniejsza informacja nie ma kodowania kolorem; sam stosunek nic nie mówi. | Kolor plakietki według werdyktu; pod liczbą podpis, np. „wrogowie mają 1,4× więcej akcji”, z „?” wyjaśniającym metodę. | wysoki | element UI |
| 3 | „Zapisane spotkania”: tylko nazwa i „Wczytaj”, który bez ostrzeżenia nadpisuje bieżący wybór i nie przenosi nazwy. | Nie widać składu przed wczytaniem; łatwo stracić bieżący skład; ponowny zapis tworzy duplikat. | Skład w wierszu („3× Szkielet, 1× Herszt”), nazwa wstawiana po wczytaniu, pytanie przed nadpisaniem, „Zapisz zmiany”. | średni | intuicyjność |
| 4 | Lista przeciwników bez wyszukiwania i filtra; liczba zmieniana tylko przyciskami −/+. | Przy dużym bestiariuszu przewijanie; 8 sztuk to 8 kliknięć. | Pole „Szukaj w bestiariuszu”, edytowalny licznik, wybrane karty na górze. | średni | element UI |
| 5 | „Bez nazwy” na liście bez kontekstu; „Suma PŻ / Średni atak” pokazują 0, gdy karcie brakuje ról pól. | Nie wiadomo, czy 0 to słaby wróg, czy brak konfiguracji. | Przy braku roli pola „—” z podpowiedzią i linkiem „Ustaw rolę pola w Systemie kampanii”. | średni | tekst |
| 6 | „Zapisz spotkanie” i „Rozpocznij walkę” są wyłączone bez wyjaśnienia. | Wyłączony przycisk bez powodu frustruje. | Podpowiedź albo komunikat obok: „Dodaj co najmniej jednego uczestnika”. | niski | intuicyjność |
| 7 | Nagłówki sekcji to `<label>` bez pola (z kodu). | Czytnik traci strukturę strony. | Zamienić na `<h2>` w stylu etykiety. | niski | dostępność |

### Wątki (`/quests`)

| # | Problem | Dlaczego to źle / nieintuicyjne | Propozycja poprawki | Priorytet | Kategoria |
|---|---|---|---|---|---|
| 1 | Okno „Nowy wątek”: wymagany „Tytuł *” jest pod siatką 8 kafelków typu; fokus trafia na „Walka”, a zaznaczone jest „Inne”. | Najczęstsza czynność (tytuł, Enter) wymaga kliknięcia w pole; fokus wskazuje inny typ niż wybrany. | Tytuł na górze z automatycznym fokusem; typ i kolumna niżej, jako zwarte listy. | wysoki | intuicyjność |
| 2 | Kafelki typu i kolumny to zwykłe przyciski: zaznaczenie widać tylko po ramce, bez stanu dla czytnika; etykiety niepowiązane z polami (z kodu). | Czytnik nie mówi, który typ jest wybrany; kliknięcie etykiety nie przenosi fokusu. | `RadioGroup` albo przełącznik segmentowy; `Label htmlFor` przy tytule. | średni | dostępność |
| 3 | Typy i kolumny mają kolorowe emoji systemowe i nasycone kolory domyślnej palety Tailwind; pusty stan ma emoji 📋. | Gryzie się z motywem (kolory tylko w tokenach motywu); gdzie indziej są ikony lucide. | Ikony lucide zamiast emoji; kolory typów z zestawu przytłumionych odcieni motywu. | średni | spójność |
| 4 | Pusty stan to jedna karta z tekstem, bez kolumn tablicy. | Nowy MG nie widzi, że to tablica; „Kolumna startowa” w oknie nie ma kontekstu. | Pokazać puste kolumny z podpowiedzią „Upuść tu albo kliknij + Nowy wątek”. | średni | układ |
| 5 | „Układ i kolory”: długa przewijana lista, „Zapisz” dopiero na dole; „Zapis dotyczy całej konfiguracji” niejasne; brak zmiany kolejności kolumn i typów. | Łatwo zamknąć okno, nie widząc zapisu. | Przyklejona stopka „Anuluj / Zapisz”, opis „Zmiany zapiszą się po kliknięciu Zapisz”, uchwyty przeciągania kolumn. | średni | układ |
| 6 | Kliknięcie tytułu karty włącza edycję, a obok jest jeszcze ołówek; przyciski ikonowe mają tylko `title`, X wyszukiwania nie ma nazwy (z kodu). | Przypadkowe wejście w edycję; dwie drogi do tego samego; na dotyku podpowiedzi nie widać. | Klik w tytuł zwija/rozwija, edycja ołówkiem lub dwuklikiem; `aria-label` na przyciskach ikonowych. | niski | element UI |
| 7 | „Kliknij + Nowy wątek aby zacząć.” | Brak przecinka przed „aby”. | „Kliknij + Nowy wątek, aby zacząć.” | niski | tekst |

### Generator łupu (`/loot`)

| # | Problem | Dlaczego to źle / nieintuicyjne | Propozycja poprawki | Priorytet | Kategoria |
|---|---|---|---|---|---|
| 1 | Kosz przy randze usuwa rangę **i wszystkie jej przedmioty z bazy** (z kodu), bez pytania i bez cofnięcia. | Cicha utrata dziesiątek przedmiotów. | Potwierdzenie „Usunąć rangę X? N przedmiotów zostanie usuniętych” albo przeniesienie przedmiotów do innej rangi. | wysoki | intuicyjność |
| 2 | „Generuj / Rangi / Przedmioty / Ekwipunek” to 4 szerokie przyciski; aktywny jest czerwony jak „Generuj łup”; „Ekwipunek” przenosi na inną stronę. | Zakładki wyglądają jak akcje; „Ekwipunek” niespodziewanie opuszcza generator. | Ten sam komponent zakładek co na `/prep`; „Ekwipunek” jako link ze strzałką przy „Dodaj do ekwipunku drużyny”. | wysoki | spójność |
| 3 | Zakładka „Generuj”: etykiety przy lewej krawędzi, pola „od–do” przy prawej, ok. 1000 px dalej. | Oko gubi wiersz; formularz wygląda na pusty i rozciągnięty. | Karta `max-w-md` albo pola tuż za etykietą; „Generuj łup” w tym samym bloku. | średni | układ |
| 4 | „Dodaj do ekwipunku drużyny” dodaje tylko przedmioty; monety przepadają; nie da się odrzucić pojedynczej pozycji (z kodu). | Monety trzeba przepisywać ręcznie; nie można wziąć części łupu. | Pola wyboru przy pozycjach (domyślnie zaznaczone), monety do skarbca drużyny, przycisk „Dodaj zaznaczone (N) i monety”. | średni | intuicyjność |
| 5 | „Suma szans: 100.0%” i procenty to drobny szary tekst; ikony edycji i usuwania bez nazw; pole szansy bez etykiety i znaku %. | Kluczowy warunek łatwo przeoczyć. | Suma jako wyraźna plakietka z ostrzeżeniem przy ≠100%; etykiety „Nazwa rangi”, „Szansa (%)”; `aria-label` przy ikonach. | średni | dostępność |
| 6 | Placeholder tagów „np. Fast, Obrażenia: SB+2, Zasięg: krótki”; pusty wynik „Brak przedmiotów (pula pusta?)”. | Angielskie „Fast” i skrót „SB” to żargon konkretnego systemu (też ryzyko dla zasady IP); znak zapytania nie mówi, co zrobić. | „np. ostry, dwuręczny, zasięg: krótki”; „Wylosowane rangi nie mają przedmiotów. Dodaj je w zakładce Przedmioty.” | średni | tekst |
| 7 | Pusty `div` na górze strony; zakładka niezapamiętywana w adresie (z kodu). | Zbędny odstęp; nie da się podlinkować zakładki. | Usunąć pusty `div`; zakładkę trzymać w adresie, jak na `/prep`. | niski | układ |

### Generator podziemi (`/dungeon`)

| # | Problem | Dlaczego to źle / nieintuicyjne | Propozycja poprawki | Priorytet | Kategoria |
|---|---|---|---|---|---|
| 1 | Mapy nie da się zapisać do „Map”, pobrać, pokazać graczom ani dodać do materiałów; zostaje tylko ziarno. | Narzędzie przygotowawcze nie oddaje wyniku dalej. | Pod mapą: „Zapisz w Mapach”, „Pobierz PNG”, „Pokaż graczom”. | wysoki | intuicyjność |
| 2 | „Generuj” i „Losowy loch” są na dole długiego formularza (górna krawędź ok. 1307 px przy oknie 931 px); zmiana opcji nie odświeża mapy. | Po każdej zmianie trzeba przewinąć i kliknąć; nie widać, czy coś się zmieniło. | Przyciski na górze albo przyklejone do dołu; ewentualnie automatyczne przeliczenie po zmianie (generowanie jest deterministyczne). | wysoki | układ |
| 3 | Trzy kontrolki losowania bez wyjaśnienia różnic: kostka przy „Ziarnie losowania”, „Generuj”, „Losowy loch”; „ziarno” to żargon. | Nie wiadomo, który przycisk da nową mapę z tymi samymi ustawieniami. | „Nowa mapa (te ustawienia)” i „Wszystko losowo”; ziarno w zwijanej sekcji „Zaawansowane” z podpisem „ten sam numer = ta sama mapa”. | średni | tekst |
| 4 | Mapa ma numery i symbole (kółka, kropki, „s”, schody), ale nie ma legendy ani listy pomieszczeń. | Nie wiadomo, co znaczą symbole i co jest w pomieszczeniu 5. | Legenda pod mapą i lista „Pomieszczenia 1–N” z miejscem na notatkę. | średni | intuicyjność |
| 5 | Skale „Rozmiar podziemi” i „Wielkość pomieszczeń” używają tych samych słów dla innych zakresów; „Bardzo mały” + „Kolosalne” daje jedną salę; „Drzwi: Śmiertelne pułapki” myli. | Nazwy nic nie mówią o wymiarach; łatwo o bezsensowną kombinację. | Wymiary w opcjach („Mały (≈20×20 pól)”), „Drzwi i pułapki”, ostrzeżenie przy pomieszczeniach większych od podziemi. | średni | tekst |
| 6 | Natywne `<select>` i pola wyboru bez stylów motywu (z kodu). | Niespójne z resztą aplikacji. | `Select` i `Checkbox` z `src/components/ui`. | niski | spójność |
| 7 | Na wąskim ekranie formularz (ok. 1100 px) stoi nad mapą (z kodu); styl „Klasyczna (niebieska)” to jaskrawa biel. | Na telefonie wynik jest daleko w dole; jasny prostokąt oślepia w ciemnym pokoju. | Na wąskim ekranie najpierw mapa, opcje w zwijanej sekcji; jasne style podpisane „(do druku)”. | niski | mobile |

### Materiały dla graczy (`/materials`)

| # | Problem | Dlaczego to źle / nieintuicyjne | Propozycja poprawki | Priorytet | Kategoria |
|---|---|---|---|---|---|
| 1 | Lewa kolumna „Gracze” (link zaproszenia, „Nowy link”, lista członków z usuwaniem) to zarządzanie kampanią na stronie o materiałach. | Tytuł nie sugeruje, że tu się zaprasza graczy; w ustawieniach kampanii tego nie ma. | Przenieść „Gracze” do grupy „Kampania”; tu zostawić licznik „3 graczy” z linkiem. | wysoki | układ |
| 2 | Pokazanie materiału przy stole to dwa kliknięcia i okno („Udostępnij…” → „Pokaż teraz”); stan to drobny szary tekst. | Przy stole liczy się jedno kliknięcie; stan łatwo przeoczyć. | Przycisk „Pokaż teraz” na karcie; stan jako plakietka z ikoną oka; okno tylko dla „Wybrani gracze”. | wysoki | intuicyjność |
| 3 | Przyciski ikonowe mają ogólne „Edytuj” / „Usuń” bez nazwy materiału (z kodu). | Czytnik czyta wiele identycznych „Usuń”. | `aria-label` z tytułem materiału, jak przy graczach. | średni | dostępność |
| 4 | Brak wyszukiwania, filtra (ukryte / udostępnione) i sortowania. | Przy kilkudziesięciu materiałach trudno znaleźć ten do pokazania. | Pole „Szukaj” i segmenty „Wszystkie / Ukryte / Udostępnione”. | średni | element UI |
| 5 | Okno „Udostępnij”: natywne radio i checkbox, brak „Anuluj”, różnica „Udostępnij” / „Pokaż teraz” tylko w drobnym tekście. | Niespójne kontrolki; kluczowe rozróżnienie schowane. | `RadioGroup` i `Checkbox`, opis pod każdym przyciskiem, „Anuluj”. | niski | spójność |
| 6 | Nagłówki „Gracze” i „Materiały” są małe i na innej wysokości niż „+ Nowy materiał”; link zaproszenia ucięty. | Słaba hierarchia; nie widać całego linku. | Nagłówki sekcji jak na innych stronach; skrócony link albo „Skopiowano” pod polem. | niski | układ |

### Baza wiedzy (`/codex`)

| # | Problem | Dlaczego to źle / nieintuicyjne | Propozycja poprawki | Priorytet | Kategoria |
|---|---|---|---|---|---|
| 1 | Jedna rzecz ma cztery nazwy: „Baza wiedzy”, zakładka „Kodeks”, „karty z zasadami”, „Szukaj zasad…” (do tego „ściągi” w dokumentacji); w zakładce „Zdolności” jest podzakładka „Zdolności”. | Nie wiadomo, co tu trzymać i jak to się nazywa. | Jedna nazwa zgodna z `CONTEXT.md` (np. „Ściągi” albo „Zasady”); druga zakładka „Umiejętności i zdolności”. | wysoki | tekst |
| 2 | Strony nie ma w menu, wejście tylko przez wzmianki; zakładka niezapamiętywana w adresie. | Funkcja jest praktycznie ukryta. | Pozycja w menu (np. w „Zapiskach”) albo wejście z Ekranu MG; zakładka w `?tab=`. | wysoki | intuicyjność |
| 3 | „Dodaj wpis”: kategoria to wolne pole z domyślną wartością „Walka” (z kodu). | Literówki tworzą duplikaty kategorii; „Walka” jest przypadkowa. | Pole z podpowiedziami istniejących kategorii; domyślnie aktywny filtr albo pusto. | średni | element UI |
| 4 | Wpis rozwija tylko wąski pasek 40 px ze strzałką po prawej; klik w treść nic nie robi (z kodu). | Karta wygląda na klikalną, a nie reaguje. | Cały wiersz podglądu jako przycisk rozwijania, akcje w osobnym pasku. | średni | element UI |
| 5 | Potwierdzenie usunięcia to podmiana kosza na ✓ i X w tym samym miejscu (z kodu). | ✓ przy usuwaniu jest dwuznaczne; łatwo kliknąć dwa razy. | `confirmDialog` albo komunikat z „Cofnij”. | średni | spójność |
| 6 | Przy pustej bazie: jedyny filtr „Wszystkie” i osobny wiersz tylko na „+ Dodaj wpis”; zakładki rozciągnięte 50/50. | Zmarnowane miejsce; inny styl zakładek niż na `/prep`. | Ukryć filtry, gdy jest tylko „Wszystkie”; „Dodaj wpis” obok wyszukiwarki; zakładki do lewej. | niski | układ |
| 7 | Zapis z pustym tytułem po cichu nic nie robi (z kodu). | Nie wiadomo, czemu „Zapisz” nie działa. | Wyłączyć przycisk albo pokazać błąd pod polem. | niski | intuicyjność |

### Bezpieczeństwo (`/safety`)

| # | Problem | Dlaczego to źle / nieintuicyjne | Propozycja poprawki | Priorytet | Kategoria |
|---|---|---|---|---|---|
| 1 | Strona jest na samym dole menu; „Przerwa (karta X)” jest jeszcze tylko w kontrolkach ekranu graczy, bez skrótu i bez miejsca w górnym pasku. | Narzędzie bezpieczeństwa ma działać w sekundę z każdej strony. | Przycisk „Przerwa” w górnym pasku i skrót (np. `Shift+P`), także w palecie poleceń. | wysoki | intuicyjność |
| 2 | „Przerwa (karta X)” ma wariant `destructive`: blady czerwony tekst na tle 10% czerwieni. | Wygląda jak wyblakłe „Usuń”, zniechęca; słaby kontrast. | Pełne, wyraźne tło z ikoną pauzy; stan „wstrzymane” jako baner z czasem trwania. | średni | dostępność |
| 3 | Treść ma `max-w-4xl` (896 z 1470 px), a inne strony idą na całą szerokość. | Około 40% ekranu to pusta kolumna; niespójnie. | Dwie kolumny (przerwa i ustalenia / sesja zero) albo jedna szerokość dla wszystkich stron formularzowych. | średni | układ |
| 4 | „Granice” i „Zasłony”: wpisów nie można edytować; identyczne wpisy się zlewają (`key={item}`); X usuwa od razu (z kodu). | Literówka = kasowanie i wpisywanie od nowa; ryzyko utraty ważnej granicy. | Edycja w miejscu, unikalne id, „Cofnij” po usunięciu. | średni | element UI |
| 5 | „Sesja zero — do omówienia”: domyślne tematy można usunąć, ale nie przywrócić (z kodu); „Odznacz wszystko” wyszarzone bez wyjaśnienia. | Utrata gotowej listy jest nieodwracalna. | „Przywróć domyślne tematy”; ukryć „Odznacz wszystko”, gdy nic nie jest zaznaczone. | niski | intuicyjność |
| 6 | „Pokaż ustalenia na ekranie graczy” nie mówi, co zobaczą gracze; wyłącza też pusty ekran (z kodu). | Ryzyko pokazania prywatnych notatek albo niewiedzy, co jest wyświetlane. | Podpis „Gracze zobaczą: Granice i Zasłony (bez notatek)” i link „Podgląd”. | niski | tekst |

**Wzorce wspólne (Przygotowanie):** usuwanie raz z pytaniem, raz z ✓/X w miejscu, raz natychmiast; trzy style zakładek i zagnieżdżone zakładki nie do odróżnienia; natywne kontrolki obok stylowanych; pola opisane tylko placeholderem i przyciski ikonowe bez nazw; wyniki nie przechodzą do kolejnego narzędzia (mapa podziemi, monety z łupu, sceny z „Ta sesja”, szkic spotkania); emoji i kolory spoza motywu.

**Nie sprawdzono:** stany po generowaniu, dodawaniu i przeciąganiu (tryb tylko do odczytu, ocena z kodu); tablica wątków z kartami (pusta w tej kampanii); wersja mobilna tylko z klas CSS; okna edycji materiału i przedmiotu łupu; pełny audyt kontrastu i fokusu; działanie ekranu graczy po „Przerwie”.

---

## Świat

### Rejestry kart: Bohaterowie (`/heroes`), NPC (`/npcs`), Potwory (`/monsters`)

| # | Problem | Dlaczego to źle / nieintuicyjne | Propozycja poprawki | Priorytet | Kategoria |
|---|---|---|---|---|---|
| 1 | Wyszukiwarka i filtr grup są tylko w widoku „Tabela”; domyślne „Kafelki” nie mają wyszukiwania. | Przy kilkudziesięciu NPC trzeba przewijać albo przełączać widok w trakcie sesji. | Wyszukiwarka i filtr nad przełącznikiem widoku, dla obu widoków; skrót `/`. | wysoki | intuicyjność |
| 2 | Kafelek karty to `div` z kliknięciem, bez fokusu i roli. | Z klawiatury nie da się otworzyć karty; w tabeli nazwa jest przyciskiem. | Nazwa jako przycisk lub link, cały kafelek klikalny przez pseudo-element, widoczny fokus. | wysoki | dostępność |
| 3 | Otwarta karta zastępuje całą listę jasnym arkuszem (#f8f5ef) na ciemnym motywie; brak przejścia do następnej karty. | Skok jasności razi w półmroku; do drugiego NPC przez „Wróć do listy”; lista znika. | Karta w szerokim panelu bocznym obok listy albo strzałki „‹ ›”; ciemny wariant arkusza w tokenach motywu. | wysoki | układ |
| 4 | Licznik: „1 karta”, ale „2 kart”. | Poprawnie „2–4 karty”, „5+ kart”. | `Intl.PluralRules("pl")` z trzema formami. | średni | tekst |
| 5 | Podtytuł kafelka „0/0” bez etykiety zasobu. | Nie wiadomo, czy to zdrowie i czy postać nie leży. | „Zdrowie 14/14”; przy max 0 ukryć albo „nie ustawiono”. | średni | element UI |
| 6 | Na karcie Zdrowie, Inicjatywa i Ochrona są pod „Opisem” i „Cechami”, pod zgięciem (y ≈ 800 przy 812 px). | Przy stole szuka się zdrowia i inicjatywy, nie wyglądu. | Przypięta linia statystyk (pola z rolą) nad arkuszem obok „Dodaj do walki”. | średni | układ |
| 7 | „Grupa” od razu tworzy „Nowa grupa” bez nazwy; kosz grupy bez potwierdzenia; karty przenosi się tylko listą na kafelku (z kodu). | Puste grupy mnożą się; „Grupa” nie mówi, co się stanie. | Etykieta „Nowa grupa” i fokus w nazwie; potwierdzenie albo „Cofnij” przy usuwaniu grupy z kartami. | niski | intuicyjność |
| 8 | „Losuj” od razu zapisuje „Losową kartę (NPC)” (opis tylko w `title`); „PD dla drużyny” bez opisu. | Klik „żeby zobaczyć” zostawia śmieciowe karty; „PD” to żargon niektórych systemów. | „Wylosuj kartę” z „Cofnij”; nazwa z Systemu kampanii zamiast „PD” albo podpowiedź. | niski | tekst |

Różnice: tylko Bohaterowie mają „PD dla drużyny” i panel doświadczenia; ta sama akcja nazywa się raz „Dodaj umiejętność”, raz „Dodaj wpis”.

### Ekwipunek (`/inventory`)

| # | Problem | Dlaczego to źle / nieintuicyjne | Propozycja poprawki | Priorytet | Kategoria |
|---|---|---|---|---|---|
| 1 | Strona nie mówi, czyj to ekwipunek; karty bohaterów mają własną sekcję „Ekwipunek”. | Dwa miejsca bez wyjaśnienia; nie wiadomo, gdzie wpisać łup. | Podtytuł „Wspólny ekwipunek drużyny” i link do ekwipunku na kartach; docelowo wybór właściciela. | wysoki | intuicyjność |
| 2 | Przy filtrze „Wszystko” pusty stan mówi „Brak przedmiotów w tej kategorii”. | „Wszystko” to nie kategoria; nie mówi, co zrobić. | „Brak przedmiotów. Wpisz nazwę poniżej i naciśnij Enter.” | średni | tekst |
| 3 | −, +, X i „+” dodawania to ikony bez nazw; X usuwa od razu (z kodu). | Czytnik mówi „przycisk”; X obok „+” łatwo pomylić. | `aria-label` z nazwą przedmiotu; „Cofnij” po usunięciu; przycisk „Dodaj” z tekstem. | średni | dostępność |
| 4 | „Dodaj przedmiot” pod listą; etykieta niepowiązana z polem; „+” niższy od pola. | Przy długiej liście formularz ucieka pod zgięcie. | Formularz nad listą obok filtrów; `htmlFor`; równa wysokość. | średni | układ |
| 5 | Logika „mało zapasu” (`maxQuantity`, czerwona ramka) istnieje, ale nie da się ustawić maksimum (z kodu). | Martwa funkcja; przekreślenie przy 0 dziwi. | Edycja „maks.” w wierszu albo usunięcie `maxQuantity`. | niski | element UI |
| 6 | „Pieniądze” jako przedmiot z licznikiem, a Sklep i karty używają waluty kampanii. | Dwa modele pieniędzy. | Pole w walucie kampanii albo osobny „Skarbiec drużyny”. | niski | spójność |
| 7 | Filtry kategorii to przyciski bez `aria-pressed`; na wąskim ekranie 2–3 rzędy (z kodu). | Czytnik nie wie, który filtr jest aktywny. | Przełącznik segmentowy albo `aria-pressed`; na telefonie przewijanie w poziomie. | niski | spójność |

### Sklep (`/shop`)

| # | Problem | Dlaczego to źle / nieintuicyjne | Propozycja poprawki | Priorytet | Kategoria |
|---|---|---|---|---|---|
| 1 | Wygenerowany asortyment jest tylko w stanie komponentu; przejście na inną stronę go kasuje; „Generuj” i „Wczytaj” nadpisują bez ostrzeżenia (z kodu). | MG generuje sklep, zagląda do karty i po powrocie sklepu nie ma. | Zapisywać bieżący asortyment; przed nadpisaniem pytać albo odkładać do historii. | wysoki | intuicyjność |
| 2 | „Ustawienia generowania” mieszają ustawienia chwili (typ, zamożność, liczba) z konfiguracją kampanii („Zakres cen per ranga” we własnym przewijanym obszarze). | Przewijanie w przewijaniu; konfiguracja zajmuje miejsce w sesji. | „Zakres cen” do okna „Ustawienia cen” obok „Zarządzaj typami sklepów”. | wysoki | układ |
| 3 | „Historia sklepów” (zapisane sklepy) zwinięta na dole lewej kolumny, pod zgięciem. | To, czego MG potrzebuje przy stole, jest najgłębiej. | „Wczytaj zapisany sklep…” na górze albo zakładka „Zapisane”. | średni | układ |
| 4 | Treść wyśrodkowana `max-w-6xl mx-auto`: lewa krawędź (x≈348) nie trzyma linii tytułu (x≈250). | Na innych stronach treść startuje na linii tytułu. | Usunąć centrowanie albo wyrównać do lewej. | średni | spójność |
| 5 | „Zakres cen per ranga”, „Wczytano snapshot”, „Nazwa snapshotu”, emoji 💰. | Anglicyzmy; emoji nie pasują do motywu. | „Zakres cen dla rangi”, „Wczytano zapisany sklep”, „Nazwa zapisu”; ikona `Coins` albo tekst. | średni | tekst |
| 6 | Usuwanie typu sklepu, zapisanego sklepu i pozycji bez potwierdzenia (z kodu). | Na Mapach i w Podróżach usuwanie jest potwierdzane. | Potwierdzenie albo „Cofnij”. | średni | spójność |
| 7 | „Zapisz sklep” przy pustej liście wyszarzony bez podpowiedzi; „Nazwa sklepu…” nad generowaniem. | Kolejność kroków nie pasuje; nie wiadomo, dlaczego zapis nie działa. | Nazwa w oknie zapisu; podpowiedź „Najpierw wygeneruj lub dodaj pozycje”. | niski | intuicyjność |
| 8 | Brak połączenia z Ekwipunkiem („sprzedaj drużynie”). | Kupione przedmioty przepisuje się ręcznie. | Akcja „Do ekwipunku drużyny” w wierszu. | niski | intuicyjność |

### Frakcje (`/factions`)

| # | Problem | Dlaczego to źle / nieintuicyjne | Propozycja poprawki | Priorytet | Kategoria |
|---|---|---|---|---|---|
| 1 | Kosz obok wyboru koloru usuwa frakcję z całą historią reputacji, bez potwierdzenia. | Kosz przy często klikanym kolorze; utrata danych z wielu sesji. | Potwierdzenie „Usunąć frakcję „X” i jej historię reputacji?”. | wysoki | element UI |
| 2 | Rozwinięta frakcja to od razu długi formularz edycji; brak widoku do czytania. | Przy stole chce się zobaczyć cel, członków i reputację; łatwo coś zmienić przypadkiem. | Podgląd (opis, cel, członkowie, reputacja) i „Edytuj”, albo zakładki „Przegląd / Reputacja / Ustawienia”. | wysoki | układ |
| 3 | Zmiana reputacji: lista „Drużyna”, pole „1”, lista sesji, „Powód zmiany” i „Zapisz”. | „Zapisz” nie mówi, co robi; liczba bez znaku; 3–4 kroki dla najczęstszej akcji. | Szybkie „−1” / „+1” przy drużynie i bohaterach (powód opcjonalny, sesja aktywna domyślnie); „Dodaj zmianę”. | wysoki | intuicyjność |
| 4 | Sekcje z „▾” wpisanym w tekst, który się nie obraca; obok osobna strona „Mapa relacji”. | Strzałka nie pokazuje stanu; dwa miejsca z „relacjami”. | `ChevronDown` z obrotem i `aria-expanded`; „Sojusze i wrogości frakcji”. | średni | spójność |
| 5 | „Przypomnienia o progach” znikają po odświeżeniu (z kodu). | Przeoczone przypomnienie przepada. | Zapisywać je albo komunikat z wpisem do Kroniki. | średni | intuicyjność |
| 6 | „0 · Obojętność” drobnym szarym tekstem przy prawej krawędzi; pola po rozwinięciu ok. 1200 px szerokości. | Najważniejsza informacja najmniej widoczna; długie pola źle się czyta. | Plakietka poziomu przy nazwie; treść `max-w-3xl` albo 2 kolumny. | średni | układ |
| 7 | Brak pomocy „?”, choć „przenosi ×”, „progi” i „drabina” to najtrudniejsze pojęcia grupy. | Nowy MG nie odkryje przenoszenia reputacji. | Wpis pomocy dla `/factions` w 2–3 zdaniach. | niski | intuicyjność |

### Mapa relacji (`/relations`)

| # | Problem | Dlaczego to źle / nieintuicyjne | Propozycja poprawki | Priorytet | Kategoria |
|---|---|---|---|---|---|
| 1 | Wysokość płótna to stały `calc(100vh-…)`, a nagłówek strony ma ok. 180 px: ok. 120 px (z minimapą) jest pod zgięciem i strona się przewija. | Przewijanie strony koliduje z przewijaniem i zoomem mapy. | `/relations` (i `/maps`) w kompaktowych stronach albo wysokość flexem. | wysoki | układ |
| 2 | „+” (Dodaj do mapy) na liście postaci ma `opacity-0` i pojawia się tylko po najechaniu. | Na dotyku i z klawiatury niewidoczne; nowy MG nie wie, jak dodać postać. | Widoczny na stałe albo przy fokusie; w pustym płótnie „Przeciągnij postać z listy albo kliknij +”. | wysoki | dostępność |
| 3 | Pasek narzędzi ma 8 przycisków i zawija się („Panel” sam w drugim rzędzie nad płótnem); tytuł „Mapa relacji” powtarza się. | Bałagan; „Ukryj UI” i „Panel” robią podobne rzeczy. | „Filtry / Legenda / Sesje / Historia” w menu „Widok”; bez drugiego tytułu; „Ukryj UI” jako ikona pełnego ekranu. | średni | układ |
| 4 | Lista postaci bez potworów (z kodu); „✓” przy postaci na mapie jest szare i nic nie robi. | Nie wiadomo, czy „✓” to pole wyboru; klik nie centruje postaci. | Klik centruje i zaznacza węzeł; „✓” jako „pokaż na mapie”; potwory jako opcja filtra. | średni | intuicyjność |
| 5 | Węzeł ze skrótem „BH” i placeholderem „—”; przy jednym węźle ogromny zoom; ikona NPC `text-purple-300`. | „BH” niejasne; fiolet łamie warstwę motywu. | „Bohater” / „NPC” albo ikona; `fitView({ maxZoom: 1 })`; kolor z tokenu. | średni | tekst |
| 6 | „Ułóż” nadpisuje ręczny układ wszystkich węzłów bez potwierdzenia i cofnięcia (z kodu). | Praca nad układem znika jednym kliknięciem. | Potwierdzenie albo „Cofnij” z zapamiętanymi pozycjami. | średni | intuicyjność |
| 7 | „NEW”, „Wyczyść znaczniki NEW”, „(read-only)”, „Ukryj UI”. | Angielskie wtręty. | „nowe”, „Wyczyść oznaczenia nowych”, „(tylko podgląd)”, „Ukryj panele”. | niski | tekst |
| 8 | Na telefonie i tablecie panele mają stałe szerokości (260 + 340 px); w trybie sesji pusty pasek 52 px (z kodu). | Na 768 px płótno ma ok. 170 px. | Poniżej `md` panele wysuwane; usunąć pusty `aside`. | niski | mobile |

### Mapy (`/maps`)

| # | Problem | Dlaczego to źle / nieintuicyjne | Propozycja poprawki | Priorytet | Kategoria |
|---|---|---|---|---|---|
| 1 | Otwarta mapa nie zmienia adresu; „Wstecz” wychodzi z modułu, odświeżenie zamyka mapę. | Nie da się wrócić przez historię ani dodać zakładki; rejestry kart mają `?id=`. | Ścieżka w `?map=id`. | wysoki | spójność |
| 2 | „Udostępnij graczom” (chmura) i „Ekran graczy” / „Zdejmij z ekranu” (drugie okno) różnią się tylko opisem dla czytnika. | Nie wiadomo, który pokaże mapę przy stole; łatwo coś udostępnić przypadkiem. | Menu „Pokaż graczom ▾”: „Na ekranie graczy (to urządzenie)” i „Wyślij do panelu graczy (online)” z opisami. | wysoki | intuicyjność |
| 3 | Widok mapy `calc(100vh-8rem)` pod nagłówkiem ok. 220 px: ok. 95 px mapy i pinezek pod zgięciem. | Trzeba przewijać stronę, a kółko na mapie zoomuje. | Kompaktowy nagłówek i wysokość flexem. | średni | układ |
| 4 | Kafelek mapy: liczba „1” bez podpisu. | Nie wiadomo, że to liczba pinezek. | „1 pinezka” albo ikona `MapPin`. | niski | tekst |
| 5 | Pole „Nazwa nowej mapy (opcjonalnie)…” na całą szerokość pod kafelkami; „Mapy (1)” powtarza tytuł. | Rzadka akcja zajmuje dużo miejsca; tytuł się dubluje. | „Wgraj mapę” w nagłówku strony; nazwa po wgraniu; licznik w podtytule. | niski | spójność |
| 6 | Okienko pinezki zasłania jej etykietę; powiązanie wyświetla się jako „Potwór: Bez nazwy”. | Pinezka traci podpis; „Bez nazwy” bez wskazówki. | Przesunąć okienko; „Potwór (bez nazwy) – otwórz kartę”. | niski | element UI |
| 7 | „Zmień nazwę” i „Usuń mapę” w pasku to same ikony bez podpowiedzi. | Kosz obok ołówka wśród przycisków z tekstem. | `title` albo menu „⋯”. | niski | element UI |

### Podróże (`/travel`)

| # | Problem | Dlaczego to źle / nieintuicyjne | Propozycja poprawki | Priorytet | Kategoria |
|---|---|---|---|---|---|
| 1 | „Kolejny dzień podróży” wyszarzony bez wyjaśnienia, gdy trasa nie ma etapów. | MG nie wie, czemu nie może ruszyć. | „Dodaj co najmniej jeden etap w zakładce Trasa i zapasy” z linkiem do zakładki. | wysoki | intuicyjność |
| 2 | „Zacznij od nowa” (`RotateCcw`) obok kosza, bez podpisu. | Dwie małe ikony, jedna kasuje dziennik. | Menu „⋯” z pełnymi etykietami. | średni | element UI |
| 3 | Nazwa podróży trzy razy: na liście, w nagłówku karty i w polu „Nazwa podróży”. | Marnuje miejsce; zmiana nazwy mało odkrywalna. | Nagłówek karty edytowalny w miejscu. | niski | układ |
| 4 | Pomoc „?” tylko po kliknięciu i tylko na `/travel` i `/calendar`. | Niespójne; nie wiadomo, że ikona jest klikalna. | Pomoc na wszystkich złożonych stronach albo nigdzie; podpowiedź po najechaniu. | niski | spójność |
| 5 | Etapy bez widocznych etykiet („Skąd”, „Dokąd”, „Dni” tylko dla czytnika); „Dni” to `type="number"` zamiast `NumberInput` (z kodu). | Puste kolumny niejasne; różne kontrolki liczbowe. | Nagłówki kolumn; `NumberInput`. | niski | spójność |
| 6 | Na telefonie lista podróży stoi nad szczegółami (z kodu). | Aktywna podróż pod całą listą. | Poniżej `md` lista jako wybór „Podróż: X ▾”. | niski | mobile |

### Kalendarz (`/calendar`)

| # | Problem | Dlaczego to źle / nieintuicyjne | Propozycja poprawki | Priorytet | Kategoria |
|---|---|---|---|---|---|
| 1 | „Poniedziałek, 1 Styczeń 2026” na stronie i w górnym pasku. | Miesiąc w mianowniku wielką literą; widać na każdej stronie. | Forma dopełniacza miesiąca w ustawieniach kalendarza, domyślnie „1 stycznia 2026”. | wysoki | tekst |
| 2 | Dwa identyczne zestawy „dzień / miesiąc / rok”: przy „Ustaw datę” (dziś w świecie) i przy „Nowe wydarzenie”; klik w siatce ustawia tylko datę wydarzenia. | Łatwo przesunąć czas świata zamiast ustawić wydarzenie. | Usunąć górne pola; po wyborze dnia akcje „Ustaw jako dziś” i „Dodaj wydarzenie tego dnia”. | wysoki | intuicyjność |
| 3 | „+1 dzień”, „Przesuń o 7 dni”, „Ustaw datę” zmieniają czas i piszą do Kroniki bez cofnięcia; brak „−1 dzień”. | Pomyłka przesuwa świat i zaśmieca Kronikę. | „Przesunięto na… · Cofnij” i przycisk „−1”. | średni | element UI |
| 4 | „Nowe wydarzenie” pod siatką, pod zgięciem; prawa kolumna „Nadchodzące” ma pustą przestrzeń. | Częsta akcja schowana obok wolnego miejsca. | Formularz na górę prawej kolumny. | średni | układ |
| 5 | Nagłówki dni to pierwsze 3 litery („Wto”, „Pią”); dwa księżyce podpisane identycznie „Księżyc: Nów”. | To nie są polskie skróty (Pn, Wt, Śr, Cz, Pt, Sb, Nd); dwa takie same wiersze wyglądają na błąd. | Pole „skrót” dla dni tygodnia z polskimi domyślnymi; ostrzeżenie przy zduplikowanej nazwie księżyca. | niski | tekst |
| 6 | Ten sam dzień bywa „dziś” i „wybrany” w tym samym kolorze. | Nie odróżni się dnia dzisiejszego od wybranego. | „Dziś” jako wypełnienie z podpisem, wybór jako przerywana ramka w innym tokenie. | niski | dostępność |

**Wzorce wspólne (Świat):** niespójne usuwanie (raz potwierdzenie, raz natychmiast: Frakcje, Ekwipunek, typy sklepów, historia sklepów, grupy kart, „Ułóż”); wysoki nagłówek strony (ok. 180 px) chowa treść płócien i narzędzi pod zgięciem; akcja „Dodaj” raz w nagłówku, raz pod listą, raz nad nią, a nagłówki sekcji powtarzają tytuł; stan bez adresu (otwarta mapa, wybrana podróż, rozwinięta frakcja, bieżący sklep); ukryte lub nienazwane kontrolki; anglicyzmy i błędy odmiany („snapshot”, „per”, „NEW”, „read-only”, „2 kart”, „1 Styczeń”).

**Nie sprawdzono:** prawdziwy widok mobilny i tabletowy; okna i stany wymagające zapisu (edytor pinezki, typ sklepu, asortyment, dziennik podróży z wpisami, ustawienia kalendarza, menu „Kolumny”, tworzenie relacji przeciąganiem); kontrast mierzony narzędziem; czytnik ekranu.

---

## Zapiski, System kampanii, powłoka aplikacji, 404, panel gracza

### Plotki (`/rumors`)

| # | Problem | Dlaczego to źle / nieintuicyjne | Propozycja poprawki | Priorytet | Kategoria |
|---|---|---|---|---|---|
| 1 | Wynik „Generuj” trafia do małego pola tylko do odczytu (ok. 73 px); historia „Ostatnie wyniki” drobnym szarym tekstem i domyślnie zwinięta. | Plotkę czyta się na głos, a wynik jest najmniej widoczny; prawa kolumna jest pusta. | Wynik w dużej karcie z kopiowaniem obok; historia rozwinięta, normalnym tekstem. | wysoki | układ |
| 2 | Generator skleja segmenty bez interpunkcji i zgodności rodzaju („Podobno tajemnicza elfka zniknął…”); spację po prefiksie trzeba wpisać ręcznie. | Zdania trzeba poprawiać w locie; pułapka ze spacją jest niewidoczna. | Łączyć części spacją, wielka litera na początku, kropka na końcu; podpowiedź przy edycji segmentów. | średni | tekst |
| 3 | Zmiana nazwy szablonu ukryta: nagłówek to przycisk, który zamienia się w pole, bez ołówka. | Nieodkrywalne, łatwe do włączenia przypadkiem. | Ołówek przy tytule albo zmiana nazwy tylko w trybie „Edytuj”. | średni | intuicyjność |
| 4 | Karty szablonów to `div` z kliknięciem, bez fokusu. | Nie da się wybrać szablonu klawiaturą. | Przyciski albo `role="button"` z fokusem i Enter/Spacją. | średni | dostępność |
| 5 | Przyciski kopiowania bez nazwy; ołówek i strzałki segmentów bez `aria-label` (z kodu). | Czytnik mówi „przycisk”; brak podpowiedzi. | „Kopiuj plotkę”, „Zmień nazwę segmentu”, „Przesuń wyżej/niżej” z podpowiedziami. | średni | dostępność |
| 6 | Nagłówek segmentu to przycisk z kolejnymi przyciskami i polem w środku; usunięcie wpisu lub segmentu bez cofnięcia (z kodu). | Zagnieżdżone elementy psują klawiaturę i czytnik; jedno kliknięcie kasuje segment. | Nagłówek jako `div` z osobnym przyciskiem zwijania; „Usunięto · Cofnij”. | średni | dostępność |
| 7 | „Generuj” ma ok. 660 px, a „Edytuj” i kopiowanie są małe z boku. | Sugeruje jedyną akcję; kopiowanie łatwo przeoczyć. | Normalna szerokość, opcja „Generuj 3”, „Kopiuj” z tekstem. | niski | element UI |

### Sekrety (`/secrets`)

| # | Problem | Dlaczego to źle / nieintuicyjne | Propozycja poprawki | Priorytet | Kategoria |
|---|---|---|---|---|---|
| 1 | Kosz usuwa sekret od razu, razem z jego wierszem w „Kto co wie” (z kodu). | Nieodwracalna utrata obok ołówka edycji. | Potwierdzenie albo „Cofnij”, jak w Notatkach. | wysoki | intuicyjność |
| 2 | „Pokaż graczom” to pierwszy, najbardziej widoczny przycisk i od razu wysyła sekret na ekran graczy. | Złe kliknięcie przy stole zdradza sekret. | Menu „⋯” albo pytanie „Pokazać graczom „X”?”; oznaczenie „pokazano”. | wysoki | intuicyjność |
| 3 | Edycja zawsze otwiera formularz na górze strony, bez fokusu. | Przy dłuższej liście formularz jest poza widokiem, a karta „nic nie robi”. | Edycja w miejscu karty albo w oknie, z fokusem na pierwszym polu. | średni | układ |
| 4 | Sekret bez nazwy powtarza treść jako tytuł; kategoria widoczna tylko, gdy ustawiona. | Szum na liście. | Bez nazwy tylko treść; kategoria zawsze. | niski | układ |
| 5 | „Kto co wie”: „?” znaczy „nie zna”; zaznaczenie pisze do Kroniki, odznaczenie nie usuwa wpisu (z kodu). | „?” wygląda jak „nie wiadomo”; przypadkowy klik zostawia fałszywy wpis. | Pusta komórka albo „—” z legendą; odznaczenie usuwa zdarzenie. | średni | intuicyjność |
| 6 | Kolumny tabeli to pełne nazwy sekretów, wiersze to bohaterowie. | Przy kilkunastu sekretach tabela jest bardzo szeroka. | Sekrety w wierszach, bohaterowie w kolumnach. | niski | układ |
| 7 | „Pełny tekst” wymagany, ale nieoznaczony; „Zapisz” wyszarzony bez wyjaśnienia; przykład „Test Percepcji ST 15” to żargon konkretnego systemu. | Nie wiadomo, czemu nie da się zapisać. | Gwiazdka i „Wpisz treść, aby zapisać”; neutralny przykład („rozmowa ze starym grabarzem”). | niski | tekst |
| 8 | Edycja i usuwanie: same ikony z ogólnym „Edytuj” / „Usuń”; brak wyszukiwania i filtra kategorii. | Gorzej dla czytnika i przy wielu sekretach. | `aria-label` z nazwą, podpowiedzi, wyszukiwarka i filtr. | niski | dostępność |

### Notatki (`/notes`)

| # | Problem | Dlaczego to źle / nieintuicyjne | Propozycja poprawki | Priorytet | Kategoria |
|---|---|---|---|---|---|
| 1 | Okno notatki: Escape albo klik obok porzuca wpisaną treść bez ostrzeżenia (z kodu). | Utrata notatki pisanej w trakcie sesji. | Pytać „Porzucić zmiany?” albo zachować szkic. | wysoki | intuicyjność |
| 2 | Każda nieprzypięta notatka ma przekreśloną pinezkę. | Wygląda jak akcja „odepnij”; szum na każdym wierszu. | Pusta, przygaszona pinezka; pełna dla przypiętych. | średni | element UI |
| 3 | „Pokaż notatki z dzisiejszej sesji” wybiera sesję z najnowszą notatką, nie dzisiejszą (z kodu). | Etykieta mija się z działaniem. | „Pokaż ostatnią sesję z notatkami” albo dopasowanie po dacie. | średni | tekst |
| 4 | Ikona ustawień bez podpisu przed „Nowa notatka”; okno nazywa się „Ustawienia”, jak strona ustawień aplikacji. | Nie wiadomo, co kryje; zderzenie nazw. | Przycisk „Szablony i kategorie” po prawej, okno o tej samej nazwie. | średni | intuicyjność |
| 5 | „Aktywna sesja” ma ok. 1100 px dla „Sesja 1”; trzy filtry zakresu na całą szerokość; lista zaczyna się ok. 470 px. | Rozwlekły blok zajmuje górę ekranu. | Jeden pasek: sesja, zakres, wyszukiwarka, kategoria; wybór sesji do ok. 640 px. | średni | układ |
| 6 | Treść notatek drobna i szara, obcięta do 2–3 linii. | Słabo czytelna przy stole. | Treść normalnym tekstem w kolorze podstawowym; szare tylko metadane. | średni | dostępność |
| 7 | Plakietki NPC to `span role="button"` wewnątrz przycisku wiersza (z kodu). | Zagnieżdżone elementy interaktywne. | Wiersz jako `div` z osobnym „Otwórz” albo plakietki poza przyciskiem. | niski | dostępność |
| 8 | Okno edytora ma ok. 448 px z pełnym paskiem narzędzi; pole „Sesja” wymaga przewijania. | Mało miejsca; ważne pole na dole. | Szersze okno albo panel boczny; sesja i kategoria w jednym rzędzie nad treścią. | niski | układ |

### Kronika (`/chronicle`)

| # | Problem | Dlaczego to źle / nieintuicyjne | Propozycja poprawki | Priorytet | Kategoria |
|---|---|---|---|---|---|
| 1 | Edytor podsumowania bez nagłówka i bez informacji, że zapisuje się sam. | Nie wiadomo, co to za pole i czy tekst jest zapisany. | Nagłówek „Podsumowanie sesji” z dopiskiem „zapisuje się automatycznie”. | średni | intuicyjność |
| 2 | Wzmianka do nieistniejącego elementu wygląda normalnie; panel pokazuje typ „quest” i „Nie znaleziono watku”. | Zepsute odnośniki są niewidoczne. | Wyróżnić zepsute wzmianki; w panelu „Usuń wzmiankę / Wskaż inny element”. | średni | intuicyjność |
| 3 | Bez sesji strona pokazuje tylko tytuł (z kodu); lista sesji bez dat. | Nowy użytkownik nie wie, skąd biorą się sesje. | Pusty stan z linkiem do miejsca tworzenia sesji; data przy sesji. | średni | intuicyjność |
| 4 | „Według rodzaju” pokazuje końcowy stan zegara, „Po kolei” wszystkie zmiany; oś czasu ma same godziny. | Widoki wydają się nie zgadzać; sesja po północy jest niejednoznaczna. | Podpis „stan na koniec sesji”; data przy zmianie dnia na osi. | niski | tekst |
| 5 | Lewa kolumna 18rem na jedną sesję; poniżej `lg` lista nad treścią (z kodu). | Pusta przestrzeń; na wąskim ekranie treść zjeżdża. | Poniżej `lg` wybór sesji z listy rozwijanej. | niski | mobile |
| 6 | „Pobierz” bez formatu; „Kopiuj jako tekst” bez obiektu. | Drobna niepewność. | „Pobierz .txt”, „Kopiuj kronikę”. | niski | tekst |

### Ustawienia: „Kampanie i dane” (`/settings`)

| # | Problem | Dlaczego to źle / nieintuicyjne | Propozycja poprawki | Priorytet | Kategoria |
|---|---|---|---|---|---|
| 1 | „Resetuj wszystkie dane” tuż pod „Importuj dane”, ten sam rozmiar; dialog nie mówi, czy chodzi o jedną kampanię czy wszystkie i czy także o chmurę („Bestiarium” zamiast „Potwory”). | Najgroźniejsza akcja wygląda jak sąsiednie. | Oddzielona, zwinięta „Strefa niebezpieczna”; dokładny zakres w dialogu. | wysoki | układ |
| 2 | „System kampanii” w menu prowadzi do „Ustawień” (zakładka „Karty”); w danych jest „System mechaniczny”; na zakładkach Testy i Walka żadna pozycja menu nie świeci (z kodu). | Trzy nazwy jednego pojęcia; utrata orientacji. | Zakładki Karty…Rozwój jako strona „System kampanii” podświetlana na każdej zakładce; jedna nazwa. | wysoki | spójność |
| 3 | Zakładki mieszają konto („Kampanie i dane”) z mechaniką aktywnej kampanii bez nazwy kampanii. | Można myśleć, że zmienia się wszystkie kampanie. | Napis „System kampanii: {nazwa}” nad zakładkami mechaniki; konto osobno. | średni | intuicyjność |
| 4 | „Eksportuj dane” / „Importuj dane” to paski na 1200 px bez opisu zakresu i formatu. | Wyglądają jak puste pola. | Zwykłe przyciski z jednym zdaniem opisu („Plik JSON z aktywną kampanią”). | średni | element UI |
| 5 | Wiersze kampanii: same ikony bez podpowiedzi; archiwizacja jednym kliknięciem; aktywna kampania w środku listy. | Archiwum łatwo pomylić z „pobierz”. | Podpowiedzi, aktywna na górze, „Cofnij” po archiwizacji. | niski | element UI |
| 6 | „Tryb aplikacji” (ustawienie urządzenia) jest pierwszy, z długim objaśnieniem. | Rzadka opcja na najlepszym miejscu. | Na dół do sekcji „To urządzenie”. | niski | układ |

### System kampanii: Karty / Testy / Walka / Stany / Waluta / Rozwój (`/settings?tab=…`)

| # | Problem | Dlaczego to źle / nieintuicyjne | Propozycja poprawki | Priorytet | Kategoria |
|---|---|---|---|---|---|
| 1 | Karty: role pól („Powiązania z narzędziami”) są na samym dole, po ok. dwóch ekranach. | Najważniejsza rzecz dla narzędzi (ADR 0003) najgłębiej. | Osobna podzakładka „Role pól” albo podsumowanie ról na górze. | wysoki | układ |
| 2 | Usuwanie bez potwierdzenia: rodzaj ataku, obrona, lokacja, stan, nominał, poziom; rodzaj testu ma potwierdzenie (z kodu). | Niespójne; utrata konfiguracji trackera walki. | Jeden wzorzec: potwierdzenie albo „Cofnij”. | wysoki | spójność |
| 3 | Każde pole ma 4 ikony; „˅” znaczy „Ustawienia pola”, „Ukryj pole” ma czerwony hover jak usuwanie. | „˅” wygląda jak rozwinięcie; nie wiadomo, czy ukrycie kasuje dane. | Zębatka dla ustawień; „Ukryj (można przywrócić)” z neutralnym hoverem. | średni | element UI |
| 4 | Przy „Pokazuj w trackerze” i „Odejmuj od obrażeń” drugie pole bez etykiety z tą samą wartością. | Nie wiadomo, że to nazwa wyświetlana. | Etykieta „Nazwa w trackerze”. | średni | tekst |
| 5 | Testy: nazwy stopni trudności na ok. 1000 px, liczba daleko po prawej; wybór domyślnego stopnia to radio bez etykiety; zaznaczenie w „Z czego można rzucać” zmienia napis w pole bez podpisu. | Trudno dopasować nazwę do liczby; ukryte zachowanie. | Zwarta tabela „Stopień \| Cel \| Domyślny”; nagłówek „Nazwa w teście”. | średni | układ |
| 6 | „+” przy „Nazwa nowego pola/sekcji/stanu…” ma placeholder jako nazwę; nieaktywny do wpisania tekstu. | Czytnik czyta „Nazwa nowego pola, przycisk”. | „Dodaj pole” z podpowiedzią „Enter dodaje”. | niski | dostępność |
| 7 | Różne szerokości zakładek (pełna, ok. 500, 580, 470 px); Waluta powtarza nagłówki w każdym wierszu; Rozwój opisuje kolumny zdaniem; „PD” bez objaśnienia. | Każda zakładka wygląda inaczej. | Jedna szerokość formularza i nagłówki kolumn raz nad listą; „PD (punkty doświadczenia)”. | niski | spójność |
| 8 | Walka: „Ustawienia → Karty” to zwykły tekst; przykład „Klasa pancerza” to termin konkretnego systemu. | Ślepa uliczka; niespójne z neutralnością. | Link do zakładki; przykłady „Pancerz”, „Unik”. | niski | tekst |

### Menu boczne (powłoka)

| # | Problem | Dlaczego to źle / nieintuicyjne | Propozycja poprawki | Priorytet | Kategoria |
|---|---|---|---|---|---|
| 1 | „Świat” ma 12 pozycji (z Plotkami i Sekretami), „Zapiski” tylko dwie; menu ma ok. 1125 px przy ok. 867 px widocznych. | „Zapiski” i „Kampania” poza ekranem na laptopie; Plotki i Sekrety to raczej zapiski. | Plotki i Sekrety do „Zapisków” albo „Przygotowania”; „Świat” domyślnie zwinięty. | średni | układ |
| 2 | Pinezka przypinania niewidoczna do najechania; „Przypięte” pojawia się dopiero po pierwszym przypięciu. | Funkcja praktycznie nieodkrywalna. | Pinezka lekko widoczna albo jednorazowa podpowiedź. | średni | intuicyjność |
| 3 | „Kampania” zwinięta na końcu; zębatka w górnym pasku prowadzi do innej zakładki tej samej strony. | Dwa wejścia o różnych nazwach do jednego miejsca. | Zębatka do konta, „System kampanii” do mechaniki. | niski | spójność |
| 4 | Grupa z aktywną stroną ma wyłączony nagłówek, strzałka znika. | Wygląda jak błąd. | Zostawić strzałkę i zwijanie, wyróżnić aktywną pozycję w nagłówku. | niski | element UI |
| 5 | Grafika herbowa w tle dolnej części menu leży pod pozycjami. | Obniża czytelność etykiet. | Grafika pod ostatnią grupą albo przyciemniona pod tekstem. | niski | dostępność |

### Górny pasek (powłoka)

| # | Problem | Dlaczego to źle / nieintuicyjne | Propozycja poprawki | Priorytet | Kategoria |
|---|---|---|---|---|---|
| 1 | Czerwona ikona „Wyloguj się” tuż obok zębatki wylogowuje jednym kliknięciem (też na telefonie). | Łatwo trafić w trakcie sesji. | Do menu konta albo z potwierdzeniem. | wysoki | element UI |
| 2 | „Poniedziałek, 1 Styczeń 2026”. | Wielka litera i mianownik; poprawnie „poniedziałek, 1 stycznia 2026”. | Forma dopełniacza miesiąca w kalendarzu; dni tygodnia małą literą. | średni | tekst |
| 3 | Przełącznik kampanii zmienia kampanię jednym wyborem i przeładowuje stronę; drobny tekst. | Przypadkowe przełączenie przerywa sesję. | Potwierdzenie albo „Wróć”; większy tekst. | niski | intuicyjność |
| 4 | „Zapisano” bez czasu; offline odróżnia głównie kolor. | Brak pewności, kiedy dane trafiły do chmury. | Podpowiedź „Zapisano w chmurze o 21:42”; wyraźne tło offline. | niski | element UI |
| 5 | Na telefonie brak daty w świecie; dolny pasek ma stałe 4 skróty niezależne od przypiętych; etykiety mogą się łamać (z kodu). | Przypinanie nie działa tam, gdzie najbardziej by pomogło. | Dolny pasek z przypiętych (do 4), krótkie etykiety („Walka”, „Kości”). | niski | mobile |

### Paleta poleceń ⌘K (powłoka)

| # | Problem | Dlaczego to źle / nieintuicyjne | Propozycja poprawki | Priorytet | Kategoria |
|---|---|---|---|---|---|
| 1 | „Szybkie akcje” (Nowy NPC, Nowy Potwor, Nowy Watek, Generuj lup) otwierają panel „Ten typ widoku nie jest jeszcze obsługiwany.” z podtytułem „quickAction”. | Martwe funkcje na pierwszym ekranie palety. | Podłączyć albo ukryć. | wysoki | intuicyjność |
| 2 | „Szukaj wszędzie…” przeszukuje tylko karty, przedmioty, wątki, szablony plotek i zapisane sklepy; brak notatek, sekretów, frakcji, sesji i przejść do stron (z kodu). | Etykieta obiecuje więcej; paleta nie zastępuje nawigacji. | Grupa „Przejdź do…” ze wszystkimi stronami; notatki, sekrety, frakcje. | wysoki | intuicyjność |
| 3 | Brak polskich znaków („przedmiotow”, „Nowy Potwor”, „Generuj lup”, „Pokaz wiecej”, „Podglad…”, „Nie znaleziono watku”); lista ma etykietę „Suggestions”. | Wygląda niedbale. | Poprawić teksty; etykieta listy „Wyniki”. | średni | tekst |
| 4 | „{n} wyniki” w jednej formie; „Pokaz wiecej →” to nieklikalny `div`. | „1 wyniki”, „5 wyniki”; element udaje akcję. | Wspólna odmiana; prawdziwy przycisk „Pokaż wszystkie”. | średni | tekst |
| 5 | Wynik otwiera okno podglądu, a wzmianki panel boczny; „Ostatnio otwierane” trzyma usunięte elementy. | Dwa różne podglądy; nieaktualne pozycje mylą. | Jeden wzorzec (panel boczny); czyścić nieistniejące. | średni | spójność |
| 6 | Ikony akcji to emoji (⚔️ przy „Nowy NPC”, 💀, 📌, 🎲). | Niespójne z ikonami liniowymi; miecze przy NPC mylą. | Ikony lucide jak w menu. | niski | spójność |

### Globalny panel boczny (powłoka)

| # | Problem | Dlaczego to źle / nieintuicyjne | Propozycja poprawki | Priorytet | Kategoria |
|---|---|---|---|---|---|
| 1 | Przycisk zamykania „X” wychodzi poza ekran (prawa krawędź 1726 px przy oknie 1710 px); pojedyncza warstwa dostaje `translateX(40px) scale(.96)`. | Główna kontrolka przycięta. | Ostatnia warstwa bez przesunięcia i skali; przesuwać tylko warstwy niżej. | wysoki | układ |
| 2 | „Pelny widok” nie ma akcji; „Historia” zawsze nieaktywna. | Kontrolki, które nic nie robią. | Podłączyć „Pełny widok” do strony obiektu; ukryć „Historię”. | wysoki | element UI |
| 3 | Podtytuł pokazuje surowy typ („quest”, „quickAction”); brak polskich znaków („Podglad”, „Wroc…”, „Otworz pelny widok”). | Żargon techniczny. | Polskie nazwy typów; poprawne znaki. | średni | tekst |
| 4 | Panel 420 px nachodzi na treść i górny pasek; brak `role="dialog"` i nazwy; fokus zostaje na `body`. | Z klawiatury trudno osiągalny; zasłania kontrolki. | Przesuwać treść albo pełny dialog z fokusem w nagłówku. | średni | dostępność |

### Strona 404 (`/nie-ma-takiej`)

| # | Problem | Dlaczego to źle / nieintuicyjne | Propozycja poprawki | Priorytet | Kategoria |
|---|---|---|---|---|---|
| 1 | „Wróć na stronę główną” to `<a href="/">` – poza bazą `/magnus-helper/`. | Na GitHub Pages wyprowadza z aplikacji i przeładowuje stronę. | `<Link to="/">` z routera. | wysoki | intuicyjność |
| 2 | Dwa nagłówki h1: „Magnus Helper” z ramki i „404”. | Myląca hierarchia. | Tytuł „Nie znaleziono strony”, „404” jako metka. | średni | dostępność |
| 3 | Nie widać błędnego adresu, brak wyszukiwania i propozycji. | Ślepa uliczka. | Ścieżka, „Szukaj (⌘K)” i 3–4 najczęstsze strony. | niski | intuicyjność |

### Panel gracza (`/player`)

| # | Problem | Dlaczego to źle / nieintuicyjne | Propozycja poprawki | Priorytet | Kategoria |
|---|---|---|---|---|---|
| 1 | Pusty stan „Poproś Mistrza gry o link zaproszenia…” bez pola do wklejenia linku. | Gracz z linkiem na innym urządzeniu nie ma jak dołączyć. | Pole „Wklej link zaproszenia” z „Dołącz”. | średni | intuicyjność |
| 2 | „Tryb MG” (korona) widzi każdy gracz (z kodu). | Gracz trafia w tworzenie kampanii. | Tylko dla właścicieli kampanii albo w menu. | średni | intuicyjność |
| 3 | Notatki gracza: pole tylko z placeholderem, bez informacji o zapisie; klucz zapisywany jako globalny może nie być na liście kluczy globalnych (z kodu, do sprawdzenia), więc notatki mogą nie trafiać do chmury. | Gracz może stracić notatki przy zmianie urządzenia. | Etykieta, „Zapisano”, informacja o zakresie zapisu albo synchronizacja. | średni | tekst |
| 4 | Wylogowanie to sama ikona bez podpowiedzi i potwierdzenia; czerwone „Opuść” tuż przy „Notatki”. | Ryzyko złego kliknięcia. | Podpowiedzi; „Opuść kampanię” w menu „⋯”. | niski | element UI |
| 5 | Panel ma płaskie tło bez powierzchni motywu, drobny nagłówek i mały pusty stan u góry. | Wygląda jak inna aplikacja. | Te same powierzchnie motywu; wyśrodkowany pusty stan. | niski | spójność |

**Wzorce wspólne (Zapiski i powłoka):** niespójne usuwanie bez „Cofnij”; brak polskich znaków i angielskie napisy w starszych komponentach powłoki (paleta, panel boczny); przyciski z samą ikoną bez podpowiedzi; ukryta edycja w miejscu; kontrolki rozciągnięte na całą szerokość obok wąskich formularzy; pomoc „?” tylko na 4 stronach; `div`/`span` udające przyciski.

**Nie sprawdzono:** wersja wąska (z kodu); skrót ⌘K nie otworzył palety w teście (otwierana kliknięciem w wyszukiwarkę); kontrast mierzony narzędziem; dialogi resetu, importu i usuwania kampanii, stan offline, okno ustawień Notatek, panel gracza z członkostwem (z kodu); przyciski zapisujące.

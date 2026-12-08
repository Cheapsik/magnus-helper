# System ruchu Magnus Helper

Ruch w aplikacji ma jedno zadanie: pokazać, co się właśnie zmieniło i skąd. Jest krótki, wygaszany na końcu i nigdy nie sprężynuje. Nie czeka się na niego: dane, fokus i zapis dzieją się od razu, a animacja jest tylko warstwą prezentacji.

Źródła: tokeny i klasy w `src/index.css` (sekcja „Motion” i `@layer components`), Tailwind w `tailwind.config.ts`, hooki w `src/hooks` i `src/components/motion`.

## Tokeny

| Token | Wartość | Tailwind | Do czego |
|---|---|---|---|
| `--dur-fast` | 110 ms | `duration-fast` | wyjścia, naciśnięcie, drobne hovery |
| `--dur` | 180 ms | `duration-standard` | domyślne wejście, zmiana stanu kontrolki |
| `--dur-medium` | 240 ms | `duration-medium` | dialogi, panel boczny, rozwijanie |
| `--dur-slow` | 320 ms | `duration-slow` | błysk odczytu (`motion-flash`) |
| `--dur-present` | 700 ms | `duration-present` | tylko ekran graczy: to, co MG właśnie pokazał |
| `--ease-out` | `cubic-bezier(0.2, 0.7, 0.2, 1)` | `ease-standard` | zmiany stanu |
| `--ease-enter` | `cubic-bezier(0.16, 1, 0.3, 1)` | `ease-enter` | wejścia |
| `--ease-exit` | `cubic-bezier(0.4, 0, 1, 1)` | `ease-exit` | wyjścia |

Zasady:
- W kodzie aplikacji nie wpisujemy liczb (`duration-200`, `300ms`). Liczby zostają tylko w komponentach shadcn w `src/components/ui`, których nie przepisujemy.
- Wyjście jest krótsze od wejścia. To, co znika z ekranu graczy, znika od razu.
- `ease-out` z Tailwinda to nie jest nasz token. Używamy `ease-standard`.

## Klasy

| Klasa | Co robi | Gdzie |
|---|---|---|
| `motion-pop` | menu, popover, select, tooltip rośnie od strony kotwicy | warstwy Radix |
| `motion-dialog` | wejście i wyjście panelu dialogu | `dialog`, `alert-dialog` |
| `motion-drawer-side`, `motion-drawer-sheet`, `drawer-push` | panel boczny, arkusz na telefonie, wypychanie treści | Global Drawer |
| `motion-fade` | tło pod dialogiem | warstwy Radix |
| `motion-reveal` | treść, która właśnie przyszła albo zastąpiła inną | panele zakładek, nowy kafelek, nowy wynik tabeli, nowy stan w walce |
| `motion-delta` | zmiana wartości: wchodzi, trwa 1,4 s, znika; właściciel usuwa element | `ResourceDelta` w walce |
| `motion-flash` | odczyt, który MG właśnie zmienił | runda, pozostałe rundy |
| `motion-collapse` | wysokość rozwijanej treści, przycinana tylko w ruchu | accordion, collapsible |
| `motion-present`, `motion-present-rise` | wejście na ekranie graczy | `PlayerScreenView` |

`reveal` przesuwa przez właściwość `translate`, a nie `transform`, więc nie gryzie się z `transform` od dnd-kit ani z przesunięciami poppera.

## Kiedy coś wchodzi

Wejście gra tylko to, co pojawiło się w wyniku działania na tej stronie. To, co było na ekranie przy wczytaniu, stoi.

| Narzędzie | Kiedy |
|---|---|
| `useArrivals(keys)` | lista: zwraca klucze, które doszły od ostatniego renderu. Pierwszy render i podmiana całej listy (inna walka, inna kampania) nie zwracają nic. |
| `useBooted()` + `<Entrance enabled>` | pojedynczy element, który może przyjść później (scena, materiał). Decyzja zapada przy montowaniu. Nowy `key` gra wejście jeszcze raz. |
| `useFlip(ref, order)` | przesunięcie elementów po zmianie kolejności (inicjatywa). Nie dotyka kolejności, kluczy ani fokusu. |
| `CrossfadeImage` | obraz na ekranie graczy: stary zostaje, dopóki nowy się nie wczyta. Szybkie A → B → A kończy na A. |

Klasę wejścia trzymamy w stanie od pierwszego renderu (`const [entered] = useState(arrived)`), bo zapis do pamięci powoduje drugi render od razu, a zdjęcie klasy ucięłoby animację. Tak robią `Tile` na Ekranie MG i `RollView` w tabelach losowych.

## Czego ruch nie robi

- Nie opóźnia zapisu, fokusu ani wyniku. Wynik rzutu jest liczony raz, przed animacją, i ten sam trafia do historii, kafelka i nakładki.
- Nie zależy od `animationend`. W kodzie nie ma ani jednego nasłuchu `animationend` czy `transitionend`. Elementy są zdejmowane przez właściciela (licznik albo zmiana stanu), więc przy wyłączonym ruchu nic nie wisi.
- Nie gra przy hydratacji ani przy pierwszym wejściu na stronę (sprawdzone na 10 stronach: 0 elementów z klasą wejścia po wczytaniu).
- Nie przewija ani nie przybliża widoku sam z siebie. Mapa relacji robi `fitView` tylko przy montowaniu i po „Auto-układzie”.

## Ograniczony ruch

`@media (prefers-reduced-motion: reduce)` w `src/index.css` zeruje wszystkie animacje, przejścia i płynne przewijanie. Kod, który steruje ruchem w JS, pyta `useReducedMotion()` / `prefersReducedMotion()`:
- `useFlip` nie przesuwa;
- Ekran MG przewija do nowego kafelka bez płynności;
- nakładka kości kończy od razu fazą `skipped` z tym samym wynikiem;
- `CrossfadeImage` podmienia obraz bez przenikania.

Pętle dekoracyjne (sztandar kroniki, `animate-pulse` przy niskim czasie timera i w zakładkach walki, ładowanie kości) są wyłączane tą samą regułą.

## Kości 3D

Nakładka (`DiceOverlay`, `DicePresentationProvider`) ma fazy `preparing` → `presenting` → `completed`, a także `skipped` i `failed`. Rzut jest rozstrzygnięty, zanim nakładka się pokaże. 3D tylko go odgrywa. Prezentowane są tylko rzuty jednego rodzaju kości, do 20 kości, a k100 jako jedna kość (`presentationNotation`). Każda porażka 3D (brak WebGL, tekstury, limit czasu) kończy się fazą `failed` z tym samym, zapisanym już wynikiem. Strona `/dice` i nakładka mają po jednym płótnie, a po wyjściu płótna nie zostają (test `session-flow`). Wersji DiceBox nie zmieniamy.

## Dodając ruch

1. Czy użytkownik musi zauważyć, że to się zmieniło? Jeśli nie, bez ruchu.
2. Użyj istniejącej klasy i tokenu. Nowy keyframe tylko wtedy, gdy żadna klasa nie pasuje, z tokenami czasu.
3. Wejście tylko dla tego, co przyszło (`useArrivals`, `Entrance`). Nic przy wczytaniu.
4. Nic nie czeka na koniec animacji.
5. Sprawdź z `reducedMotion: "reduce"` (domyślne w Playwright) i bez niego.

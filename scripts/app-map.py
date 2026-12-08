"""Mapa aplikacji: one Markdown note per tab (features, data, links both ways) plus an index.

The notes in docs/app-map are generated: edit this file, then run `npm run map`.
Every link is written once below (A wpływa na B) and appears on both notes.
The script fails when a sidebar entry has no note, so a new tab cannot be forgotten.
Notes are Obsidian-flavoured Markdown ([[links]], mermaid), readable anywhere.
"""
import os, re, sys, shutil, collections

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, sys.argv[1] if len(sys.argv) > 1 else "docs/app-map")
TABS = {}   # name -> dict

def tab(name, group, addr, summary, features, data, notes=None):
    TABS[name] = dict(group=group, addr=addr, summary=summary, features=features, data=data, notes=notes or [])

# ── Start i powłoka ──────────────────────────────────────────────────────────
tab("Start", "Start", "/", "Pulpit kampanii: co jest teraz ważne, zebrane z innych zakładek. Sam prawie nic nie przechowuje, pokazuje dane z całej kampanii.", [
    "Nagłówek kampanii z ryciną i chorągwią (przycisk **Wygląd** zmienia grafikę; wybór zapisuje się w kampanii).",
    "Pasek skrótów pod tytułem: Przegląd, Przygotowanie, Zapiski, Wątki, Powiązania, Kronika. To linki do innych stron, nie zakładki w miejscu.",
    "**Kolejna sesja**: nazwa najnowszej sesji z Notatek, ile punktów planu i sekretów ma przygotowanych, data w świecie gry; przycisk **Prowadź sesję** otwiera Ekran MG.",
    "**Plan sesji**: mocny początek, punkty planu (można dopisać punkt z tego miejsca) i lista sekretów do odkrycia z polami wyboru; zaznaczenie sekretu oznacza go jako ujawniony i zapisuje to w Kronice.",
    "**Status kampanii**: liczniki (sesje, aktywne wątki, bohaterowie…) i obecny rozdział fabuły.",
    "**NPC kampanii**, **Istotne lokacje** (pinezki z map), **Szybkie narzędzia** (skróty do Kości, Testów, Walki, Tabel, Map, Ekranu MG).",
    "Baner trwającej walki z przyciskiem **Następna tura**, gdy w trackerze toczy się walka.",
], dict(zapisuje=["wygląd kampanii (`rpg_campaign_art`)", "punkt dopisany do planu → plan sesji (`rpg_session_prep`)", "ujawnienie sekretu (`rpg_knowledge`/sekrety) + wpis w Kronice"],
        czyta=["sesje i notatki", "przygotowanie sesji", "sekrety", "wątki i układ tablicy", "karty NPC i bohaterów", "mapy (pinezki)", "kalendarz", "fabułę", "walki", "frakcje"]),
    ["„Punkty planu” pochodzą z [[Przygotowanie sesji]]. To co innego niż sceny z zakładki [[Scena]] (do 2026-12-06 nazywały się „Kluczowe sceny”, co myliło)."])

tab("Ekran MG", "Start", "/gm-screen", "Pulpit prowadzenia sesji z kafelków. Każdy kafelek to okienko na inną zakładkę; układ przeciąga się myszą.", [
    "Cztery strefy (lewa, środek, prawa, dół); kafelki przeciąga się za nagłówek między strefami, menu „⋯” kafelka: zmiana źródła, szerokość (dolna strefa), przeniesienie, usunięcie (z cofnięciem).",
    "**Dodaj kafelek** (19 rodzajów; nowy kafelek wchodzi, ekran przewija się do niego i dostaje fokus) i **Przywróć układ domyślny**.",
    "Kafelki: **Narracja** (aktywna scena, mocny początek, sekrety tej sesji), **Sceny** (lista scen z przełączaniem), **Drużyna** (zasób główny i obrony bohaterów), **Powiązane NPC** (w obu kliknięcie otwiera podgląd karty w panelu bocznym, bez wychodzenia z ekranu), **Losowy NPC**, **Efekty** (stany z walki), **Miejsca**, **Wątki**, **Szybkie narzędzia**, **Inicjatywa** (kolejka walki i Następna tura), **Koła postępu** (pełna obsługa kół), **Tabela losowa** (losowanie z wybranej tabeli), **Kości** (szybki rzut, zapisuje się w historii Rzutu kośćmi; z włączonymi kośćmi 3D w innych narzędziach pokazuje się na stole 3D), **Wpis kodeksu**, **Notatka MG**, **Scena**, **Data świata** (+1 dzień), **Ekran graczy** (sterowanie drugim oknem), **Timery**.",
], dict(zapisuje=["układ kafelków (`rpg_gm_screen_layout`)", "koła postępu (`rpg_clocks`) + wpis w Kronice", "data świata (+1 dzień)", "tura walki (Następna tura)", "stan ekranu graczy"],
        czyta=["praktycznie wszystko: karty, walki, sceny, przygotowanie, sekrety, wątki, mapy, tabele, timery, kodeks, kalendarz", "ustawienie kości 3D w innych narzędziach"]),
    ["Koła postępu nie mają własnej zakładki: adres `/clocks` przekierowuje tutaj. Zobacz [[Koła postępu]]."])

tab("Koła postępu", "Element (bez własnej zakładki)", "/clocks → /gm-screen", "Zegary postępu (np. „Pościg straży 4/6”). Obsługuje się je w kafelku na [[Ekran MG]].", [
    "Nazwa, liczba segmentów, opcjonalnie powiązany wątek; dodawanie i cofanie segmentu, edycja, kolejność, usuwanie z potwierdzeniem.",
    "Oznaczenie „widoczne dla graczy” pokazuje koło na ekranie graczy.",
    "Każda zmiana i zapełnienie koła trafia do Kroniki.",
], dict(zapisuje=["`rpg_clocks`", "wpis w Kronice"], czyta=["wątki (powiązany wątek)"]))

tab("Powłoka aplikacji", "Wszędzie", "—", "Elementy widoczne na każdej stronie: menu boczne, górny pasek, pasek na żywo, paleta poleceń i panel boczny.", [
    "**Menu boczne**: grupy Przy stole, Przygotowanie, Świat, Zapiski, Kampania; można przypinać pozycje (grupa „Przypięte”) i zmieniać szerokość.",
    "**Górny pasek**: wyszukiwarka ⌘K, stan synchronizacji z chmurą, data w świecie (z Kalendarza), przełącznik kampanii, ustawienia, wylogowanie.",
    "**Pasek na żywo** (na dole): runda i czyja tura w trwającej walce, aktywna scena, grający ambient i działające timery.",
    "Wskaźnik zapisu rozróżnia kopię lokalną, kolejkę, wysyłanie, potwierdzony zapis w chmurze oraz brak połączenia, błąd lub konflikt.",
    "**Paleta poleceń ⌘K**: szuka w kartach (bohaterowie, NPC, potwory), wątkach, przedmiotach, szablonach plotek i zapisanych sklepach; szybkie akcje: nowy NPC, nowy potwór, nowy wątek, generator łupu.",
    "**Panel boczny (szuflada)**: podgląd karty, przedmiotu lub wątku po kliknięciu wzmianki @ albo wyniku wyszukiwania, z przejściem do pełnego widoku.",
], dict(zapisuje=["szerokość i przypięcia menu (globalne)", "ostatnio otwierane w palecie"], czyta=["kalendarz", "walki", "sceny", "ambient", "timery", "karty, wątki, przedmioty, plotki, sklepy"]))

# ── Przy stole ───────────────────────────────────────────────────────────────
tab("Tracker walki", "Przy stole", "/combat", "Prowadzenie walki: kolejka inicjatywy, zasoby uczestników, stany, ataki. Kilka walk naraz w zakładkach.", [
    "Kilka równoległych walk (zakładki u góry): nowa walka (pusta albo z presetu), zmiana nazwy, oznaczenie jako zakończona, wznowienie, zamknięcie (z cofnięciem).",
    "Dodawanie uczestników: ręcznie, przeciągnięciem karty z panelu bocznego albo z innych zakładek (Dodaj do walki, Kreator spotkań).",
    "**Rzuć inicjatywę wszystkim**, **Następna tura** (klawisz N, wstecz Shift+N), licznik rund, ukrywanie poległych.",
    "Karta uczestnika: zasób główny (±, rana/leczenie), inne wartości, stany z Systemu kampanii (z licznikiem rund), notatki, oznaczenie wroga.",
    "**Panel ataku**: rodzaj ataku z Systemu kampanii rozstrzyga trafienie (test atakującego vs obrona), liczy obrażenia, odejmuje redukcję i lokację trafienia; bez rodzajów ataku zasób zmienia się ręcznie.",
    "**Stany całej walki** (teren, pogoda) z licznikiem rund.",
    "Panel boczny: **Presety** walk (zapis bieżącej walki, edycja) i **Ekran** (sterowanie ekranem graczy: otwórz okno, przerwa, materiał na ekranie, widoczność sekcji).",
    "Zakończenie walki zapisuje wpis w Kronice. ID aktywnego uczestnika zachowuje turę po zmianie inicjatywy.",
], dict(zapisuje=["walki (`rpg_combat_sessions`)", "presety walk", "stan ekranu graczy (z panelu Ekran)", "wpis w Kronice"],
        czyta=["karty bohaterów, NPC i potworów", "System kampanii: rodzaje ataku, obrony, lokacje, stany, role pól (inicjatywa, zasób)", "ustalenia bezpieczeństwa (podgląd ekranu)"]))

tab("Scena", "Przy stole", "/scena", "Sceny gotowe do rozegrania: opis, kto w niej jest, jakie wątki dotyczy i jaki dźwięk ma grać.", [
    "Lista scen, nowa scena, edycja i usuwanie.",
    "Scena ma opis atmosfery, przypisane NPC, powiązane wątki i warstwy ambientu, które mogą się włączyć przy aktywacji. Wspólne warstwy grają bez restartu, a wyłączne dla poprzedniej sceny wyciszają się.",
    "Aktywna scena pokazuje się w widoku sceny, na pasku na żywo i w kafelkach Ekranu MG.",
    "Szybkie akcje w aktywnej scenie (wybiera się je w edycji sceny): **Losuj plotkę** (z aktywnego szablonu w Plotkach, trafia do jego historii), **Generuj łup** (ta sama baza, rangi i monety co Generator łupu), **Rzut k100**, **Dodaj timer** (przejście do Timerów).",
], dict(zapisuje=["sceny i aktywna scena (`magnus_scenes`)", "odtwarzanie ambientu", "historia plotek"], czyta=["karty NPC", "wątki", "dźwięki z Ambientu", "szablony plotek", "baza przedmiotów i ustawienia łupu", "waluta"]))

tab("Rzut kośćmi", "Przy stole", "/dice", "Rzuty dowolną kością z opcjonalną animacją 3D.", [
    "Typ kości (k4–k100), ilość, modyfikator, przycisk Rzuć (Enter lub R), szybkie presety (1k100, 2k10+3…).",
    "Widok 3D na stole z ustawieniami (tekstura, materiał, dźwięki); bez 3D wynik pokazuje się od razu. Ustawienia widoku zawierają przełącznik kości 3D w innych narzędziach.",
    "Historia rzutów z tej sesji przeglądarki (ostatnie 50), czyszczenie.",
], dict(zapisuje=["historia rzutów (`rpg_dice_rolls`)", "ustawienia 3D"], czyta=[]),
    ["Rzuty z kafelka „Kości” na [[Ekran MG]] też trafiają do tej historii i, przy włączonym przełączniku, pokazują się na stole 3D."])

tab("Testy", "Przy stole", "/tests", "Rozstrzyganie testów według zasad zdefiniowanych w Systemie kampanii.", [
    "Wybór rodzaju testu (np. Test cechy).",
    "Wartość: z karty (Bohater/NPC/Potwór → karta → pole) albo wpisana ręcznie.",
    "Poziom trudności z drabiny trudności rodzaju testu, dodatkowy modyfikator, tryb rzutu (normalny, przewaga, utrudnienie).",
    "Podgląd stawki („1k20 + 0 ≥ 12”), rzut, wynik z marginesem, stopniami, krytykami lub pulą kości (zależnie od rodzaju testu).",
    "Po włączeniu kości 3D w innych narzędziach zgodny rzut może pojawić się na przenośnym stole obok wyniku testu.",
    "Historia ostatnich testów; każdy test zapisuje się też w Kronice.",
], dict(zapisuje=["historia testów (`rpg_test_history`)", "wpis w Kronice"], czyta=["System kampanii: rodzaje testów", "karty i ich pola"]))

tab("Timery", "Przy stole", "/timers", "Stopery i minutniki na czas przy stole.", [
    "Dodaj timer albo gotowy: Pochodnia 1 h, Odpoczynek 10 min, Narada graczy 5 min, Na decyzję 1 min.",
    "Każdy timer: nazwa, tryb Stoper/Minutnik, start, pauza, stop, reset i usuwanie. Komunikat końca minutnika działa na stronach MG, a dźwięk wymaga odblokowania audio przez przeglądarkę.",
], dict(zapisuje=["timery (`rpg_timers`)"], czyta=[]))

tab("Tabele losowe", "Przy stole", "/tables", "Własne tabele do losowania (zdarzenia, pogoda, imiona…) z warunkami zależnymi od stanu świata.", [
    "Lista tabel, nowa tabela, usuwanie, import z pliku JSON.",
    "Tabela: kość, wpisy (po jednym na linię, można wkleić zakresy „01-05 Wilki”), wagi, odwołania do innych tabel przez `[[Nazwa tabeli]]`.",
    "**Warunki**: tabela losuje się tylko, gdy np. koło postępu jest pełne lub ma ≥ N segmentów, reputacja frakcji spełnia próg, pora dnia, lokacja albo pora roku się zgadza.",
    "Ustawienie bieżącej pory dnia i lokacji (używane przez warunki).",
    "Losowanie z historią rzutów.",
], dict(zapisuje=["tabele (`rpg_random_tables`)", "historia losowań", "pora dnia i bieżąca lokacja"], czyta=["koła postępu", "frakcje i reputację", "kalendarz (pora roku)"]))

tab("Ambient", "Przy stole", "/ambient", "Biblioteka dźwięków tła i efektów.", [
    "Dźwięki w kategoriach; dodawanie własnego pliku (mp3, ogg, wav, m4a) albo linku YouTube / URL.",
    "Odtwarzanie dotknięciem, pętla, głośność każdego dźwięku i główna. Ręczne odtwarzanie pozostaje aktywne przy zmianie sceny.",
    "Kategorie: dodawanie, usuwanie (dźwięki trafiają do „Bez kategorii”).",
], dict(zapisuje=["dźwięki i kategorie (pliki w pamięci przeglądarki `magnus_audio`)", "konfiguracja i głośność"], czyta=[]),
    ["Pliki dźwiękowe są przechowywane lokalnie i mogą się synchronizować z kampanią. Bez dostępnej kopii pojawia się informacja o niedostępnym pliku."])

tab("Ekran graczy", "Okno dla graczy", "/player-screen", "Drugie okno (np. na telewizorze) bez elementów MG. Steruje się nim z innych zakładek.", [
    "Pokazuje: kolejkę inicjatywy, materiał (tekst lub obraz), mapę, widoczne koła postępu, ustalenia bezpieczeństwa (granice i zasłony), ekran przerwy „Wracamy za chwilę”, karty bohaterów, notatki udostępnione przez graczy, rzut kośćmi dla graczy.",
    "Tryb pełnoekranowy.",
    "Rzuty graczy z tego okna zapisują się w Kronice.",
], dict(zapisuje=["notatki graczy", "wpis w Kronice (rzuty graczy)"], czyta=["stan ekranu graczy (`rpg_player_screen`)", "walki", "koła postępu", "bezpieczeństwo", "karty bohaterów", "widoczność sekcji"]),
    ["Sterowanie jest w panelu „Ekran” w [[Tracker walki]] i w kafelku „Ekran graczy” na [[Ekran MG]]; nie ma go w menu bocznym."])

# ── Przygotowanie ────────────────────────────────────────────────────────────
tab("Przygotowanie sesji", "Przygotowanie", "/prep", "Plan najbliższej sesji i struktura fabuły kampanii.", [
    "Zakładka **Ta sesja**: wybór sesji (z Notatek), mocny początek, punkty planu (dodawanie, kolejność przeciąganiem, usuwanie), sekrety i tropy na tę sesję (wybór z nieujawnionych, dodanie nowego z wzmianką @, odłożenie na później, oznaczenie jako ujawniony → Kronika).",
    "Zakładka **Fabuła** (dawne `/narrative`): akty i sceny, wyjścia ze scen, warunki wejścia, podjęte decyzje, reguły „decyzja zmienia scenę”, ścieżka drużyny i podgląd przebiegu fabuły.",
], dict(zapisuje=["przygotowanie sesji (`rpg_session_prep`)", "sekrety i ich ujawnienie", "struktura i stan fabuły (`rpg_narrative_*`)", "wpis w Kronice"],
        czyta=["sesje z Notatek", "sekrety", "karty NPC i wątki (do wzmianek)"]))

tab("Kreator spotkań", "Przygotowanie", "/encounters", "Składanie i ocena starcia przed walką.", [
    "Wybór drużyny (bohaterowie) i przeciwników (potwory, NPC) z liczbą sztuk.",
    "Ocena spotkania: suma zasobu głównego (PŻ), średni atak, akcje wrogów do drużyny.",
    "Zapis spotkania jako presetu, lista zapisanych, usuwanie.",
    "**Rozpocznij walkę** tworzy nową walkę w trackerze z tymi uczestnikami.",
    "Szkic spotkania zapamiętuje się między wizytami.",
], dict(zapisuje=["presety spotkań (`rpg_encounter_presets`)", "szkic spotkania", "nowa walka (`rpg_combat_sessions`)"], czyta=["karty", "role pól z Systemu kampanii (zasób, atak)"]))

tab("Wątki", "Przygotowanie", "/quests", "Tablica wątków fabularnych (kanban).", [
    "Kolumny (np. Gorące, Uśpione, Zamknięte) i typy wątków (np. Społeczny, Zagrożenie) z kolorami, konfigurowalne w „Układ i kolory”.",
    "Nowy wątek: typ, tytuł, kolumna startowa, notatki z wzmiankami @.",
    "Karta wątku: przeciąganie między kolumnami, zwijanie, notatki, powiązane NPC, powiązane wątki, usuwanie (z cofnięciem).",
], dict(zapisuje=["wątki (`rpg_quests`)", "układ tablicy (`rpg_quests_layout`)"], czyta=["karty NPC (powiązania i wzmianki)", "przedmioty i inne byty (wzmianki @)"]))

tab("Generator łupu", "Przygotowanie", "/loot", "Baza przedmiotów kampanii i losowanie łupu.", [
    "Generator: liczba i ranga przedmiotów, monety w walucie kampanii, wynik do przejrzenia, **Dodaj do ekwipunku drużyny**.",
    "Rangi przedmiotów (dodawanie, usuwanie z potwierdzeniem).",
    "Baza przedmiotów: dodawanie, edycja (nazwa, typ, ranga, cena, cechy jako plakietki), usuwanie, filtrowanie, import z pliku JSON.",
], dict(zapisuje=["baza przedmiotów (`rpg_items_db`)", "ustawienia łupu (`rpg_loot_settings`)", "ekwipunek drużyny"], czyta=["waluta z Systemu kampanii"]))

tab("Generator podziemi", "Przygotowanie", "/dungeon", "Proceduralne mapy podziemi.", [
    "Ustawienia: ziarno (z losowaniem), liczba pięter, układ, numeracja pomieszczeń i schodów, wyposażenie.",
    "Podgląd pięter i mapa na pełnym ekranie.",
], dict(zapisuje=["ustawienia generatora (`rpg_dungeon_generator`)"], czyta=[]),
    ["Działa samodzielnie, z niczym się nie łączy."])

tab("Materiały dla graczy", "Przygotowanie", "/materials", "Udostępnianie kampanii graczom przez chmurę: zaproszenia i materiały.", [
    "Wymaga zalogowania. **Udostępnij kampanię graczom**: link zaproszenia, nowy link (stary przestaje działać), lista graczy, usuwanie gracza.",
    "Materiały (tekst do określonej długości lub obraz): dodawanie, edycja, usuwanie, udostępnianie i ukrywanie, **Pokaż teraz**, podgląd z przewijaniem strzałkami.",
], dict(zapisuje=["materiały, zaproszenia i członkowie (chmura)"], czyta=["konto i kampania"]))

tab("Baza wiedzy", "Zapiski", "/codex", "Własne ściągi i spis umiejętności oraz zdolności.", [
    "Zakładka **Kodeks**: wpisy (tytuł, treść z wzmiankami @), kategorie, przypinanie, edycja, usuwanie z potwierdzeniem.",
    "Zakładka **Zdolności**: umiejętności i zdolności z wyszukiwarką, dodawanie, edycja, usuwanie.",
], dict(zapisuje=["wpisy kodeksu i przypięcia", "spis zdolności (`rpg_kodeks_abilities`)"], czyta=["karty (wzmianki @)"]),
    ["W menu (grupa Zapiski) pojawia się, gdy ma choć jeden wpis albo zdolność. Pusta jest dostępna z wzmianek, kafelka „Wpis kodeksu” na [[Ekran MG]] i pod adresem."])

tab("Bezpieczeństwo", "Kampania", "/safety", "Ustalenia bezpieczeństwa przy stole (granice, zasłony, przerwa).", [
    "**Granice** (treści, które nigdy się nie pojawiają) i **Zasłony** (dzieją się poza kadrem): listy wpisów.",
    "Notatki do ustaleń, data ostatniego przeglądu, tematy na sesję zero.",
    "**Otwórz ekran graczy**, **Pokaż ustalenia na ekranie graczy**, przerwa (karta X) na ekranie graczy.",
    "Opcja zapisu przerw w Kronice (bez szczegółów).",
], dict(zapisuje=["ustalenia (`rpg_safety`)", "stan ekranu graczy", "wpis w Kronice (przerwa)"], czyta=[]))

# ── Świat ────────────────────────────────────────────────────────────────────
CARDS = [
    "Lista kart jako tabela z filtrami i kolumnami; grupy kart (tworzenie, przenoszenie kart, usuwanie grupy bez kart).",
    "Nowa karta, **Losuj** (wypełnia pola mające regułę losowania), edycja: portret, nazwa, notatki i pola według struktury z Systemu kampanii (liczby, tekst, notacja kości z rzutem, tabele, tory…).",
    "**Oś wzmianek**: gdzie kartę wspomniano przez @ w notatkach, wątkach i kodeksie.",
    "**Dodaj do walki** (dopisuje kartę do trwającej walki), usuwanie karty.",
]
tab("Bohaterowie", "Świat", "/heroes", "Karty postaci graczy. Struktura karty pochodzi z Systemu kampanii.", CARDS + [
    "Panel **PD**: przyznawanie punktów doświadczenia bohaterowi lub całej drużynie i potwierdzanie awansu według progów z Systemu kampanii → Rozwój.",
], dict(zapisuje=["karty bohaterów (`rpg_cards_hero`)", "PD (`rpg_card_xp`)", "uczestnicy walki"], czyta=["System kampanii: struktura kart, role pól, progi rozwoju", "wzmianki z notatek, wątków, kodeksu"]))
tab("NPC", "Świat", "/npcs", "Karty postaci niezależnych. Działa jak [[Bohaterowie]], bez PD.", CARDS,
    dict(zapisuje=["karty NPC (`rpg_cards_npc`)", "uczestnicy walki"], czyta=["System kampanii: struktura kart, role pól", "wzmianki z notatek, wątków, kodeksu"]))
tab("Potwory", "Świat", "/monsters", "Bestiariusz kampanii. Działa jak [[Bohaterowie]], bez PD.", CARDS,
    dict(zapisuje=["karty potworów (`rpg_cards_monster`)", "uczestnicy walki"], czyta=["System kampanii: struktura kart, role pól", "wzmianki z notatek, wątków, kodeksu"]))

tab("Ekwipunek", "Świat", "/inventory", "Wspólny ekwipunek drużyny.", [
    "Kategorie: Wszystko, Broń, Zużywalne, Wyposażenie, Pieniądze.",
    "Dodawanie przedmiotu (nazwa, kategoria), zmiana ilości ±1, przekreślenie przedmiotu z ilością 0 i oznaczenie kończących się zapasów.",
], dict(zapisuje=["ekwipunek (`rpg_inventory`)"], czyta=[]))

tab("Sklep", "Świat", "/shop", "Generowanie oferty sklepu z bazy przedmiotów.", [
    "Typ sklepu (zarządzanie typami: jakie typy przedmiotów sprzedaje) i poziom zamożności (biedny, przeciętny, bogaty).",
    "Wylosowana oferta: edycja cen, dodanie pozycji z bazy, dodanie ręczne; ceny w walucie kampanii.",
    "**Zapisz sklep** do historii; historia sklepów (przeglądanie, usuwanie).",
], dict(zapisuje=["konfiguracja sklepów (`rpg_shop_config`)", "historia sklepów (`rpg_shop_history`)", "szkic oferty"], czyta=["baza przedmiotów", "waluta z Systemu kampanii"]))

tab("Frakcje", "Świat", "/factions", "Organizacje i ich stosunek do drużyny.", [
    "Frakcja: nazwa, opis, członkowie (karty NPC), powiązane koło postępu, usuwanie (z potwierdzeniem).",
    "Reputacja: zmiana o wartość z powodem, historia zmian; każda zmiana trafia do Kroniki.",
    "Drabina reputacji (nazwane progi) i efekty progów (np. „kupcy dają 10% zniżki”).",
    "Graf relacji między frakcjami ze współczynnikiem przenoszenia reputacji.",
], dict(zapisuje=["frakcje (`rpg_factions`)", "drabina reputacji", "relacje i progi efektów", "wpis w Kronice"], czyta=["karty NPC", "koła postępu"]))

tab("Mapa relacji", "Świat", "/relations", "Graf postaci i relacji między nimi.", [
    "Pula postaci (z kart) z wyszukiwarką; dodawanie postaci na graf.",
    "Relacje między postaciami (typ, własna nazwa, edycja, usuwanie), szybkie dodawanie relacji z węzła.",
    "Panel szczegółów postaci: opis, relacje, notatki MG, tagi, historia.",
    "Sesje: zapisywanie stanu grafu na sesję, podgląd dawnej sesji, znaczniki NEW, oś czasu zmian.",
    "Filtry, legenda, automatyczne układanie, ukrywanie paneli.",
], dict(zapisuje=["graf relacji (`magnus_relations_map`)"], czyta=["karty bohaterów, NPC i potworów"]),
    ["Ma własne dane: relacje stąd nie wpływają na inne zakładki."])

tab("Mapy", "Świat", "/maps", "Mapy świata z pinezkami.", [
    "Wgrywanie map (png, jpg, webp, gif), zmiana nazwy, usuwanie razem z pinezkami.",
    "Pinezki: etykieta, kolor, ikona, opis, **powiązania** z kartami, wątkami i frakcjami.",
    "Przybliżanie i przesuwanie.",
    "**Pokaż mapę na lokalnym ekranie graczy** i zdejmowanie jej.",
    "**Udostępnij mapę graczom (chmura)**: wymaga zalogowania (przez Materiały).",
], dict(zapisuje=["mapy i pinezki (`rpg_maps`, obrazy w pamięci przeglądarki)", "stan ekranu graczy", "udostępnienie w chmurze"], czyta=["karty, wątki, frakcje (powiązania pinezek)"]))

tab("Podróże", "Świat", "/travel", "Planowanie i rozgrywanie podróży dzień po dniu.", [
    "Podróż: nazwa, etapy (skąd, dokąd, dni), zapasy z dziennym zużyciem (racje, woda, pasza).",
    "Losowanie każdego dnia: tabela zdarzeń i tabela pogody (także inna w wybranych miesiącach).",
    "**Kolejny dzień podróży**: przesuwa kalendarz kampanii o dzień, zużywa zapasy, losuje pogodę i zdarzenie, zapisuje dzień w dzienniku podróży i w Kronice.",
    "Reset podróży (zapasy i kalendarz się nie cofają), usuwanie.",
], dict(zapisuje=["podróże (`rpg_journeys`)", "data świata", "wpis w Kronice"], czyta=["tabele losowe", "kalendarz", "warunki tabel (koła, frakcje, pora dnia)"]))

tab("Kalendarz", "Świat", "/calendar", "Czas w świecie gry.", [
    "Własny kalendarz: rok początkowy, miesiące, dni tygodnia, księżyce z fazami (albo kalendarz rzeczywisty).",
    "„Dziś w świecie”, **+1 dzień**, **Ustaw datę**; każda zmiana daty trafia do Kroniki.",
    "Siatka miesiąca (nawigacja klawiaturą), wydarzenia na dni (tytuł, opis z wzmiankami @), nadchodzące i minione.",
], dict(zapisuje=["kalendarz i wydarzenia (`rpg_calendar`)", "wpis w Kronice"], czyta=["karty i inne byty (wzmianki @)"]))

tab("Plotki", "Świat", "/rumors", "Generator plotek złożonych z segmentów.", [
    "Szablony plotek; szablon ma segmenty (np. „Kto”, „Co zrobił”), a segment listę wpisów.",
    "Losowanie plotki z jednego wpisu każdego segmentu; tryb edycji szablonu.",
], dict(zapisuje=["szablony (`rpg_rumors_config`)"], czyta=[]))

tab("Sekrety", "Świat", "/secrets", "Rzeczy, których gracze jeszcze nie wiedzą, i kto co już wie.", [
    "Sekret: nazwa, kategoria, pełny tekst, warunki odkrycia, powiązane NPC (z kart), powiązane wątki (z tablicy Wątków, z linkiem), miejsca (wolny tekst); edycja, usuwanie (z cofnięciem).",
    "**Tablica wiedzy**: bohaterowie × sekrety; zaznaczenie, że bohater coś odkrył, zapisuje wpis w Kronice.",
    "**Pokaż graczom**: treść sekretu na ekranie graczy (z potwierdzeniem).",
], dict(zapisuje=["sekrety (`rpg_secrets`)", "wiedza bohaterów (`rpg_knowledge`)", "stan ekranu graczy", "wpis w Kronice"], czyta=["karty bohaterów i NPC", "wątki"]))

# ── Zapiski ──────────────────────────────────────────────────────────────────
tab("Notatki", "Zapiski", "/notes", "Notatki z sesji i lista sesji kampanii. Tutaj ustawia się **aktywną sesję**.", [
    "Sesje: wybór aktywnej sesji, nowa sesja, zmiana nazwy, usuwanie (z przeniesieniem notatek do innej sesji albo ustawieniem ich jako globalne).",
    "Szybka notatka do bieżącej sesji (Enter zapisuje).",
    "Notatka: tytuł, treść z formatowaniem i wzmiankami @, kategoria, szablony notatek; edycja, usuwanie, porzucenie zmian z pytaniem.",
    "Filtry: zakres (ta sesja, wszystkie, globalne), kategoria; własne kategorie i szablony.",
], dict(zapisuje=["notatki (`rpg_session_notes`)", "lista sesji i aktywna sesja (`rpg_notes_session_catalog`)", "kategorie i szablony"], czyta=["karty, wątki, przedmioty (wzmianki @)"]),
    ["Aktywna sesja jest wspólna dla całej kampanii: każdy wpis w [[Kronika]] (z testów, walki, kół, podróży…) przypisuje się do niej."])

tab("Kronika", "Zapiski", "/chronicle", "Przebieg kampanii sesja po sesji, złożony z wpisów innych zakładek.", [
    "Oś zdarzeń każdej sesji: testy, walki, koła postępu, frakcje, podróże, zmiany daty, ujawnione sekrety, przerwy, rzuty graczy.",
    "Notatki z danej sesji, przebieg fabuły i decyzje, ujawnione sekrety.",
    "Własne podsumowanie sesji (z wzmiankami @).",
    "Układ kroniki (np. według rodzaju), kopiowanie kroniki sesji do schowka.",
], dict(zapisuje=["podsumowania sesji (`rpg_chronicle_summaries`)"], czyta=["zdarzenia (`rpg_chronicle_events`)", "notatki i sesje", "fabuła", "sekrety i wiedza", "frakcje", "wątki"]),
    ["Kronika sama prawie nic nie tworzy: to wynik działania innych zakładek."])

# ── Kampania ─────────────────────────────────────────────────────────────────
tab("System kampanii", "Kampania", "/settings?tab=karty", "Zasady kampanii jako dane. Od tej zakładki zależą karty, testy, walka, waluta i rozwój.", [
    "**Karty**: struktura kart bohaterów, NPC i potworów (sekcje, pola, typy pól, ukrywanie i miękkie usuwanie pól, podgląd) oraz **role pól** (inicjatywa, zasób główny aktualny/maks., obrony, redukcja obrażeń, pola pokazywane na listach i w trackerze).",
    "**Testy**: rodzaje testów (kości, porównanie, drabina trudności, stopnie sukcesu, krytyki, pule kości, kość specjalna, przedziały wyników).",
    "**Walka**: rodzaje ataku (test atakującego, rozstrzygnięcie, obrażenia, redukcja), obrony, lokacje trafień.",
    "**Stany**: nazwane efekty dla walki i kart.",
    "**Waluta**: nominały od najmniejszego.",
    "**Rozwój**: progi PD dla poziomów.",
], dict(zapisuje=["System kampanii (`rpg_campaign_system`)", "konfiguracja rozwoju (`rpg_progression_config`)"], czyta=[]))

tab("Ustawienia", "Kampania", "/settings", "Zakładka **Kampanie i dane** w ustawieniach.", [
    "Lista kampanii: przełączanie, zmiana nazwy, archiwum i przywracanie, usuwanie (opcjonalnie razem z danymi udostępnionymi graczom w chmurze).",
    "Nowa kampania: kreator (pusta albo kopia systemu z innej kampanii).",
    "Dane: eksport i import danych, eksport i import samego systemu, pełny reset (z wpisaniem RESET).",
], dict(zapisuje=["rejestr kampanii", "wszystko przy imporcie lub resecie"], czyta=["wszystko przy eksporcie"]),
    ["Każda kampania ma osobne dane; przełączenie kampanii przeładowuje aplikację."])

tab("Panel gracza", "Aplikacja gracza", "/player", "Osobna część aplikacji dla graczy (po zaproszeniu).", [
    "Dołączenie przez link `/join/…`, podanie imienia widocznego dla MG.",
    "Lista kampanii gracza, materiały udostępnione przez MG (z powiadomieniem o nowych), udostępnione mapy.",
    "Prywatne notatki gracza (tylko na tym urządzeniu), opuszczenie kampanii.",
], dict(zapisuje=["członkostwo (chmura)", "notatki gracza (lokalnie)"], czyta=["materiały i mapy z chmury"]))

# ── Links: A → B means "A wpływa na B" ───────────────────────────────────────
L = []
def link(a, b, how): L.append((a, b, how))

for k in ["Bohaterowie", "NPC", "Potwory"]:
    link("System kampanii", k, "struktura karty (sekcje i pola) i role pól")
link("System kampanii", "Testy", "rodzaje testów i drabiny trudności; bez nich Testy nie działają")
link("System kampanii", "Tracker walki", "rodzaje ataku, obrony, lokacje trafień, stany, role inicjatywy i zasobu")
link("System kampanii", "Kreator spotkań", "role pól (zasób główny, atak) do oceny spotkania")
link("System kampanii", "Generator łupu", "waluta (monety w łupie)")
link("System kampanii", "Sklep", "waluta (ceny)")
link("System kampanii", "Ekran MG", "role pól w kafelku Drużyna (zasób, obrony)")
link("System kampanii", "Bohaterowie", "progi PD z Rozwoju")

for k in ["Bohaterowie", "NPC", "Potwory"]:
    link(k, "Tracker walki", "karty jako uczestnicy walki (Dodaj do walki, przeciąganie)")
    link(k, "Testy", "wartości pól jako źródło testu")
    link(k, "Mapa relacji", "postacie na grafie")
link("Bohaterowie", "Kreator spotkań", "drużyna")
link("Potwory", "Kreator spotkań", "przeciwnicy")
link("NPC", "Kreator spotkań", "przeciwnicy")
link("Bohaterowie", "Sekrety", "wiersze tablicy wiedzy")
link("Bohaterowie", "Ekran MG", "kafelek Drużyna")
link("Bohaterowie", "Ekran graczy", "karty bohaterów widoczne dla graczy")
link("NPC", "Scena", "NPC przypisane do sceny")
link("NPC", "Wątki", "NPC powiązani z wątkiem")
link("NPC", "Frakcje", "członkowie frakcji")
link("NPC", "Sekrety", "powiązane postacie")
link("NPC", "Mapy", "powiązania pinezek")
link("NPC", "Ekran MG", "kafelki Powiązane NPC i Losowy NPC")
link("NPC", "Start", "NPC kampanii")

link("Notatki", "Kronika", "notatki i sesje; aktywna sesja grupuje wszystkie wpisy kroniki")
link("Notatki", "Przygotowanie sesji", "lista sesji do zaplanowania")
link("Notatki", "Start", "karta Kolejna sesja")
for k in ["Bohaterowie", "NPC", "Potwory"]:
    link("Notatki", k, "wzmianki @ na osi wzmianek karty")
    link("Wątki", k, "wzmianki @ na osi wzmianek karty")
    link("Baza wiedzy", k, "wzmianki @ na osi wzmianek karty")

for src, how in [("Testy", "każdy test"), ("Tracker walki", "zakończenie walki"), ("Koła postępu", "zmiana i zapełnienie koła"),
                 ("Frakcje", "zmiana reputacji"), ("Podróże", "każdy dzień podróży"), ("Kalendarz", "zmiana daty"),
                 ("Sekrety", "bohater odkrywa sekret"), ("Przygotowanie sesji", "ujawnienie sekretu, decyzje fabularne"),
                 ("Start", "ujawnienie sekretu z planu sesji"), ("Bezpieczeństwo", "przerwa (karta X), jeśli włączone"),
                 ("Ekran graczy", "rzuty graczy")]:
    link(src, "Kronika", how)

link("Kalendarz", "Powłoka aplikacji", "data w górnym pasku")
link("Kalendarz", "Ekran MG", "kafelek Data świata")
link("Kalendarz", "Tabele losowe", "pora roku w warunkach")
link("Kalendarz", "Podróże", "miesiąc decyduje o tabeli pogody")
link("Kalendarz", "Start", "data przy kolejnej sesji")
link("Ekran MG", "Kalendarz", "+1 dzień z kafelka Data świata")
link("Podróże", "Kalendarz", "każdy dzień podróży przesuwa datę")

link("Ekran MG", "Tracker walki", "Następna tura z kafelka Inicjatywa")
link("Ekran MG", "Ekran graczy", "sterowanie z kafelka Ekran graczy")
link("Ekran MG", "Koła postępu", "obsługa kół (kafelek)")
link("Tracker walki", "Ekran MG", "kafelki Inicjatywa i Efekty")
link("Tracker walki", "Ekran graczy", "kolejka inicjatywy; panel Ekran steruje oknem")
link("Tracker walki", "Start", "baner trwającej walki")
link("Tracker walki", "Powłoka aplikacji", "pasek na żywo: runda i tura")
link("Kreator spotkań", "Tracker walki", "Rozpocznij walkę tworzy walkę")

link("Tabele losowe", "Ekran MG", "kafelek Tabela losowa")
link("Tabele losowe", "Podróże", "tabele zdarzeń i pogody")
link("Koła postępu", "Tabele losowe", "warunek „koło pełne / ≥ N segmentów”")
link("Koła postępu", "Ekran graczy", "koła oznaczone jako widoczne")
link("Wątki", "Koła postępu", "powiązany wątek koła")
link("Frakcje", "Tabele losowe", "warunek reputacji")
link("Koła postępu", "Frakcje", "koło powiązane z frakcją")
link("Frakcje", "Mapy", "powiązania pinezek")
link("Frakcje", "Kronika", "frakcje w podsumowaniu")

link("Wątki", "Start", "aktywne wątki w statusie")
link("Wątki", "Ekran MG", "kafelek Wątki")
link("Wątki", "Scena", "wątki powiązane ze sceną")
link("Wątki", "Mapy", "powiązania pinezek")
link("Wątki", "Powłoka aplikacji", "wyszukiwanie ⌘K i panel boczny")
link("Wątki", "Sekrety", "powiązane wątki sekretu")
link("Plotki", "Scena", "szybka akcja Losuj plotkę")
link("Generator łupu", "Scena", "szybka akcja Generuj łup")
link("Scena", "Plotki", "wylosowana plotka trafia do historii szablonu")
link("Scena", "Timery", "szybka akcja Dodaj timer")
link("Ekran MG", "Rzut kośćmi", "rzuty z kafelka Kości w historii")
link("System kampanii", "Scena", "waluta monet w szybkim łupie")

link("Generator łupu", "Ekwipunek", "Dodaj do ekwipunku drużyny")
link("Generator łupu", "Sklep", "baza przedmiotów jako źródło oferty")
link("Generator łupu", "Powłoka aplikacji", "przedmioty w wyszukiwaniu ⌘K i panelu bocznym")
link("Sklep", "Powłoka aplikacji", "zapisane sklepy w wyszukiwaniu ⌘K")
link("Plotki", "Powłoka aplikacji", "szablony w wyszukiwaniu ⌘K")
for k in ["Bohaterowie", "NPC", "Potwory"]:
    link(k, "Powłoka aplikacji", "wyszukiwanie ⌘K i podgląd w panelu bocznym")

link("Sekrety", "Przygotowanie sesji", "nieujawnione sekrety do wyboru na sesję")
link("Sekrety", "Start", "sekrety do odkrycia w planie sesji")
link("Sekrety", "Ekran MG", "sekrety tej sesji w kafelku Narracja")
link("Sekrety", "Ekran graczy", "Pokaż graczom")
link("Sekrety", "Kronika", "ujawnione sekrety")
link("Przygotowanie sesji", "Start", "plan sesji: mocny początek, sceny, sekrety, obecny rozdział")
link("Przygotowanie sesji", "Ekran MG", "kafelek Narracja: mocny początek i sekrety")
link("Przygotowanie sesji", "Sekrety", "ujawnienie i dodawanie sekretów")
link("Przygotowanie sesji", "Kronika", "przebieg fabuły")
link("Start", "Przygotowanie sesji", "Dodaj scenę dopisuje do planu")
link("Start", "Sekrety", "zaznaczenie ujawnia sekret")

link("Scena", "Ambient", "aktywacja sceny włącza jej warstwy i wycisza resztę")
link("Scena", "Ekran MG", "kafelki Scena i Narracja (aktywna scena)")
link("Scena", "Powłoka aplikacji", "aktywna scena na pasku na żywo")
link("Ambient", "Scena", "dźwięki do wyboru jako warstwy sceny")
link("Ambient", "Powłoka aplikacji", "grający ambient na pasku na żywo")

link("Mapy", "Ekran graczy", "Pokaż mapę na lokalnym ekranie graczy")
link("Mapy", "Panel gracza", "mapy udostępnione w chmurze")
link("Mapy", "Start", "Istotne lokacje (pinezki)")
link("Mapy", "Ekran MG", "kafelek Miejsca")
link("Materiały dla graczy", "Panel gracza", "zaproszenia, członkowie, materiały")
link("Materiały dla graczy", "Mapy", "logowanie potrzebne do udostępniania map")
link("Bezpieczeństwo", "Ekran graczy", "ustalenia i ekran przerwy")
link("Bezpieczeństwo", "Tracker walki", "podgląd ekranu graczy w panelu Ekran")
link("Timery", "Ekran MG", "kafelek Timery")
link("Baza wiedzy", "Ekran MG", "kafelek Wpis kodeksu")
link("Ustawienia", "System kampanii", "nowa kampania kopiuje system z szablonu lub innej kampanii; import systemu")

# ── Checks ───────────────────────────────────────────────────────────────────
layout = open(os.path.join(ROOT, "src/components/Layout.tsx")).read()
menu = set(re.findall(r'\{ path: (?:"([^"]+)"|CODEX_PATH)', layout)) - {""}
menu |= {"/codex"} if "CODEX_PATH" in layout else set()
documented = {t["addr"].split(" ")[0] for t in TABS.values()}
undocumented = sorted(p for p in menu if p not in documented)
if undocumented:
    sys.exit(f"Brak notatki dla pozycji menu: {', '.join(undocumented)}. Dodaj tab(...) w scripts/app-map.py.")

# ── Write ────────────────────────────────────────────────────────────────────
shutil.rmtree(OUT, ignore_errors=True)
missing = {x for a, b, _ in L for x in (a, b)} - set(TABS)
assert not missing, missing
out_l, in_l = collections.defaultdict(list), collections.defaultdict(list)
for a, b, how in L:
    out_l[a].append((b, how)); in_l[b].append((a, how))

GROUPS = ["Start", "Przy stole", "Przygotowanie", "Świat", "Zapiski", "Kampania", "Okno dla graczy", "Aplikacja gracza",
          "Element (bez własnej zakładki)", "Brak w menu", "Wszędzie"]
slug = lambda g: g.lower().replace(" ", "-").replace("(", "").replace(")", "").replace("ś", "s").replace("ł", "l").replace("ż", "z").replace("ą", "a").replace("ę", "e")

os.makedirs(f"{OUT}/Zakładki", exist_ok=True)
for name, t in TABS.items():
    md = [f"---\ntags: [magnus-helper, mh/{slug(t['group'])}]\nadres: \"{t['addr']}\"\n---",
          f"# {name}", f"Grupa: **{t['group']}** · adres `{t['addr']}` · [[Magnus Helper — mapa aplikacji|← mapa]]", "", t["summary"], "", "## Funkcje"]
    md += [f"- {f}" for f in t["features"]]
    md += ["", "## Dane"]
    if t["data"]["zapisuje"]: md.append("- **Zapisuje:** " + "; ".join(t["data"]["zapisuje"]))
    if t["data"]["czyta"]: md.append("- **Czyta:** " + "; ".join(t["data"]["czyta"]))
    md += ["", "## Wpływa na"]
    md += [f"- [[{b}]]: {how}" for b, how in out_l[name]] or ["- Na nic. Zmiany tutaj nie zmieniają innych zakładek."]
    md += ["", "## Zależy od"]
    md += [f"- [[{a}]]: {how}" for a, how in in_l[name]] or ["- Od niczego. Działa samodzielnie."]
    if t["notes"]:
        md += ["", "## Uwagi"] + [f"- {n}" for n in t["notes"]]
    open(f"{OUT}/Zakładki/{name}.md", "w").write("\n".join(md) + "\n")

# Index
idx = ["---\ntags: [magnus-helper]\n---", "# Magnus Helper — mapa aplikacji", "",
       "Odnośnik: co robi każda zakładka i jak zakładki wpływają na siebie nawzajem. Każda zakładka ma osobną notatkę z funkcjami, danymi i powiązaniami w obie strony. Widok grafu w Obsidianie (Ctrl/Cmd+G) pokazuje całą sieć.", "",
       "Notatki są generowane przez `scripts/app-map.py` (`npm run map`). Nie edytuj ich ręcznie: zmień skrypt, gdy zmienia się zakładka.", ""]
idx += ["## Zakładki według menu", ""]
for g in GROUPS:
    names = [n for n, t in TABS.items() if t["group"] == g]
    if not names: continue
    idx.append(f"### {g}")
    idx += [f"- [[{n}]] `{TABS[n]['addr']}`: {re.split(r'(?<!np)\. ', TABS[n]['summary'])[0].rstrip('.')}." for n in names]
    idx.append("")

hub = sorted(TABS, key=lambda n: -(len(out_l[n]) + len(in_l[n])))
idx += ["## Najbardziej połączone zakładki", "",
        "| Zakładka | wpływa na | zależy od |", "|---|---|---|"]
idx += [f"| [[{n}]] | {len({b for b,_ in out_l[n]})} | {len({a for a,_ in in_l[n]})} |" for n in hub[:12]]
idx += ["",
        "## Główne przepływy", "",
        "- **Zasady → wszystko mechaniczne.** [[System kampanii]] definiuje karty, testy, ataki, stany, walutę i rozwój. Zmiana tam zmienia [[Bohaterowie]], [[NPC]], [[Potwory]], [[Testy]], [[Tracker walki]], [[Kreator spotkań]], [[Generator łupu]], [[Sklep]].",
        "- **Karty → stół.** Karty postaci są źródłem uczestników walki, wartości do testów, drużyny w spotkaniach, członków frakcji, NPC w scenach i wątkach, postaci na mapie relacji.",
        "- **Wszystko → Kronika.** Testy, walki, koła postępu, reputacja, podróże, zmiany daty, sekrety i przerwy zapisują wpisy w [[Kronika]], przypisane do aktywnej sesji z [[Notatki]].",
        "- **Czas.** [[Kalendarz]] trzyma datę świata; przesuwają ją też [[Ekran MG]] (+1 dzień) i [[Podróże]]. Data wpływa na pogodę w podróży i warunki [[Tabele losowe]].",
        "- **Stan świata → losowania.** [[Tabele losowe]] mogą zależeć od [[Koła postępu]], reputacji z [[Frakcje]], pory roku z [[Kalendarz]] oraz pory dnia i lokacji.",
        "- **Przygotowanie → prowadzenie.** [[Sekrety]] i [[Przygotowanie sesji]] wypełniają plan na [[Start]] i kafelek Narracja na [[Ekran MG]].",
        "- **Ekran dla graczy.** [[Ekran graczy]] pokazuje to, co wyślą [[Tracker walki]], [[Mapy]], [[Sekrety]], [[Bezpieczeństwo]] i [[Koła postępu]]; zdalnie gracze dostają materiały i mapy w [[Panel gracza]] przez [[Materiały dla graczy]].",
        "- **Samodzielne.** [[Generator podziemi]]; prawie samodzielne: [[Mapa relacji]] (tylko czyta karty), [[Timery]] i [[Rzut kośćmi]] (zasilane też z Ekranu MG).", "",
        "## Mapa zależności (najważniejsze)", "", "```mermaid", "flowchart LR"]
ids = {n: f"n{i}" for i, n in enumerate(TABS)}
key = [("System kampanii","Bohaterowie"),("System kampanii","NPC"),("System kampanii","Potwory"),("System kampanii","Testy"),("System kampanii","Tracker walki"),
       ("Bohaterowie","Tracker walki"),("Potwory","Tracker walki"),("NPC","Tracker walki"),("Kreator spotkań","Tracker walki"),("Tracker walki","Ekran graczy"),
       ("Tracker walki","Kronika"),("Testy","Kronika"),("Koła postępu","Kronika"),("Frakcje","Kronika"),("Podróże","Kronika"),("Kalendarz","Kronika"),("Sekrety","Kronika"),
       ("Notatki","Kronika"),("Kalendarz","Podróże"),("Podróże","Kalendarz"),("Tabele losowe","Podróże"),("Koła postępu","Tabele losowe"),("Frakcje","Tabele losowe"),
       ("Kalendarz","Tabele losowe"),("Sekrety","Przygotowanie sesji"),("Przygotowanie sesji","Start"),("Przygotowanie sesji","Ekran MG"),("Scena","Ambient"),
       ("Scena","Ekran MG"),("Mapy","Ekran graczy"),("Sekrety","Ekran graczy"),("Bezpieczeństwo","Ekran graczy"),("Generator łupu","Ekwipunek"),("Generator łupu","Sklep"),
       ("Materiały dla graczy","Panel gracza"),("Mapy","Panel gracza"),("Wątki","Koła postępu"),("Ekran MG","Koła postępu")]
used = {x for p in key for x in p}
idx += [f'  {ids[n]}["{n}"]' for n in TABS if n in used]
idx += [f"  {ids[a]} --> {ids[b]}" for a, b in key]
idx += ["```", "",
        "## Do wiadomości", "",
        "- [[Ekwipunek]] przyjmuje łup z [[Generator łupu]], ale sam jest prostą listą (nazwa, kategoria, ilość), niezależną od bazy przedmiotów. To uproszczenie, nie błąd.",
        "- Miejsca nie są osobnymi rekordami: na [[Mapy]] są pinezki, w [[Sekrety]] miejsca to tekst.", ""]
open(f"{OUT}/Magnus Helper — mapa aplikacji.md", "w").write("\n".join(idx))
print(len(TABS), "notes,", len(L), "links")

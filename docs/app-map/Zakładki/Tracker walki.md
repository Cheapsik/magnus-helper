---
tags: [magnus-helper, mh/przy-stole]
adres: "/combat"
---
# Tracker walki
Grupa: **Przy stole** · adres `/combat` · [[Magnus Helper — mapa aplikacji|← mapa]]

Prowadzenie walki: kolejka inicjatywy, zasoby uczestników, stany, ataki. Kilka walk naraz w zakładkach.

## Funkcje
- Kilka równoległych walk (zakładki u góry): nowa walka (pusta albo z presetu), zmiana nazwy, oznaczenie jako zakończona, wznowienie, zamknięcie (z cofnięciem).
- Dodawanie uczestników: ręcznie, przeciągnięciem karty z panelu bocznego albo z innych zakładek (Dodaj do walki, Kreator spotkań).
- **Rzuć inicjatywę wszystkim**, **Następna tura** (klawisz N, wstecz Shift+N), licznik rund, ukrywanie poległych.
- Karta uczestnika: zasób główny (±, rana/leczenie), inne wartości, stany z Systemu kampanii (z licznikiem rund), notatki, oznaczenie wroga.
- **Panel ataku**: rodzaj ataku z Systemu kampanii rozstrzyga trafienie (test atakującego vs obrona), liczy obrażenia, odejmuje redukcję i lokację trafienia; bez rodzajów ataku zasób zmienia się ręcznie.
- **Stany całej walki** (teren, pogoda) z licznikiem rund.
- Panel boczny: **Presety** walk (zapis bieżącej walki, edycja) i **Ekran** (sterowanie ekranem graczy: otwórz okno, przerwa, materiał na ekranie, widoczność sekcji).
- Zakończenie walki zapisuje wpis w Kronice. ID aktywnego uczestnika zachowuje turę po zmianie inicjatywy.

## Dane
- **Zapisuje:** walki (`rpg_combat_sessions`); presety walk; stan ekranu graczy (z panelu Ekran); wpis w Kronice
- **Czyta:** karty bohaterów, NPC i potworów; System kampanii: rodzaje ataku, obrony, lokacje, stany, role pól (inicjatywa, zasób); ustalenia bezpieczeństwa (podgląd ekranu)

## Wpływa na
- [[Kronika]]: zakończenie walki
- [[Ekran MG]]: kafelki Inicjatywa i Efekty
- [[Ekran graczy]]: kolejka inicjatywy; panel Ekran steruje oknem
- [[Start]]: baner trwającej walki
- [[Powłoka aplikacji]]: pasek na żywo: runda i tura

## Zależy od
- [[System kampanii]]: rodzaje ataku, obrony, lokacje trafień, stany, role inicjatywy i zasobu
- [[Bohaterowie]]: karty jako uczestnicy walki (Dodaj do walki, przeciąganie)
- [[NPC]]: karty jako uczestnicy walki (Dodaj do walki, przeciąganie)
- [[Potwory]]: karty jako uczestnicy walki (Dodaj do walki, przeciąganie)
- [[Ekran MG]]: Następna tura z kafelka Inicjatywa
- [[Kreator spotkań]]: Rozpocznij walkę tworzy walkę
- [[Bezpieczeństwo]]: podgląd ekranu graczy w panelu Ekran

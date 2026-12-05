---
tags: [magnus-helper, mh/okno-dla-graczy]
adres: "/player-screen"
---
# Ekran graczy
Grupa: **Okno dla graczy** · adres `/player-screen` · [[Magnus Helper — mapa aplikacji|← mapa]]

Drugie okno (np. na telewizorze) bez elementów MG. Steruje się nim z innych zakładek.

## Funkcje
- Pokazuje: kolejkę inicjatywy, materiał (tekst lub obraz), mapę, widoczne koła postępu, ustalenia bezpieczeństwa (granice i zasłony), ekran przerwy „Wracamy za chwilę”, karty bohaterów, notatki udostępnione przez graczy, rzut kośćmi dla graczy.
- Tryb pełnoekranowy.
- Rzuty graczy z tego okna zapisują się w Kronice.

## Dane
- **Zapisuje:** notatki graczy; wpis w Kronice (rzuty graczy)
- **Czyta:** stan ekranu graczy (`rpg_player_screen`); walki; koła postępu; bezpieczeństwo; karty bohaterów; widoczność sekcji

## Wpływa na
- [[Kronika]]: rzuty graczy

## Zależy od
- [[Bohaterowie]]: karty bohaterów widoczne dla graczy
- [[Ekran MG]]: sterowanie z kafelka Ekran graczy
- [[Tracker walki]]: kolejka inicjatywy; panel Ekran steruje oknem
- [[Koła postępu]]: koła oznaczone jako widoczne
- [[Sekrety]]: Pokaż graczom
- [[Mapy]]: Pokaż mapę na lokalnym ekranie graczy
- [[Bezpieczeństwo]]: ustalenia i ekran przerwy

## Uwagi
- Sterowanie jest w panelu „Ekran” w [[Tracker walki]] i w kafelku „Ekran graczy” na [[Ekran MG]]; nie ma go w menu bocznym.

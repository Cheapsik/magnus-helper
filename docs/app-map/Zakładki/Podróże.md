---
tags: [magnus-helper, mh/swiat]
adres: "/travel"
---
# Podróże
Grupa: **Świat** · adres `/travel` · [[Magnus Helper — mapa aplikacji|← mapa]]

Planowanie i rozgrywanie podróży dzień po dniu.

## Funkcje
- Podróż: nazwa, etapy (skąd, dokąd, dni), zapasy z dziennym zużyciem (racje, woda, pasza).
- Losowanie każdego dnia: tabela zdarzeń i tabela pogody (także inna w wybranych miesiącach).
- **Kolejny dzień podróży**: przesuwa kalendarz kampanii o dzień, zużywa zapasy, losuje pogodę i zdarzenie, zapisuje dzień w dzienniku podróży i w Kronice.
- Reset podróży (zapasy i kalendarz się nie cofają), usuwanie.

## Dane
- **Zapisuje:** podróże (`rpg_journeys`); data świata; wpis w Kronice
- **Czyta:** tabele losowe; kalendarz; warunki tabel (koła, frakcje, pora dnia)

## Wpływa na
- [[Kronika]]: każdy dzień podróży
- [[Kalendarz]]: każdy dzień podróży przesuwa datę

## Zależy od
- [[Kalendarz]]: miesiąc decyduje o tabeli pogody
- [[Tabele losowe]]: tabele zdarzeń i pogody

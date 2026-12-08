---
tags: [magnus-helper, mh/przy-stole]
adres: "/tests"
---
# Testy
Grupa: **Przy stole** · adres `/tests` · [[Magnus Helper — mapa aplikacji|← mapa]]

Rozstrzyganie testów według zasad zdefiniowanych w Systemie kampanii.

## Funkcje
- Wybór rodzaju testu (np. Test cechy).
- Wartość: z karty (Bohater/NPC/Potwór → karta → pole) albo wpisana ręcznie.
- Poziom trudności z drabiny trudności rodzaju testu, dodatkowy modyfikator, tryb rzutu (normalny, przewaga, utrudnienie).
- Podgląd stawki („1k20 + 0 ≥ 12”), rzut, wynik z marginesem, stopniami, krytykami lub pulą kości (zależnie od rodzaju testu).
- Po włączeniu kości 3D w innych narzędziach zgodny rzut może pojawić się na przenośnym stole obok wyniku testu.
- Historia ostatnich testów; każdy test zapisuje się też w Kronice.

## Dane
- **Zapisuje:** historia testów (`rpg_test_history`); wpis w Kronice
- **Czyta:** System kampanii: rodzaje testów; karty i ich pola

## Wpływa na
- [[Kronika]]: każdy test

## Zależy od
- [[System kampanii]]: rodzaje testów i drabiny trudności; bez nich Testy nie działają
- [[Bohaterowie]]: wartości pól jako źródło testu
- [[NPC]]: wartości pól jako źródło testu
- [[Potwory]]: wartości pól jako źródło testu

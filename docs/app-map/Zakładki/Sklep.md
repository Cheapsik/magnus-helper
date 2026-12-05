---
tags: [magnus-helper, mh/swiat]
adres: "/shop"
---
# Sklep
Grupa: **Świat** · adres `/shop` · [[Magnus Helper — mapa aplikacji|← mapa]]

Generowanie oferty sklepu z bazy przedmiotów.

## Funkcje
- Typ sklepu (zarządzanie typami: jakie typy przedmiotów sprzedaje) i poziom zamożności (biedny, przeciętny, bogaty).
- Wylosowana oferta: edycja cen, dodanie pozycji z bazy, dodanie ręczne; ceny w walucie kampanii.
- **Zapisz sklep** do historii; historia sklepów (przeglądanie, usuwanie).

## Dane
- **Zapisuje:** konfiguracja sklepów (`rpg_shop_config`); historia sklepów (`rpg_shop_history`); szkic oferty
- **Czyta:** baza przedmiotów; waluta z Systemu kampanii

## Wpływa na
- [[Powłoka aplikacji]]: zapisane sklepy w wyszukiwaniu ⌘K

## Zależy od
- [[System kampanii]]: waluta (ceny)
- [[Generator łupu]]: baza przedmiotów jako źródło oferty

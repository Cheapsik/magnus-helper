---
tags: [magnus-helper, mh/przygotowanie]
adres: "/loot"
---
# Generator łupu
Grupa: **Przygotowanie** · adres `/loot` · [[Magnus Helper — mapa aplikacji|← mapa]]

Baza przedmiotów kampanii i losowanie łupu.

## Funkcje
- Generator: liczba i ranga przedmiotów, monety w walucie kampanii, wynik do przejrzenia, **Dodaj do ekwipunku drużyny**.
- Rangi przedmiotów (dodawanie, usuwanie z potwierdzeniem).
- Baza przedmiotów: dodawanie, edycja (nazwa, typ, ranga, cena, cechy jako plakietki), usuwanie, filtrowanie, import z pliku JSON.

## Dane
- **Zapisuje:** baza przedmiotów (`rpg_items_db`); ustawienia łupu (`rpg_loot_settings`); ekwipunek drużyny
- **Czyta:** waluta z Systemu kampanii

## Wpływa na
- [[Scena]]: szybka akcja Generuj łup
- [[Ekwipunek]]: Dodaj do ekwipunku drużyny
- [[Sklep]]: baza przedmiotów jako źródło oferty
- [[Powłoka aplikacji]]: przedmioty w wyszukiwaniu ⌘K i panelu bocznym

## Zależy od
- [[System kampanii]]: waluta (monety w łupie)

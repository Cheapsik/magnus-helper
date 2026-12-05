---
tags: [magnus-helper, mh/przy-stole]
adres: "/tables"
---
# Tabele losowe
Grupa: **Przy stole** · adres `/tables` · [[Magnus Helper — mapa aplikacji|← mapa]]

Własne tabele do losowania (zdarzenia, pogoda, imiona…) z warunkami zależnymi od stanu świata.

## Funkcje
- Lista tabel, nowa tabela, usuwanie, import z pliku JSON.
- Tabela: kość, wpisy (po jednym na linię, można wkleić zakresy „01-05 Wilki”), wagi, odwołania do innych tabel przez `[[Nazwa tabeli]]`.
- **Warunki**: tabela losuje się tylko, gdy np. koło postępu jest pełne lub ma ≥ N segmentów, reputacja frakcji spełnia próg, pora dnia, lokacja albo pora roku się zgadza.
- Ustawienie bieżącej pory dnia i lokacji (używane przez warunki).
- Losowanie z historią rzutów.

## Dane
- **Zapisuje:** tabele (`rpg_random_tables`); historia losowań; pora dnia i bieżąca lokacja
- **Czyta:** koła postępu; frakcje i reputację; kalendarz (pora roku)

## Wpływa na
- [[Ekran MG]]: kafelek Tabela losowa
- [[Podróże]]: tabele zdarzeń i pogody

## Zależy od
- [[Kalendarz]]: pora roku w warunkach
- [[Koła postępu]]: warunek „koło pełne / ≥ N segmentów”
- [[Frakcje]]: warunek reputacji

---
tags: [magnus-helper, mh/przygotowanie]
adres: "/encounters"
---
# Kreator spotkań
Grupa: **Przygotowanie** · adres `/encounters` · [[Magnus Helper — mapa aplikacji|← mapa]]

Składanie i ocena starcia przed walką.

## Funkcje
- Wybór drużyny (bohaterowie) i przeciwników (potwory, NPC) z liczbą sztuk.
- Ocena spotkania: suma zasobu głównego (PŻ), średni atak, akcje wrogów do drużyny.
- Zapis spotkania jako presetu, lista zapisanych, usuwanie.
- **Rozpocznij walkę** tworzy nową walkę w trackerze z tymi uczestnikami.
- Szkic spotkania zapamiętuje się między wizytami.

## Dane
- **Zapisuje:** presety spotkań (`rpg_encounter_presets`); szkic spotkania; nowa walka (`rpg_combat_sessions`)
- **Czyta:** karty; role pól z Systemu kampanii (zasób, atak)

## Wpływa na
- [[Tracker walki]]: Rozpocznij walkę tworzy walkę

## Zależy od
- [[System kampanii]]: role pól (zasób główny, atak) do oceny spotkania
- [[Bohaterowie]]: drużyna
- [[Potwory]]: przeciwnicy
- [[NPC]]: przeciwnicy

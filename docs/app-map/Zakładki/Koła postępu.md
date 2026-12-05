---
tags: [magnus-helper, mh/element-bez-wlasnej-zakladki]
adres: "/clocks → /gm-screen"
---
# Koła postępu
Grupa: **Element (bez własnej zakładki)** · adres `/clocks → /gm-screen` · [[Magnus Helper — mapa aplikacji|← mapa]]

Zegary postępu (np. „Pościg straży 4/6”). Obsługuje się je w kafelku na [[Ekran MG]].

## Funkcje
- Nazwa, liczba segmentów, opcjonalnie powiązany wątek; dodawanie i cofanie segmentu, edycja, kolejność, usuwanie z potwierdzeniem.
- Oznaczenie „widoczne dla graczy” pokazuje koło na ekranie graczy.
- Każda zmiana i zapełnienie koła trafia do Kroniki.

## Dane
- **Zapisuje:** `rpg_clocks`; wpis w Kronice
- **Czyta:** wątki (powiązany wątek)

## Wpływa na
- [[Kronika]]: zmiana i zapełnienie koła
- [[Tabele losowe]]: warunek „koło pełne / ≥ N segmentów”
- [[Ekran graczy]]: koła oznaczone jako widoczne
- [[Frakcje]]: koło powiązane z frakcją

## Zależy od
- [[Ekran MG]]: obsługa kół (kafelek)
- [[Wątki]]: powiązany wątek koła

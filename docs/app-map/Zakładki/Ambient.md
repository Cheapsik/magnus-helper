---
tags: [magnus-helper, mh/przy-stole]
adres: "/ambient"
---
# Ambient
Grupa: **Przy stole** · adres `/ambient` · [[Magnus Helper — mapa aplikacji|← mapa]]

Biblioteka dźwięków tła i efektów.

## Funkcje
- Dźwięki w kategoriach; dodawanie własnego pliku (mp3, ogg, wav, m4a) albo linku YouTube / URL.
- Odtwarzanie dotknięciem, pętla, głośność każdego dźwięku i główna. Ręczne odtwarzanie pozostaje aktywne przy zmianie sceny.
- Kategorie: dodawanie, usuwanie (dźwięki trafiają do „Bez kategorii”).

## Dane
- **Zapisuje:** dźwięki i kategorie (pliki w pamięci przeglądarki `magnus_audio`); konfiguracja i głośność

## Wpływa na
- [[Scena]]: dźwięki do wyboru jako warstwy sceny
- [[Powłoka aplikacji]]: grający ambient na pasku na żywo

## Zależy od
- [[Scena]]: aktywacja sceny włącza jej warstwy i wycisza resztę

## Uwagi
- Pliki dźwiękowe są przechowywane lokalnie i mogą się synchronizować z kampanią. Bez dostępnej kopii pojawia się informacja o niedostępnym pliku.

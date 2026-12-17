# v10 – co się zmieniło

- **Aplikacja w kilku plikach** zamiast jednego `index.html` (410 KB): `index.html` ma teraz ok. 47 KB, reszta w `css/`, `js/` i `data/`. Wygląd i działanie bez zmian.
- **Ślady GPX w osobnych plikach na Dysku** (folder `KGP_Tracker_Tracks`). Główny plik bazy zostaje mały.
  Stare ślady przeniosą się same przy pierwszym połączeniu z nowym `Code.gs`; wcześniej serwer zrobi kopię `…backup-premigration-v5.json`.
  Usunięty trening lub szczyt = plik śladu trafia do kosza na Dysku.
- **Testy w repozytorium** (`tests/`) i **automatyczne testy na GitHubie** po każdej zmianie.

## Wdrożenie
1. Wgraj **całą zawartość** tego folderu do repozytorium na GitHubie (z folderami). Usuń z repozytorium stary plik `KGP_v9_wdrozenie_i_zmiany.md`, jeśli go tam masz.
2. Podmień `Code.gs` w Apps Script na `backend/Code.gs` → *Nowa wersja* wdrożenia.
3. Odśwież aplikację na telefonie (czasem dwa razy).

Kolejność 1 i 2 jest dowolna: stara aplikacja działa z nowym serwerem i odwrotnie.

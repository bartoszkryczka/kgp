# Korona Gór Polskich – dziennik zdobywców

Aplikacja do śledzenia zdobywania 28 szczytów Korony Gór Polskich: lista i mapa szczytów, trasy z Atlasu KGP,
plan wypraw z pogodą, import treningów z zegarka (GPX/TCX), zdjęcia, historia i odznaki, ekipa z rankingiem.
Dane ekipy są zapisywane na Dysku Google przez skrypt Google Apps Script.

## Struktura

| Ścieżka | Zawartość |
|---|---|
| `index.html` | układ strony |
| `css/app.css` | wygląd |
| `data/peaks.js` | 28 szczytów: wysokości, położenie, opisy, trasy |
| `js/core.js` | stan aplikacji, magazyn na urządzeniu, scalanie danych |
| `js/sync.js` | synchronizacja z serwerem, zdjęcia |
| `js/app.js` | start, ekipa, statystyki, lista szczytów, mapa |
| `js/peak.js` | karta szczytu, plan, trening GPX, zdjęcia, kopia zapasowa |
| `js/features.js` | pogoda, zgłoszenie KGP, planer, ślady, historia, odznaki, cele, lista do zabrania, kalendarz, udostępnianie, „Jestem na szczycie” |
| `js/ui.js` | nawigacja, ekran startowy, akcje karty szczytu, import treningów |
| `js/auth.js` | logowanie, konto |
| `js/main.js` | uruchomienie |
| `sw.js`, `manifest.webmanifest`, ikony | instalacja na telefonie i praca bez internetu |
| `backend/Code.gs` | serwer (Google Apps Script) – **nie** jest publikowany jako strona, wklejasz go w edytorze Apps Script |
| `tests/` | testy |

## Wdrożenie

1. **Serwer:** script.google.com → projekt → zastąp `Code.gs` zawartością `backend/Code.gs`
   → Wdróż → Zarządzaj wdrożeniami → ✏ → *Nowa wersja* → Wdróż (adres `/exec` zostaje ten sam).
   W *Właściwościach skryptu* musi być `KGP_TOKEN` (kod ekipy).
2. **Strona:** Settings → Pages → *Deploy from a branch* → `main` / `(root)`.

## Aktualizacja

Podmień zmienione pliki (Add file → Upload files, zachowując foldery) → Commit changes.
Po 1–3 minutach odśwież aplikację (czasem dwa razy).

## Testy

Uruchamiają się same po każdej zmianie (zakładka **Actions**, plik `.github/workflows/testy.yml`).
Lokalnie:

```
npm install --no-save acorn acorn-walk
pip install playwright pillow && python -m playwright install chromium
node tests/static-check.js     # składnia, nazwy, elementy HTML, pozostałości deweloperskie
node tests/backend.test.js     # serwer na atrapie usług Google
python tests/test_app.py       # aplikacja w przeglądarce
```

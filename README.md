# Wyszukane Słodkości u Edi

Strona cukierni (`index.html`) i panel do dodawania wypieków (`panel.html`).
Strona stoi na GitHub Pages, a wpisy i zdjęcia z panelu w darmowej bazie Firebase (plan Spark, bez karty).

## Podłączenie panelu (raz, ok. 10 minut)

1. Wejdź na https://console.firebase.google.com, zaloguj się kontem Google i utwórz projekt. Google Analytics można wyłączyć. Zostań na planie **Spark**.
2. **Authentication** → Rozpocznij → włącz **E-mail/hasło**. Potem zakładka **Users** → **Add user**: e-mail mamy i hasło. Skopiuj jej **User UID**.
3. **Firestore Database** → Utwórz bazę, wersja Standard, tryb produkcyjny, region w Europie (np. `europe-central2`, Warszawa).
4. W Firestore otwórz zakładkę **Reguły**. Wklej całą zawartość pliku `firestore.rules`, zamień `WKLEJ_TUTAJ_UID` na UID z kroku 2 i kliknij **Opublikuj**.
5. **Ustawienia projektu** (koło zębate) → Twoje aplikacje → ikona `</>` → zarejestruj aplikację. Przepisz `apiKey`, `authDomain`, `projectId` i `appId` do `js/konfiguracja.js`. Te dane nie są tajne, zmian pilnują reguły z kroku 4.

Nazwy w konsoli mogą się trochę różnić, bo Google je czasem zmienia.

## GitHub Pages

Wrzuć cały folder do repozytorium, potem Settings → Pages → Deploy from a branch → `main`, folder `/ (root)`.

## Obsługa panelu

1. Wejdź na `…/panel.html` (link „Panel Edyty” na dole strony) i zaloguj się. Telefon zapamięta logowanie.
2. Wybierz: Tort, Ciasto lub placek, Ciastka albo Deser.
3. Dodaj zdjęcie i nazwę. Opis, składniki i drugie zdjęcie można pominąć. Przy torcie możesz zaznaczyć, dla kogo jest i na jaką okazję (18 urodziny, Chrzest Święty, Pierwsza Komunia Święta), a przy cieście, czy jest z owocami, galaretką, czekoladą albo bakaliami. Po tym działają filtry na stronie.
4. Kliknij „Dodaj na stronę”. Wpis od razu jest w swojej zakładce.
5. Usuwanie: lista na dole panelu, przycisk „Usuń”.

## Dla programisty

- `dane/startowe.json` i `zdjecia/`: wpisy startowe z Facebooka. Usunięcie takiego wpisu w panelu tylko go ukrywa, a plik zostaje w repozytorium.
- Testy: `node --test testy/*.mjs`
- Podgląd: `python3 -m http.server 8123`. Dopisek `?emulator` w adresie łączy stronę z lokalnymi emulatorami Firebase (`npx firebase-tools emulators:start --project demo-slodkosci`; w regułach musi być UID konta testowego).

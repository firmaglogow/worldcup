# Dziennik treningowy — wdrożenie na VPS (Caddy + PHP-FPM)

Prywatna strona dla jednej osoby: logowanie hasłem, dane w plikach na serwerze, bez bazy danych.
W repozytorium jest **tylko kod**. Nie ma tu żadnych treningów, pomiarów, haseł, kodów ani kluczy.

## Co jest w paczce

| Katalog | Rola | Dostęp z sieci |
|---|---|---|
| `public/` | **document root**: `index.php` (logowanie i strona), `api.php` (zapis/odczyt), ikony, grafiki, `robots.txt`, manifest | tak |
| `app/` | `lib.php` (logowanie, pliki) i `app.html` (strona podawana dopiero po zalogowaniu) | **nie** — leży poza document root |
| `narzedzia/` | `kod-startowy.php` — tylko z wiersza poleceń | **nie** |
| `dane/` | powstaje na serwerze: hasło (skrót), sesje, treningi, ustawienia, baza | **nie** — musi być zapisywalny dla PHP-FPM |

`dane/` nie ma w repozytorium (jest w `.gitignore`). Inne położenie można wskazać zmienną środowiskową `TG_DANE`
(np. w puli FPM: `env[TG_DANE] = /srv/projekty/trening-dane`).

## Wymagania

- PHP **8.1 lub nowszy** (sprawdzone na 8.3), PHP-FPM dla strony i PHP-CLI dla narzędzia.
- Rozszerzenia: tylko standardowe (`json`, `hash`, `random`/`openssl` dla `random_bytes`). Bez bazy danych, bez Composera, bez `mbstring`.
- HTTPS (Caddy wystawia certyfikat sam). Ciasteczko sesji dostaje flagę `Secure`, gdy PHP widzi `HTTPS=on`
  — dyrektywa `php_fastcgi` w Caddy przekazuje to automatycznie.
- Limit treści żądania: aplikacja wysyła JSON do 600 KB (domyślne `post_max_size` wystarcza).

## Kroki

```sh
# 1. Pliki (przykład: /srv/projekty/trening)
mkdir -p /srv/projekty/trening
cp -r public app narzedzia /srv/projekty/trening/

# 2. Katalog danych: własność użytkownika PHP-FPM (tu: www-data), nikt inny nie czyta
install -d -o www-data -g www-data -m 700 /srv/projekty/trening/dane

# 3. Kod startowy — uruchom jako użytkownik PHP-FPM, żeby pliki miały właściwego właściciela
sudo -u www-data php /srv/projekty/trening/narzedzia/kod-startowy.php
#    Wypisuje 8 cyfr JEDEN raz. Na serwerze zostaje tylko skrót (password_hash).
#    Kod przekaż wyłącznie właścicielowi. Po ustawieniu hasła kod jest kasowany.

# 4. Caddy: patrz Caddyfile.przyklad (root = public/, PHP tylko dla /, /index.php i /api.php)
```

## Sprawdzenie, że działa

Podstaw właściwy adres zamiast `ADRES`.

| Polecenie | Oczekiwany wynik |
|---|---|
| `curl -sI https://ADRES/` | `200`, nagłówki `X-Robots-Tag: noindex, nofollow, noarchive`, `X-Frame-Options: DENY`, `Content-Security-Policy: …` |
| `curl -s https://ADRES/ \| grep -c "Pierwsze uruchomienie"` | `1` (przed ustawieniem hasła) |
| `curl -s -o /dev/null -w '%{http_code}' -H 'X-TG: 1' https://ADRES/api.php` | `401` (treść: `{"blad":"logowanie"}`) |
| `curl -s -o /dev/null -w '%{http_code}' https://ADRES/app/lib.php` | `404` |
| `curl -s -o /dev/null -w '%{http_code}' https://ADRES/dane/konfig.php` | `404` |

Kody 404 dla `app/` i `dane/` zakładają Caddy jak w `Caddyfile.przyklad` (PHP tylko dla wymienionych ścieżek).
Blokada logowania: 8 błędnych prób przechodzi z komunikatem o błędzie, od 9. próby logowanie jest wstrzymane do końca 15 minut.

Jeśli strona pokazuje „Serwer nie może zapisywać w katalogu danych” — popraw właściciela/uprawnienia `dane/`.
Jeśli „Kod startowy nie został jeszcze wygenerowany” — wykonaj krok 3.

## Pierwsze wejście właściciela

1. Otwiera adres, wpisuje kod startowy, ustawia własne hasło (min. 8 znaków). Urządzenie jest pamiętane 180 dni.
2. Strona startuje z **pustą bazą**. Na ekranie „Dziś” jest przycisk „Wczytaj plik z bazą” — właściciel wskazuje
   plik `baza-prywatna.json` (dostał go osobno, poza repozytorium). Plik trafia do `dane/d/baza.php` i od tej chwili
   strona ma historię, rekordy, plan tygodnia i pomiary. Robi się to raz; ponowne wczytanie nadpisuje bazę,
   nie rusza treningów zapisanych w aplikacji.
3. „Dodaj do ekranu początkowego” w przeglądarce telefonu — strona ma manifest i ikony.

## Zabezpieczenia w kodzie

- Hasło i kod startowy: tylko skróty `password_hash` / `password_verify`.
- Sesja: losowy token 256 bitów w ciasteczku `HttpOnly`, `Secure` (przy HTTPS), `SameSite=Lax`; na serwerze tylko SHA-256 tokenu.
- Zgadywanie: 8 błędnych prób (hasło lub kod) w 15 minut blokuje logowanie do końca okna; każda błędna próba jest opóźniana.
- API: wymaga sesji i nagłówka `X-TG: 1` (żądania z obcych stron nie przejdą), przyjmuje tylko znane ścieżki dokumentów.
- Pliki danych leżą poza document root, mają uprawnienia 600 i dodatkowo zaczynają się od linii PHP zwracającej 404.
- Nagłówki: `X-Robots-Tag: noindex`, `Cache-Control: no-store`, CSP ograniczone do własnego adresu, `X-Frame-Options: DENY`, HSTS przy HTTPS.
- `display_errors` wyłączone w kodzie; błędy idą do logu PHP.
- Strona z danymi (`app.html` + baza) jest wysyłana dopiero po zalogowaniu.

## Utrzymanie

- **Aktualizacja:** podmień `public/`, `app/`, `narzedzia/`. Katalogu `dane/` nie ruszaj.
- **Publiczne pliki PHP** są dwa: `index.php` i `api.php`. Caddy przepuszcza do PHP tylko je; gdyby aktualizacja dodała
  nowy publiczny plik `.php`, trzeba go dopisać w Caddy (będzie to zaznaczone w opisie zmiany).
- **Kopia zapasowa:** wystarczy katalog `dane/`.
- **Zapomniane hasło:** `sudo -u www-data php narzedzia/kod-startowy.php --reset` — kasuje hasło i sesje, wydaje nowy kod; treningi zostają.
- W tej wersji nie ma trenera AI ani dyktowania przez serwer (dyktowanie korzysta z mikrofonu przeglądarki, jeśli ta go udostępnia).

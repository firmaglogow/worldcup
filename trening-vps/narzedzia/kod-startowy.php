<?php
/* Generuje jednorazowy kod startowy (tylko z wiersza poleceń, jako użytkownik PHP-FPM).
   Użycie:  php narzedzia/kod-startowy.php            — nowy kod przy pierwszym uruchomieniu
            php narzedzia/kod-startowy.php --reset    — kasuje hasło i sesje, wydaje nowy kod (dane treningów zostają) */
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
define('TG', 1);
require dirname(__DIR__) . '/app/lib.php';

$reset = in_array('--reset', $argv, true);
if (!is_dir(TG_PRIV) && !@mkdir(TG_PRIV, 0700, true)) { fwrite(STDERR, "Nie mogę utworzyć katalogu danych: " . TG_PRIV . "\n"); exit(1); }
if (!is_writable(TG_PRIV)) { fwrite(STDERR, "Katalog danych nie jest zapisywalny dla tego użytkownika: " . TG_PRIV . "\n"); exit(1); }
if (tg_skonfigurowane() && !$reset) { fwrite(STDERR, "Hasło jest już ustawione. Żeby je zresetować, uruchom z --reset.\n"); exit(2); }
if ($reset) { @unlink(tg_plik('konfig')); @unlink(tg_plik('sesje')); @unlink(tg_plik('proby')); }

$kod = '';
for ($i = 0; $i < 8; $i++) $kod .= (string)random_int(0, 9);
if (!tg_zapisz('kod', ['hash' => password_hash($kod, PASSWORD_DEFAULT), 'od' => time()])) { fwrite(STDERR, "Nie udało się zapisać kodu.\n"); exit(1); }
echo "Kod startowy (jednorazowy, pokaż tylko właścicielowi): $kod\n";

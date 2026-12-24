<?php
/* Wejście: ustawienie hasła przy pierwszym uruchomieniu, logowanie, a po zalogowaniu — aplikacja. */
define('TG', 1);
require dirname(__DIR__) . '/app/lib.php';
tg_naglowki();
header('Content-Type: text/html; charset=utf-8');

if (isset($_GET['wyloguj'])) { tg_wyloguj(); header('Location: ' . tg_sciezka()); exit; }

$blad = '';
$gotowe = tg_skonfigurowane();
$zapisywalne = is_dir(TG_PRIV) && is_writable(TG_PRIV);

if ($gotowe && tg_zalogowany()) {
    $html = @file_get_contents(TG_APP);
    if ($html === false) { http_response_code(500); echo 'Brak pliku aplikacji.'; exit; }
    /* Baza startowa (historia, plan, pomiary) leży tylko w katalogu danych; do strony trafia dopiero po zalogowaniu. */
    $baza = tg_czytaj('d/baza');
    $json = is_array($baza) ? json_encode($baza, JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) : 'null';
    echo str_replace('/*TG_BAZA*/', 'window.TG_BAZA = ' . ($json === false ? 'null' : $json) . ';', $html);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST' && $zapisywalne) {
    $czeka = tg_blokada();
    $haslo = (string)($_POST['haslo'] ?? '');
    if ($czeka > 0) {
        $blad = 'Za dużo prób. Spróbuj ponownie za ' . max(1, (int)ceil($czeka / 60)) . ' min.';
    } elseif (!$gotowe) {
        $kod = preg_replace('/\D/', '', (string)($_POST['kod'] ?? ''));
        $wzor = tg_czytaj('kod');
        if (!is_array($wzor) || empty($wzor['hash']) || !password_verify($kod, $wzor['hash'])) { tg_blad_logowania(); $blad = 'Kod startowy się nie zgadza.'; }
        elseif (strlen($haslo) < 8) $blad = 'Hasło musi mieć co najmniej 8 znaków.';
        elseif ($haslo !== (string)($_POST['haslo2'] ?? '')) $blad = 'Hasła nie są takie same.';
        elseif (!tg_zapisz('konfig', ['hash' => password_hash($haslo, PASSWORD_DEFAULT), 'od' => time()]) || !tg_skonfigurowane()) {
            /* Kod startowy zostaje, dopóki hasło nie jest na pewno zapisane. */
            $blad = 'Nie udało się zapisać hasła na serwerze. Kod startowy jest nadal ważny — spróbuj ponownie za chwilę.';
        } else {
            @unlink(tg_plik('kod'));
            tg_zeruj_proby(); tg_zaloguj();
            header('Location: ' . tg_sciezka()); exit;
        }
    } else {
        $k = tg_czytaj('konfig');
        if (password_verify($haslo, $k['hash'])) { tg_zeruj_proby(); tg_zaloguj(); header('Location: ' . tg_sciezka()); exit; }
        tg_blad_logowania();
        $blad = 'Złe hasło.';
    }
}
$e = fn(string $t): string => htmlspecialchars($t, ENT_QUOTES, 'UTF-8');
?>
<!doctype html>
<html lang="pl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex,nofollow">
<meta name="theme-color" content="#000000">
<title>Trening</title>
<link rel="icon" href="icon-192.png">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<link rel="manifest" href="manifest.webmanifest">
<style>
*{box-sizing:border-box}html,body{height:100%;margin:0}
body{background:#000;color:#fff;font:16px/1.4 -apple-system,BlinkMacSystemFont,"SF Pro Text",system-ui,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;-webkit-font-smoothing:antialiased;display:grid;place-items:center;padding:24px 20px calc(24px + env(safe-area-inset-bottom,0px))}
main{width:100%;max-width:380px;display:flex;flex-direction:column;gap:18px}
img{width:132px;height:132px;display:block;margin:0 auto -6px}
h1{font:700 30px/1.1 ui-rounded,"SF Pro Rounded",-apple-system,BlinkMacSystemFont,system-ui,"Segoe UI",Roboto,sans-serif;letter-spacing:-.01em;margin:0;text-align:center}
p{margin:0;color:#aeaeb2;text-align:center;font-size:15px}
form{display:flex;flex-direction:column;gap:14px;background:#1c1c1e;border-radius:26px;padding:18px}
label{display:flex;flex-direction:column;gap:6px;font-size:13px;font-weight:500;color:#8e8e93}
input{font:inherit;font-size:17px;color:#fff;background:#2c2c2e;border:0;border-radius:14px;min-height:52px;padding:0 14px;width:100%}
input:focus{outline:2px solid #ff9f0a;outline-offset:1px}
button{font:inherit;font-weight:600;font-size:18px;min-height:56px;border:0;border-radius:999px;background:#ff9f0a;color:#1d1200;cursor:pointer}
.blad{color:#ff6961;background:rgba(255,69,58,.14);border-radius:14px;padding:10px 14px;text-align:left;font-size:15px}
</style>
</head>
<body>
<main>
<img src="img/talerz.webp" alt="">
<h1><?= $gotowe ? 'Trening' : 'Pierwsze uruchomienie' ?></h1>
<?php if (!$zapisywalne): ?>
<p class="blad">Serwer nie może zapisywać w katalogu danych. Sprawdź uprawnienia (opis w WDROZENIE.md) i odśwież stronę.</p>
<?php elseif (!$gotowe && !is_file(tg_plik('kod'))): ?>
<p class="blad">Kod startowy nie został jeszcze wygenerowany na serwerze (narzedzia/kod-startowy.php).</p>
<?php else: ?>
<p><?= $gotowe ? 'Podaj hasło, żeby otworzyć swój dziennik.' : 'Wpisz kod startowy i ustaw własne hasło. Robisz to tylko raz.' ?></p>
<form method="post" autocomplete="on">
<?php if ($blad): ?><div class="blad" role="alert"><?= $e($blad) ?></div><?php endif; ?>
<?php if (!$gotowe): ?>
<label>Kod startowy<input name="kod" inputmode="numeric" autocomplete="one-time-code" required></label>
<label>Nowe hasło (min. 8 znaków)<input name="haslo" type="password" autocomplete="new-password" minlength="8" required></label>
<label>Powtórz hasło<input name="haslo2" type="password" autocomplete="new-password" minlength="8" required></label>
<button>Ustaw hasło i wejdź</button>
<?php else: ?>
<label>Hasło<input name="haslo" type="password" autocomplete="current-password" required autofocus></label>
<button>Wejdź</button>
<?php endif; ?>
</form>
<p style="font-size:13px;color:#8e8e93">To urządzenie zostanie zapamiętane na <?= TG_DNI ?> dni.</p>
<?php endif; ?>
</main>
</body>
</html>

<?php
/* Wspólne funkcje: pamięć w plikach i logowanie. Ten katalog leży POZA katalogiem publicznym. */
if (!defined('TG')) { http_response_code(404); exit; }

ini_set('display_errors', '0');
ini_set('log_errors', '1');
error_reporting(E_ALL);

/* Katalog danych: domyślnie ../dane obok app/ i public/; można wskazać inny zmienną środowiskową TG_DANE. */
define('TG_PRIV', rtrim((string)(getenv('TG_DANE') ?: dirname(__DIR__) . '/dane'), '/'));
const TG_APP = __DIR__ . '/app.html';
const TG_GUARD = "<?php http_response_code(404); exit; ?>\n";
const TG_COOKIE = 'tg_s';
const TG_DNI = 180;

function tg_https(): bool {
    return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
}
function tg_naglowki(): void {
    header('Cache-Control: no-store, private');
    header('X-Robots-Tag: noindex, nofollow, noarchive');
    header('X-Frame-Options: DENY');
    header('X-Content-Type-Options: nosniff');
    header('Referrer-Policy: no-referrer');
    header("Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");
    if (tg_https()) header('Strict-Transport-Security: max-age=15552000');
}
function tg_plik(string $nazwa): string { return TG_PRIV . '/' . $nazwa . '.php'; }
function tg_czytaj(string $nazwa, $domyslne = null) {
    $f = tg_plik($nazwa);
    if (!is_file($f)) return $domyslne;
    $s = @file_get_contents($f);
    if ($s === false) return $domyslne;
    $p = strpos($s, "\n");
    $j = json_decode($p === false ? '' : substr($s, $p + 1), true);
    return $j === null ? $domyslne : $j;
}
function tg_zapisz(string $nazwa, $dane): bool {
    $f = tg_plik($nazwa);
    $dir = dirname($f);
    if (!is_dir($dir) && !@mkdir($dir, 0700, true)) return false;
    $tmp = $f . '.' . bin2hex(random_bytes(5)) . '.tmp.php';
    $tresc = TG_GUARD . json_encode($dane, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if (@file_put_contents($tmp, $tresc, LOCK_EX) === false) return false;
    @chmod($tmp, 0600);
    if (!@rename($tmp, $f)) { @unlink($tmp); return false; }
    return true;
}
function tg_sciezka(): string {
    $d = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/')), '/');
    return $d . '/';
}
function tg_cookie(string $wartosc, int $wygasa): void {
    setcookie(TG_COOKIE, $wartosc, ['expires' => $wygasa, 'path' => tg_sciezka(), 'secure' => tg_https(), 'httponly' => true, 'samesite' => 'Lax']);
}
function tg_skonfigurowane(): bool { $k = tg_czytaj('konfig'); return is_array($k) && !empty($k['hash']); }
function tg_zalogowany(): bool {
    $t = $_COOKIE[TG_COOKIE] ?? '';
    if (!is_string($t) || !preg_match('/^[a-f0-9]{64}$/', $t)) return false;
    $sesje = tg_czytaj('sesje', []);
    $h = hash('sha256', $t);
    return isset($sesje[$h]) && $sesje[$h] > time();
}
function tg_zaloguj(): void {
    $t = bin2hex(random_bytes(32));
    $sesje = tg_czytaj('sesje', []);
    $teraz = time();
    foreach ($sesje as $h => $do) if ($do <= $teraz) unset($sesje[$h]);
    if (count($sesje) > 20) { asort($sesje); $sesje = array_slice($sesje, -20, null, true); }
    $do = $teraz + TG_DNI * 86400;
    $sesje[hash('sha256', $t)] = $do;
    tg_zapisz('sesje', $sesje);
    tg_cookie($t, $do);
}
function tg_wyloguj(): void {
    $t = $_COOKIE[TG_COOKIE] ?? '';
    if (is_string($t) && $t !== '') {
        $sesje = tg_czytaj('sesje', []);
        unset($sesje[hash('sha256', $t)]);
        tg_zapisz('sesje', $sesje);
    }
    tg_cookie('', time() - 3600);
}
/* Ochrona przed zgadywaniem hasła i kodu startowego: 8 błędów w 15 minut blokuje logowanie do końca okna. */
function tg_blokada(): int {
    $p = tg_czytaj('proby', ['n' => 0, 'od' => 0]);
    if (time() - $p['od'] > 900) return 0;
    return $p['n'] >= 8 ? 900 - (time() - $p['od']) : 0;
}
function tg_blad_logowania(): void {
    $p = tg_czytaj('proby', ['n' => 0, 'od' => 0]);
    if (time() - $p['od'] > 900) $p = ['n' => 0, 'od' => time()];
    $p['n']++;
    tg_zapisz('proby', $p);
    usleep(700000);
}
function tg_zeruj_proby(): void { tg_zapisz('proby', ['n' => 0, 'od' => 0]); }

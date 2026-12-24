<?php
/* Pamięć treningów: GET zwraca wszystko, POST zapisuje jeden dokument (dzień albo ustawienia). */
define('TG', 1);
require dirname(__DIR__) . '/app/lib.php';
tg_naglowki();
header('Content-Type: application/json; charset=utf-8');

function odp(int $kod, array $dane): void { http_response_code($kod); echo json_encode($dane, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit; }

if (!tg_skonfigurowane() || !tg_zalogowany()) odp(401, ['blad' => 'logowanie']);
if (($_SERVER['HTTP_X_TG'] ?? '') !== '1') odp(400, ['blad' => 'naglowek']);

$metoda = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($metoda === 'GET') {
    $dni = [];
    foreach (glob(TG_PRIV . '/d/dni-*.php') ?: [] as $f) {
        if (substr($f, -8) === '.tmp.php') continue;
        $j = tg_czytaj('d/' . basename($f, '.php'));
        if (is_array($j) && isset($j['k']) && is_array($j['d'] ?? null)) $dni[$j['k']] = $j['d'];
    }
    $ust = tg_czytaj('d/ust');
    odp(200, ['dni' => $dni ?: new stdClass(), 'ust' => is_array($ust) ? $ust : null, 't' => time()]);
}
if ($metoda !== 'POST') odp(405, ['blad' => 'metoda']);

$surowe = file_get_contents('php://input', false, null, 0, 600001);
if ($surowe === false || strlen($surowe) > 600000) odp(413, ['blad' => 'za duze']);
$j = json_decode($surowe, true);
if (!is_array($j) || !is_string($j['path'] ?? null) || !is_array($j['doc'] ?? null)) odp(400, ['blad' => 'format']);
$sciezka = $j['path'];
$dok = $j['doc'];

if ($sciezka === 'baza/glowna') {
    /* Jednorazowe wczytanie bazy startowej z pliku użytkownika. */
    $b = [];
    foreach (['cw', 'wpisy', 'pomiary'] as $k) { if (!is_array($dok[$k] ?? null) || ($dok[$k] !== [] && !array_is_list($dok[$k]))) odp(400, ['blad' => 'baza']); $b[$k] = $dok[$k]; }
    foreach (['plan', 'wyjatki', 'dniBezDaty'] as $k) $b[$k] = is_array($dok[$k] ?? null) && $dok[$k] ? $dok[$k] : new stdClass();
    $b['profil'] = is_string($dok['profil'] ?? null) && strlen($dok['profil']) <= 400 ? $dok['profil'] : '';
    if (!tg_zapisz('d/baza', $b)) odp(500, ['blad' => 'zapis']);
    odp(200, ['ok' => true]);
}
if ($sciezka === 'ustawienia/glowne') {
    if (!tg_zapisz('d/ust', $dok)) odp(500, ['blad' => 'zapis']);
    odp(200, ['ok' => true]);
}
if (preg_match('/^dni\/([\w.~:@+-]{1,40})$/', $sciezka, $m)) {
    if (!isset($dok['wpisy']) || !is_array($dok['wpisy'])) odp(400, ['blad' => 'dzien']);
    $nazwa = 'd/dni-' . bin2hex($m[1]);
    if (!is_file(tg_plik($nazwa)) && count(glob(TG_PRIV . '/d/dni-*.php') ?: []) >= 5000) odp(507, ['blad' => 'pelne']);
    if (!tg_zapisz($nazwa, ['k' => $m[1], 'd' => $dok])) odp(500, ['blad' => 'zapis']);
    odp(200, ['ok' => true]);
}
odp(400, ['blad' => 'sciezka']);

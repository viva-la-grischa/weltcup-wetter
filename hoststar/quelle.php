<?php
// Holt für den Rechner im Browser die Quellen, die keine direkten Abrufe erlauben.
// Nur die fest hinterlegten Adressen sind möglich. Antworten werden 60 Sekunden geteilt.
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex');

function ende($status, $text) {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['error' => true, 'reason' => $text]);
    exit;
}

$ms = 'https://www.meteoschweiz.admin.ch/product/output/versioned/localforecast/v1/';
$srf = 'https://skiworldcup-stmoritz.metweb.ch/';
$q = isset($_GET['q']) && is_string($_GET['q']) ? $_GET['q'] : '';
$v = isset($_GET['v']) && is_string($_GET['v']) ? $_GET['v'] : '';
if ($q === 'piste' && !in_array($v, ['417309208', '417309596', '417308596', '417308790', '4105211', '4105190'], true)) ende(400, 'Ort ungueltig');
if ($q === 'ms-reihe' && !preg_match('/\Aversion__\d{8}_\d{4}\z/', $v)) ende(400, 'Version ungueltig');
$quellen = [
    'ms-version'  => $ms . 'versions.json',
    'ms-reihe'    => $ms . $v . '/de/series/750000.json',
    'wetteralarm' => 'https://my.wetteralarm.ch/v8/pois/140182.json',
    'stationen'   => $srf . 'venues/proxy.php?ids=600068,600069,600070,600071,6791,6797,6779,6792',
    'text'        => $srf . 'data/wetter.html',
    'piste'       => $srf . 'data/punkt_' . $v . '.jpg',
];
if (!isset($quellen[$q])) ende(404, 'Quelle unbekannt');

// $ca: eigene Zertifikatsliste. metweb.ch liefert sein Zwischenzertifikat nicht mit, darum liegt es bei.
function holen($url, $ca = null) {
    if (function_exists('curl_init')) {
        $c = curl_init($url);
        curl_setopt_array($c, [CURLOPT_RETURNTRANSFER => true, CURLOPT_CONNECTTIMEOUT => 8, CURLOPT_TIMEOUT => 20, CURLOPT_ENCODING => '', CURLOPT_USERAGENT => 'Mozilla/5.0 (Wetterseite)']);
        if ($ca) curl_setopt($c, CURLOPT_CAINFO, $ca);
        $t = curl_exec($c);
        $status = curl_getinfo($c, CURLINFO_HTTP_CODE);
        return $t !== false && $status === 200 ? $t : false;
    }
    $k = stream_context_create(['http' => ['timeout' => 20, 'user_agent' => 'Mozilla/5.0 (Wetterseite)'], 'ssl' => $ca ? ['cafile' => $ca] : []]);
    return @file_get_contents($url, false, $k);
}

$datei = sys_get_temp_dir() . '/wetter_' . md5(__DIR__ . '|' . ($q === 'ms-reihe' ? $q : $quellen[$q])) . '.txt';
$kopf = $quellen[$q] . "\n";
$t = null;
if (@filemtime($datei) > time() - 60) {
    $alt = @file_get_contents($datei);
    if (is_string($alt) && strpos($alt, $kopf) === 0) $t = substr($alt, strlen($kopf));
}
if ($t === null) {
    $t = strpos($quellen[$q], $srf) === 0 ? holen($quellen[$q], __DIR__ . '/srf-zertifikat.pem') : false;
    if (!is_string($t)) $t = holen($quellen[$q]);
    if (!is_string($t) || $t === '' || strlen($t) > 4000000) ende(502, 'Quelle nicht erreichbar');
    @file_put_contents($datei, $kopf . $t, LOCK_EX);
}
if ($q === 'piste') {
    if (strncmp($t, "\xFF\xD8\xFF", 3) !== 0) ende(502, 'Kein Bild');
    header('Content-Type: image/jpeg');
    header('Cache-Control: public, max-age=300');
    echo $t;
    exit;
}
// Der Text von SRF geht nie als HTML hinaus
header('Content-Type: ' . ($q === 'text' ? 'text/plain' : 'application/json') . '; charset=utf-8');
echo $t;

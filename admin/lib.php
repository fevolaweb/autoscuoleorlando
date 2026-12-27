<?php
// Area riservata Orlando Autoscuole - funzioni comuni
declare(strict_types=1);
require_once __DIR__ . '/config.php';

const ROOT_DIR    = __DIR__ . '/..';
const DATA_DIR    = __DIR__ . '/dati';
const CONTENT_DIR = ROOT_DIR . '/content';
const IMG_DIR     = ROOT_DIR . '/img';
const PAGES       = ['home', 'chisiamo', 'patenti', 'aule', 'contatti', 'sedi', 'simulatore'];
const MAX_TRIES   = 5;        // tentativi di accesso falliti prima del blocco
const LOCK_SECS   = 900;      // blocco di 15 minuti
const IDLE_SECS   = 7200;     // disconnessione dopo 2 ore di inattività
const MAX_UPLOAD  = 8388608;  // 8 MB per foto
const KEEP_BACKUP = 30;       // versioni precedenti conservate per pagina

function start_secure_session(): void {
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
          || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
    $path = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/admin/x')), '/') . '/';
    session_name('ORLANDO_ADMIN');
    session_set_cookie_params(['lifetime' => 0, 'path' => $path, 'secure' => $https, 'httponly' => true, 'samesite' => 'Strict']);
    ini_set('session.use_strict_mode', '1');
    session_start();
    header('X-Frame-Options: DENY');
    header('X-Content-Type-Options: nosniff');
    header('Referrer-Policy: same-origin');
    header('Cache-Control: no-store');
    if (isset($_SESSION['uid'], $_SESSION['last']) && time() - $_SESSION['last'] > IDLE_SECS) {
        $_SESSION = [];
        session_regenerate_id(true);
    }
    if (isset($_SESSION['uid'])) $_SESSION['last'] = time();
}

function ensure_data_dir(): void {
    foreach ([DATA_DIR, DATA_DIR . '/backup'] as $d) {
        if (!is_dir($d)) mkdir($d, 0750, true);
    }
    $ht = DATA_DIR . '/.htaccess';
    if (!is_file($ht)) {
        file_put_contents($ht, "<IfModule mod_authz_core.c>\nRequire all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\nDeny from all\n</IfModule>\n");
    }
}

// I dati privati sono salvati in file .php che, se aperti dal browser, non mostrano nulla
const GUARD = "<?php http_response_code(404); exit; ?>\n";

function read_private(string $name, $default) {
    $f = DATA_DIR . "/$name.php";
    if (!is_file($f)) return $default;
    $raw = (string) file_get_contents($f);
    if (strpos($raw, GUARD) === 0) $raw = substr($raw, strlen(GUARD));
    $v = json_decode($raw, true);
    return is_array($v) ? $v : $default;
}

function write_private(string $name, array $data): void {
    ensure_data_dir();
    write_atomic(DATA_DIR . "/$name.php", GUARD . json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
}

function write_atomic(string $path, string $data): void {
    $tmp = $path . '.tmp' . bin2hex(random_bytes(4));
    if (file_put_contents($tmp, $data, LOCK_EX) === false) throw new RuntimeException('Scrittura non riuscita');
    if (!rename($tmp, $path)) { @unlink($tmp); throw new RuntimeException('Salvataggio non riuscito'); }
}

function users(): array { return read_private('utenti', []); }
function save_users(array $u): void { write_private('utenti', $u); }

function current_user(): ?array {
    $uid = $_SESSION['uid'] ?? null;
    if (!$uid) return null;
    foreach (users() as $u) if ($u['username'] === $uid) return $u;
    return null;
}

function csrf_token(): string {
    if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(32));
    return $_SESSION['csrf'];
}

function csrf_ok(?string $t): bool {
    return is_string($t) && !empty($_SESSION['csrf']) && hash_equals($_SESSION['csrf'], $t);
}

function client_key(): string { return hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '') . '|orlando'); }

function login_locked(): int {
    $t = read_private('tentativi', []);
    $k = client_key();
    if (isset($t[$k]['until']) && $t[$k]['until'] > time()) return $t[$k]['until'] - time();
    return 0;
}

function login_failed(): void {
    $t = read_private('tentativi', []);
    $k = client_key();
    foreach ($t as $kk => $v) if (($v['until'] ?? 0) < time() - 86400 && ($v['at'] ?? 0) < time() - 86400) unset($t[$kk]);
    $n = ($t[$k]['n'] ?? 0) + 1;
    $t[$k] = ['n' => $n, 'at' => time(), 'until' => $n >= MAX_TRIES ? time() + LOCK_SECS : 0];
    if ($n >= MAX_TRIES) $t[$k]['n'] = 0;
    write_private('tentativi', $t);
}

function login_ok(): void {
    $t = read_private('tentativi', []);
    unset($t[client_key()]);
    write_private('tentativi', $t);
}

function valid_username(string $u): bool { return (bool) preg_match('/^[a-zA-Z0-9._-]{3,32}$/', $u); }
function valid_password(string $p): bool { return mb_strlen($p) >= 10; }

function h(?string $s): string { return htmlspecialchars((string) $s, ENT_QUOTES, 'UTF-8'); }

function content_path(string $page): string {
    if (!in_array($page, PAGES, true)) throw new InvalidArgumentException('Pagina non valida');
    return CONTENT_DIR . "/$page.json";
}

function backup_content(string $page, string $who): void {
    $src = content_path($page);
    if (!is_file($src)) return;
    ensure_data_dir();
    $name = $page . '_' . date('Y-m-d_H-i-s') . '_' . preg_replace('/[^a-zA-Z0-9._-]/', '', $who) . '.json';
    copy($src, DATA_DIR . '/backup/' . $name);
    $all = glob(DATA_DIR . '/backup/' . $page . '_*.json') ?: [];
    sort($all);
    while (count($all) > KEEP_BACKUP) @unlink(array_shift($all));
}

function list_backups(string $page): array {
    content_path($page);
    $all = glob(DATA_DIR . '/backup/' . $page . '_*.json') ?: [];
    rsort($all);
    $out = [];
    foreach ($all as $f) {
        $b = basename($f);
        if (preg_match('/^' . $page . '_(\d{4}-\d{2}-\d{2})_(\d{2})-(\d{2})-(\d{2})_(.*)\.json$/', $b, $m)) {
            $out[] = ['file' => $b, 'quando' => date('d/m/Y H:i', strtotime("$m[1] $m[2]:$m[3]:$m[4]")), 'chi' => $m[5]];
        }
    }
    return $out;
}

function json_out($data, int $code = 200): void {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

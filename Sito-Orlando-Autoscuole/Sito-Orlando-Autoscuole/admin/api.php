<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';
start_secure_session();

$user = current_user();
if (!$user) json_out(['errore' => 'Sessione scaduta: accedi di nuovo.'], 401);

$a = $_GET['a'] ?? '';
$isAdmin = ($user['ruolo'] ?? '') === 'amministratore';
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'POST') {
    if (!csrf_ok($_SERVER['HTTP_X_CSRF'] ?? null)) json_out(['errore' => 'Sessione scaduta: ricarica la pagina.'], 403);
    $ct = $_SERVER['CONTENT_TYPE'] ?? '';
    $in = stripos($ct, 'application/json') === 0 ? json_decode((string) file_get_contents('php://input'), true) : $_POST;
    if (!is_array($in)) $in = [];
}

try {
    switch ($a) {
        case 'load': {
            $page = (string) ($_GET['f'] ?? '');
            $p = content_path($page);
            $data = is_file($p) ? json_decode((string) file_get_contents($p), true) : [];
            json_out(['dati' => $data ?: new stdClass()]);
        }
        case 'save': {
            if ($method !== 'POST') json_out(['errore' => 'Metodo non valido'], 405);
            $page = (string) ($in['f'] ?? '');
            $p = content_path($page);
            $data = $in['dati'] ?? null;
            if (!is_array($data)) json_out(['errore' => 'Dati non validi'], 400);
            $json = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
            if ($json === false || strlen($json) > 1048576) json_out(['errore' => 'Contenuto troppo grande'], 400);
            backup_content($page, $user['username']);
            write_atomic($p, $json . "\n");
            json_out(['ok' => true, 'versioni' => list_backups($page)]);
        }
        case 'backups': {
            json_out(['versioni' => list_backups((string) ($_GET['f'] ?? ''))]);
        }
        case 'restore': {
            if ($method !== 'POST') json_out(['errore' => 'Metodo non valido'], 405);
            $page = (string) ($in['f'] ?? '');
            $p = content_path($page);
            $file = basename((string) ($in['file'] ?? ''));
            $src = DATA_DIR . '/backup/' . $file;
            if (strpos($file, $page . '_') !== 0 || !is_file($src)) json_out(['errore' => 'Versione non trovata'], 404);
            $data = json_decode((string) file_get_contents($src), true);
            if (!is_array($data)) json_out(['errore' => 'Versione danneggiata'], 400);
            backup_content($page, $user['username']);
            write_atomic($p, (string) file_get_contents($src));
            json_out(['ok' => true, 'dati' => $data, 'versioni' => list_backups($page)]);
        }
        case 'upload': {
            if ($method !== 'POST') json_out(['errore' => 'Metodo non valido'], 405);
            $f = $_FILES['foto'] ?? null;
            if (!$f || !is_uploaded_file($f['tmp_name'] ?? '') || ($f['error'] ?? 1) !== UPLOAD_ERR_OK) json_out(['errore' => 'Caricamento non riuscito. La foto è troppo grande?'], 400);
            if ($f['size'] > MAX_UPLOAD) json_out(['errore' => 'La foto supera 8 MB.'], 400);
            $info = @getimagesize($f['tmp_name']);
            $types = [IMAGETYPE_JPEG => 'jpg', IMAGETYPE_PNG => 'png', IMAGETYPE_WEBP => 'webp'];
            if (!$info || !isset($types[$info[2]])) json_out(['errore' => 'Formato non supportato: usa JPG, PNG o WEBP.'], 400);
            if (!is_dir(IMG_DIR)) mkdir(IMG_DIR, 0755, true);
            $ext = $types[$info[2]];
            $name = date('Ymd') . '-' . bin2hex(random_bytes(6)) . '.' . $ext;
            $dest = IMG_DIR . '/' . $name;
            $saved = false;
            // Se possibile ridimensiona (max 2000 px) e ricomprime, togliendo anche i dati nascosti della foto
            if (extension_loaded('gd')) {
                $src = null;
                if ($ext === 'jpg' && function_exists('imagecreatefromjpeg')) $src = @imagecreatefromjpeg($f['tmp_name']);
                if ($ext === 'png' && function_exists('imagecreatefrompng')) $src = @imagecreatefrompng($f['tmp_name']);
                if ($ext === 'webp' && function_exists('imagecreatefromwebp')) $src = @imagecreatefromwebp($f['tmp_name']);
                if ($src) {
                    if ($ext === 'jpg' && function_exists('exif_read_data')) {
                        $o = @exif_read_data($f['tmp_name'])['Orientation'] ?? 1;
                        if ($o == 3) $src = imagerotate($src, 180, 0);
                        if ($o == 6) $src = imagerotate($src, -90, 0);
                        if ($o == 8) $src = imagerotate($src, 90, 0);
                    }
                    $w = imagesx($src); $hh = imagesy($src); $max = 2000;
                    if ($w > $max || $hh > $max) {
                        $r = min($max / $w, $max / $hh);
                        $nw = (int) round($w * $r); $nh = (int) round($hh * $r);
                        $dst = imagecreatetruecolor($nw, $nh);
                        if ($ext !== 'jpg') { imagealphablending($dst, false); imagesavealpha($dst, true); }
                        imagecopyresampled($dst, $src, 0, 0, 0, 0, $nw, $nh, $w, $hh);
                        $src = $dst;
                    }
                    if ($ext === 'jpg') $saved = imagejpeg($src, $dest, 85);
                    if ($ext === 'png') { imagesavealpha($src, true); $saved = imagepng($src, $dest, 6); }
                    if ($ext === 'webp') $saved = imagewebp($src, $dest, 85);
                }
            }
            if (!$saved && !move_uploaded_file($f['tmp_name'], $dest)) json_out(['errore' => 'Impossibile salvare la foto sul server.'], 500);
            @chmod($dest, 0644);
            json_out(['ok' => true, 'percorso' => 'img/' . $name]);
        }
        case 'users': {
            $list = array_map(fn($u) => ['username' => $u['username'], 'nome' => $u['nome'] ?? '', 'ruolo' => $u['ruolo']], users());
            json_out(['utenti' => $isAdmin ? $list : array_values(array_filter($list, fn($u) => $u['username'] === $user['username']))]);
        }
        case 'user_add': {
            if (!$isAdmin) json_out(['errore' => 'Solo un amministratore può aggiungere utenti.'], 403);
            $u = trim((string) ($in['username'] ?? '')); $p = (string) ($in['password'] ?? '');
            $ruolo = ($in['ruolo'] ?? '') === 'amministratore' ? 'amministratore' : 'redattore';
            if (!valid_username($u)) json_out(['errore' => 'Nome utente: da 3 a 32 caratteri, solo lettere, numeri, punto, trattino.'], 400);
            if (!valid_password($p)) json_out(['errore' => 'La password deve avere almeno 10 caratteri.'], 400);
            $all = users();
            foreach ($all as $x) if (strtolower($x['username']) === strtolower($u)) json_out(['errore' => 'Esiste già un utente con questo nome.'], 400);
            $all[] = ['username' => $u, 'nome' => trim((string) ($in['nome'] ?? '')), 'hash' => password_hash($p, PASSWORD_DEFAULT), 'ruolo' => $ruolo];
            save_users($all);
            json_out(['ok' => true]);
        }
        case 'user_del': {
            if (!$isAdmin) json_out(['errore' => 'Solo un amministratore può eliminare utenti.'], 403);
            $u = (string) ($in['username'] ?? '');
            if ($u === $user['username']) json_out(['errore' => 'Non puoi eliminare il tuo stesso account.'], 400);
            $all = array_values(array_filter(users(), fn($x) => $x['username'] !== $u));
            save_users($all);
            json_out(['ok' => true]);
        }
        case 'user_reset': {
            if (!$isAdmin) json_out(['errore' => 'Solo un amministratore può cambiare la password di altri.'], 403);
            $u = (string) ($in['username'] ?? ''); $p = (string) ($in['password'] ?? '');
            if (!valid_password($p)) json_out(['errore' => 'La password deve avere almeno 10 caratteri.'], 400);
            $all = users(); $ok = false;
            foreach ($all as &$x) if ($x['username'] === $u) { $x['hash'] = password_hash($p, PASSWORD_DEFAULT); $ok = true; }
            unset($x);
            if (!$ok) json_out(['errore' => 'Utente non trovato.'], 404);
            save_users($all);
            json_out(['ok' => true]);
        }
        case 'password': {
            $old = (string) ($in['vecchia'] ?? ''); $new = (string) ($in['nuova'] ?? '');
            if (!password_verify($old, $user['hash'])) json_out(['errore' => 'La password attuale non è corretta.'], 400);
            if (!valid_password($new)) json_out(['errore' => 'La nuova password deve avere almeno 10 caratteri.'], 400);
            $all = users();
            foreach ($all as &$x) if ($x['username'] === $user['username']) $x['hash'] = password_hash($new, PASSWORD_DEFAULT);
            unset($x);
            save_users($all);
            json_out(['ok' => true]);
        }
        case 'logout': {
            $_SESSION = [];
            session_regenerate_id(true);
            session_destroy();
            json_out(['ok' => true]);
        }
        default:
            json_out(['errore' => 'Azione sconosciuta'], 400);
    }
} catch (InvalidArgumentException $e) {
    json_out(['errore' => $e->getMessage()], 400);
} catch (Throwable $e) {
    error_log('[admin] ' . $e->getMessage());
    json_out(['errore' => 'Errore del server: riprova tra poco.'], 500);
}

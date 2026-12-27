<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';
start_secure_session();
ensure_data_dir();

$error = '';
$hasUsers = count(users()) > 0;

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $action = $_POST['action'] ?? '';
    if (!csrf_ok($_POST['csrf'] ?? null)) {
        $error = 'Sessione scaduta: riprova.';
    } elseif ($action === 'setup' && !$hasUsers) {
        $u = trim((string) ($_POST['username'] ?? ''));
        $p = (string) ($_POST['password'] ?? '');
        if (!hash_equals(strtoupper(SETUP_CODE), strtoupper(trim((string) ($_POST['codice'] ?? ''))))) { login_failed(); $error = 'Codice di attivazione non corretto.'; }
        elseif (login_locked()) $error = 'Troppi tentativi sbagliati. Riprova tra qualche minuto.';
        elseif (!valid_username($u)) $error = 'Nome utente: da 3 a 32 caratteri, solo lettere, numeri, punto, trattino.';
        elseif (!valid_password($p)) $error = 'La password deve avere almeno 10 caratteri.';
        elseif ($p !== ($_POST['password2'] ?? '')) $error = 'Le due password non coincidono.';
        else {
            save_users([['username' => $u, 'hash' => password_hash($p, PASSWORD_DEFAULT), 'ruolo' => 'amministratore', 'nome' => trim((string) ($_POST['nome'] ?? ''))]]);
            session_regenerate_id(true);
            $_SESSION['uid'] = $u; $_SESSION['last'] = time();
            header('Location: ./'); exit;
        }
    } elseif ($action === 'login' && $hasUsers) {
        if ($wait = login_locked()) {
            $error = 'Troppi tentativi sbagliati. Riprova tra ' . ceil($wait / 60) . ' minuti.';
        } else {
            $u = trim((string) ($_POST['username'] ?? ''));
            $p = (string) ($_POST['password'] ?? '');
            $found = null;
            foreach (users() as $x) if (hash_equals(strtolower($x['username']), strtolower($u))) $found = $x;
            if ($found && password_verify($p, $found['hash'])) {
                login_ok();
                session_regenerate_id(true);
                $_SESSION['uid'] = $found['username']; $_SESSION['last'] = time();
                header('Location: ./'); exit;
            }
            if (!$found) password_verify($p, password_hash('utente-inesistente', PASSWORD_DEFAULT)); // stessi tempi di risposta
            login_failed();
            $error = 'Nome utente o password non corretti.';
        }
    }
}

$user = current_user();
$csrf = csrf_token();
?><!DOCTYPE html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Area riservata · Orlando Autoscuole</title>
<link rel="icon" href="../favicon.png" type="image/png">
<link rel="stylesheet" href="editor.css?v=1">
</head>
<body>
<?php if (!$user): ?>
<main class="auth">
  <form method="post" class="authbox" autocomplete="on">
    <img src="../logo-oriz.png" alt="Orlando Autoscuole" class="authlogo">
    <h1><?= $hasUsers ? 'Area riservata' : 'Crea il primo account' ?></h1>
    <?php if (!$hasUsers): ?><p class="muted">È il primo accesso: crea l'account amministratore. Potrai aggiungere gli altri utenti dal pannello.</p><?php endif; ?>
    <?php if ($error): ?><p class="err" role="alert"><?= h($error) ?></p><?php endif; ?>
    <input type="hidden" name="csrf" value="<?= h($csrf) ?>">
    <input type="hidden" name="action" value="<?= $hasUsers ? 'login' : 'setup' ?>">
    <?php if (!$hasUsers): ?><label>Codice di attivazione<input name="codice" required autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX"></label><label>Il tuo nome<input name="nome" autocomplete="name"></label><?php endif; ?>
    <label>Nome utente<input name="username" required autocomplete="username" autocapitalize="none" spellcheck="false"></label>
    <label>Password<input type="password" name="password" required autocomplete="<?= $hasUsers ? 'current-password' : 'new-password' ?>" minlength="<?= $hasUsers ? 1 : 10 ?>"></label>
    <?php if (!$hasUsers): ?><label>Ripeti la password<input type="password" name="password2" required autocomplete="new-password" minlength="10"></label><?php endif; ?>
    <button type="submit" class="b primary"><?= $hasUsers ? 'Entra' : 'Crea account ed entra' ?></button>
    <a class="muted small" href="../">← Torna al sito</a>
  </form>
</main>
<?php else: ?>
<div id="app" data-csrf="<?= h($csrf) ?>" data-user="<?= h($user['username']) ?>" data-nome="<?= h($user['nome'] ?? '') ?>" data-ruolo="<?= h($user['ruolo']) ?>"></div>
<script src="editor.js?v=1"></script>
<?php endif; ?>
</body>
</html>

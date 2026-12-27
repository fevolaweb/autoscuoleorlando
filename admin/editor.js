// Area riservata Orlando Autoscuole - editor dei contenuti
(() => {
  const app = document.getElementById('app');
  const CSRF = app.dataset.csrf, USER = app.dataset.user, RUOLO = app.dataset.ruolo, NOME = app.dataset.nome || app.dataset.user;
  const ADMIN = RUOLO === 'amministratore';

  // ---------- Schema dei moduli ----------
  const T = (k, l, h) => ({ k, t: 'text', l, h });
  const A = (k, l, h) => ({ k, t: 'area', l, h });
  const I = (k, l, h) => ({ k, t: 'image', l, h });
  const G = (k, l, fields, h) => ({ k, t: 'group', l, fields, h });
  const Lst = (k, l, item, fields, h) => ({ k, t: 'list', l, item, fields, h });
  const FMT = 'Puoi scrivere **parole** tra due asterischi per metterle in grassetto.';
  const ORARIO = 'Es. 09:30-12:30, 15:00-20:00. Lascia vuoto se la sede è chiusa.';

  const SCHEMA = {
    home: { nome: 'Home', desc: 'Apertura, numeri in evidenza, testi del simulatore e riquadri finali.', fields: [
      T('titolo', 'Titolo grande', 'Metti tra *un asterisco* la parte da colorare in giallo. Es. Al volante *da generazioni.*'),
      A('testo', 'Testo sotto il titolo', FMT),
      T('pulsante_principale', 'Pulsante giallo'), T('pulsante_secondario', 'Pulsante bianco'),
      Lst('numeri', 'Numeri in evidenza', 'Numero', [T('numero', 'Numero'), T('testo', 'Descrizione')]),
      G('simulatore', 'Simulatore: testi', [T('etichetta', 'Etichetta gialla'), T('titolo', 'Titolo'), A('testo', 'Testo'), T('fine_titolo', 'Titolo alla fine del quiz'), A('fine_testo', 'Testo alla fine del quiz'), T('nota', 'Nota in piccolo')], 'Le domande del simulatore si cambiano nella sezione "Simulatore".'),
      G('scopri', 'Riquadri "Scopri di più"', [T('etichetta', 'Etichetta gialla'), T('titolo', 'Titolo'),
        Lst('schede', 'Riquadri', 'Riquadro', [T('titolo', 'Titolo'), A('testo', 'Testo'), T('link', 'Testo del collegamento'),
          { k: 'pagina', t: 'select', l: 'Porta alla pagina', opts: [['chi-siamo', 'Chi siamo'], ['patenti', 'Patenti'], ['aule', 'Le aule'], ['contatti', 'Contatti']] }])])
    ]},
    chisiamo: { nome: 'Chi siamo', desc: 'Storia, linea del tempo, persone e associazione UNASCA.', fields: [
      T('testata_titolo', 'Titolo della pagina'), A('testata_testo', 'Sottotitolo della pagina'),
      T('etichetta', 'Etichetta gialla'), T('titolo', 'Titolo della storia'),
      Lst('paragrafi', 'Paragrafi della storia', 'Paragrafo', [A('testo', 'Testo', FMT)]),
      A('citazione', 'Citazione'),
      I('foto_storica', 'Foto storica', 'Una foto d\'epoca del papà o della prima sede. Se vuota, non compare.'), T('didascalia', 'Didascalia della foto'),
      Lst('tappe', 'Linea del tempo', 'Tappa', [T('anno', 'Anno'), T('titolo', 'Titolo'), A('testo', 'Testo')]),
      T('team_titolo', 'Titolo della sezione persone'),
      Lst('persone', 'Persone', 'Persona', [T('nome', 'Nome e cognome'), T('ruolo', 'Ruolo'), A('testo', 'Descrizione', FMT), I('foto', 'Foto', 'Meglio una foto verticale o quadrata. Se vuota, compaiono le iniziali.')]),
      G('unasca', 'Riquadro UNASCA', [T('etichetta', 'Scritta piccola sul badge'), T('titolo', 'Titolo'), A('testo', 'Testo', FMT), I('logo', 'Logo UNASCA', 'Facoltativo: il logo ufficiale, se avete il permesso di usarlo.')])
    ]},
    patenti: { nome: 'Patenti', desc: 'Categorie di patenti, percorso, servizi, bonus e domande frequenti.', fields: [
      T('testata_titolo', 'Titolo della pagina'), A('testata_testo', 'Sottotitolo della pagina'),
      T('etichetta', 'Etichetta gialla'), T('titolo', 'Titolo'), A('testo', 'Testo introduttivo', FMT), A('rinnovi', 'Fascia "Rinnovi"'),
      Lst('gruppi', 'Gruppi di patenti', 'Gruppo', [T('nome', 'Nome del gruppo'), A('descrizione', 'Descrizione', FMT),
        Lst('voci', 'Voci', 'Voce', [T('sigla', 'Sigla', 'Es. B, CQC. Lascia vuoto per una voce senza riquadro nero.'), A('testo', 'Descrizione')])]),
      G('percorso', 'Percorso (le tappe)', [T('etichetta', 'Etichetta gialla'), T('titolo', 'Titolo'), A('testo', 'Testo'),
        Lst('tappe', 'Tappe', 'Tappa', [T('titolo', 'Titolo'), A('testo', 'Testo')])]),
      G('servizi', 'Servizi', [T('etichetta', 'Etichetta gialla'), T('titolo', 'Titolo'), A('testo', 'Testo', FMT),
        Lst('schede', 'Schede dei servizi', 'Scheda', [T('nome', 'Nome della scheda'), A('descrizione', 'Descrizione'),
          Lst('voci', 'Voci', 'Voce', [T('titolo', 'Titolo'), T('testo', 'Descrizione breve')])])]),
      G('teoria', 'Riquadro giallo "Teoria"', [T('titolo', 'Titolo'), A('testo', 'Testo'), T('pulsante', 'Pulsante')]),
      G('bonus', 'Riquadro "Bonus"', [T('evidenza', 'Scritta grande gialla'), T('titolo', 'Titolo'), A('testo', 'Testo'), T('pulsante', 'Pulsante')]),
      G('faq', 'Domande frequenti', [T('etichetta', 'Etichetta gialla'), T('titolo', 'Titolo'),
        Lst('domande', 'Domande', 'Domanda', [T('domanda', 'Domanda'), A('risposta', 'Risposta', FMT)])])
    ]},
    aule: { nome: 'Le aule', desc: 'Le foto delle sedi: aule, postazioni quiz, auto.', fields: [
      T('testata_titolo', 'Titolo della pagina'), A('testata_testo', 'Sottotitolo della pagina'),
      Lst('sedi', 'Gallerie per sede', 'Galleria', [T('sede', 'Nome della sede', 'Deve essere uguale al nome della sede in "Sedi e orari".'),
        Lst('foto', 'Foto', 'Foto', [I('immagine', 'Foto'), T('titolo', 'Didascalia')])])
    ]},
    contatti: { nome: 'Contatti', desc: 'Testi della pagina contatti e invito a passare in sede.', fields: [
      T('testata_titolo', 'Titolo della pagina'), A('testata_testo', 'Sottotitolo della pagina'),
      T('etichetta', 'Etichetta gialla'), T('titolo', 'Titolo della sezione sedi'), A('testo', 'Testo della sezione sedi'),
      G('visita', 'Sezione "Passa a trovarci"', [T('etichetta', 'Etichetta gialla'), T('titolo', 'Titolo'), A('testo', 'Testo'), A('nota', 'Nota in piccolo')])
    ]},
    sedi: { nome: 'Sedi e orari', desc: 'Indirizzi, telefoni, orari e dati legali. Gli orari si aggiornano ovunque nel sito.', fields: [
      Lst('sedi', 'Sedi', 'Sede', [T('nome', 'Nome della sede'), T('sottotitolo', 'Sottotitolo', 'Es. Sede storica'), T('indirizzo', 'Via e numero civico'), T('cap', 'CAP e città', 'Es. 90049 Terrasini (PA)'),
        T('telefono', 'Telefono'), T('link_mappa', 'Link Google Maps', 'Facoltativo. Se vuoto, il sito lo crea dall\'indirizzo.'),
        G('orari', 'Orari di apertura', [T('lunedi', 'Lunedì', ORARIO), T('martedi', 'Martedì', ORARIO), T('mercoledi', 'Mercoledì', ORARIO), T('giovedi', 'Giovedì', ORARIO), T('venerdi', 'Venerdì', ORARIO), T('sabato', 'Sabato', ORARIO), T('domenica', 'Domenica', ORARIO)]),
        T('ragione_sociale', 'Ragione sociale'), T('dati_legali', 'P.IVA e altri dati legali'), T('email', 'Email'), T('pec', 'PEC')]),
      T('motto_footer', 'Frase nel footer')
    ]},
    simulatore: { nome: 'Simulatore', desc: 'Le domande vero/falso: a ogni giro il sito ne estrae 5 a caso.', fields: [
      Lst('domande', 'Domande', 'Domanda', [A('domanda', 'Domanda', 'Copia il testo esatto della banca dati ministeriale.'), { k: 'vero', t: 'bool', l: 'La risposta giusta è VERO', h: 'Togli la spunta se la risposta giusta è FALSO.' }, A('spiegazione', 'Spiegazione mostrata dopo la risposta')])
    ]}
  };

  // ---------- Utilità ----------
  const el = (tag, attrs = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') n.className = v; else if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (k === 'text') n.textContent = v; else n.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat()) if (c != null && c !== false) n.append(c.nodeType ? c : document.createTextNode(c));
    return n;
  };
  const api = async (a, opts = {}) => {
    const r = await fetch('api.php?a=' + a + (opts.q || ''), {
      method: opts.body ? 'POST' : 'GET', credentials: 'same-origin',
      headers: opts.body instanceof FormData ? { 'X-CSRF': CSRF } : opts.body ? { 'X-CSRF': CSRF, 'Content-Type': 'application/json' } : {},
      body: opts.body instanceof FormData ? opts.body : opts.body ? JSON.stringify(opts.body) : undefined
    });
    let j = {}; try { j = await r.json(); } catch (e) {}
    if (r.status === 401) { location.reload(); throw new Error(j.errore || 'Sessione scaduta'); }
    if (!r.ok || j.errore) throw new Error(j.errore || 'Errore di rete');
    return j;
  };
  const blank = f => f.t === 'list' ? [] : f.t === 'group' ? Object.fromEntries(f.fields.map(x => [x.k, blank(x)])) : f.t === 'bool' ? false : f.t === 'select' ? f.opts[0][0] : '';
  const imgOk = p => /^\/?img\/[\w.\-\/]+\.(jpe?g|png|webp|gif)$/i.test(p || '') && !String(p).includes('..');
  let uid = 0;

  // ---------- Stato ----------
  let current = null, data = null, dirty = false;
  const setDirty = v => { dirty = v; saveBtn.disabled = !v; status.textContent = v ? 'Modifiche non salvate' : 'Tutto salvato'; status.className = 'status' + (v ? ' warn' : ''); };
  window.addEventListener('beforeunload', e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

  const toast = (msg, bad) => { const t = el('div', { class: 'toast' + (bad ? ' bad' : ''), role: 'status', text: msg }); document.body.append(t); setTimeout(() => t.remove(), 3800); };

  // ---------- Campi ----------
  const field = (f, obj) => {
    const id = 'f' + (++uid);
    if (obj[f.k] === undefined) obj[f.k] = blank(f);
    const help = f.h ? el('small', { class: 'help', text: f.h }) : null;
    if (f.t === 'text' || f.t === 'area') {
      const inp = f.t === 'text' ? el('input', { id, type: 'text', value: obj[f.k] ?? '' }) : el('textarea', { id, rows: 3 });
      if (f.t === 'area') { inp.value = obj[f.k] ?? ''; const fit = () => { inp.style.height = 'auto'; inp.style.height = Math.min(inp.scrollHeight + 2, 480) + 'px'; }; inp.addEventListener('input', fit); requestAnimationFrame(fit); }
      inp.addEventListener('input', () => { obj[f.k] = inp.value; setDirty(true); refreshTitles(); });
      return el('div', { class: 'fld' }, el('label', { for: id, text: f.l }), inp, help);
    }
    if (f.t === 'bool') {
      const inp = el('input', { id, type: 'checkbox' }); inp.checked = !!obj[f.k];
      inp.addEventListener('change', () => { obj[f.k] = inp.checked; setDirty(true); });
      return el('div', { class: 'fld chk' }, el('label', { for: id }, inp, ' ', f.l), help);
    }
    if (f.t === 'select') {
      const s = el('select', { id }, f.opts.map(([v, l]) => { const o = el('option', { value: v, text: l }); if (obj[f.k] === v) o.selected = true; return o; }));
      s.addEventListener('change', () => { obj[f.k] = s.value; setDirty(true); });
      return el('div', { class: 'fld' }, el('label', { for: id, text: f.l }), s, help);
    }
    if (f.t === 'image') {
      const prev = el('div', { class: 'imgprev' });
      const draw = () => {
        prev.replaceChildren(imgOk(obj[f.k]) ? el('img', { src: '../' + String(obj[f.k]).replace(/^\//, ''), alt: '' }) : el('span', { text: 'Nessuna foto' }));
        rm.hidden = !obj[f.k];
      };
      const file = el('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', class: 'vh', id });
      const up = el('label', { for: id, class: 'b', text: 'Carica foto' });
      const rm = el('button', { type: 'button', class: 'b ghost', text: 'Rimuovi', onclick: () => { obj[f.k] = ''; setDirty(true); draw(); } });
      file.addEventListener('change', async () => {
        const fl = file.files[0]; if (!fl) return;
        if (fl.size > 8 * 1024 * 1024) { toast('La foto supera 8 MB: rimpiccioliscila e riprova.', true); return; }
        up.textContent = 'Caricamento…'; up.classList.add('busy');
        try {
          const fd = new FormData(); fd.append('foto', fl);
          const r = await api('upload', { body: fd });
          obj[f.k] = r.percorso; setDirty(true); draw(); toast('Foto caricata. Ricordati di salvare.');
        } catch (e) { toast(e.message, true); }
        up.textContent = 'Carica foto'; up.classList.remove('busy'); file.value = '';
      });
      draw();
      return el('div', { class: 'fld' }, el('span', { class: 'lbl', text: f.l }), el('div', { class: 'imgrow' }, prev, el('div', { class: 'imgbtns' }, file, up, rm)), help);
    }
    if (f.t === 'group') {
      if (typeof obj[f.k] !== 'object' || Array.isArray(obj[f.k]) || !obj[f.k]) obj[f.k] = blank(f);
      return el('details', { class: 'grp' }, el('summary', {}, el('span', { text: f.l })), help, el('div', { class: 'grpbody' }, f.fields.map(x => field(x, obj[f.k]))));
    }
    if (f.t === 'list') {
      if (!Array.isArray(obj[f.k])) obj[f.k] = [];
      const arr = obj[f.k];
      const box = el('div', { class: 'items' });
      const titleOf = (it, i) => { const ff = f.fields.find(x => x.t === 'text' || x.t === 'area'); const v = ff ? String(it[ff.k] || '').trim() : ''; return v ? (v.length > 70 ? v.slice(0, 70) + '…' : v) : `${f.item} ${i + 1}`; };
      const render = () => {
        box.replaceChildren(...arr.map((it, i) => {
          const head = el('summary', {}, el('span', { class: 'ititle', 'data-i': i, text: titleOf(it, i) }),
            el('span', { class: 'iacts' },
              el('button', { type: 'button', class: 'ib', title: 'Sposta su', 'aria-label': 'Sposta su', disabled: i === 0, onclick: e => { e.preventDefault(); [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; setDirty(true); render(); } }, '↑'),
              el('button', { type: 'button', class: 'ib', title: 'Sposta giù', 'aria-label': 'Sposta giù', disabled: i === arr.length - 1, onclick: e => { e.preventDefault(); [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]]; setDirty(true); render(); } }, '↓'),
              el('button', { type: 'button', class: 'ib del', title: 'Elimina', 'aria-label': 'Elimina', onclick: e => { e.preventDefault(); if (confirm(`Eliminare "${titleOf(it, i)}"?`)) { arr.splice(i, 1); setDirty(true); render(); } } }, '✕')));
          const d = el('details', { class: 'item' }, head, el('div', { class: 'itembody' }, f.fields.map(x => field(x, it))));
          d._it = it; d._i = i; d._title = titleOf;
          return d;
        }));
      };
      render();
      const add = el('button', { type: 'button', class: 'b add', text: '+ Aggiungi ' + f.item.toLowerCase(), onclick: () => {
        const it = Object.fromEntries(f.fields.map(x => [x.k, blank(x)])); arr.push(it); setDirty(true); render();
        const last = box.lastElementChild; if (last) { last.open = true; last.scrollIntoView({ block: 'center' }); const inp = last.querySelector('input,textarea'); if (inp) inp.focus(); }
      } });
      box._render = render;
      return el('div', { class: 'fld lst' }, el('div', { class: 'lsthead' }, el('span', { class: 'lbl', text: f.l }), el('span', { class: 'count', text: arr.length ? `${arr.length}` : '' })), help, box, add);
    }
    return el('div');
  };
  const refreshTitles = () => {
    for (const d of form.querySelectorAll('details.item')) {
      const t = d.querySelector(':scope > summary .ititle'); if (t && d._it) t.textContent = d._title(d._it, d._i);
    }
  };

  // ---------- Layout ----------
  const nav = el('nav', { class: 'side', 'aria-label': 'Sezioni' });
  const form = el('div', { class: 'form' });
  const title = el('h1'), desc = el('p', { class: 'muted' });
  const status = el('span', { class: 'status', text: '' });
  const saveBtn = el('button', { type: 'button', class: 'b primary', text: 'Salva modifiche', disabled: true, onclick: () => save() });
  const versSel = el('select', { 'aria-label': 'Versioni precedenti' });
  const restoreBtn = el('button', { type: 'button', class: 'b ghost', text: 'Ripristina', onclick: () => restore() });
  const vers = el('div', { class: 'vers' }, el('label', { text: 'Versioni precedenti' }), el('div', { class: 'versrow' }, versSel, restoreBtn));
  const bar = el('div', { class: 'savebar' }, status, saveBtn);
  const main = el('main', { class: 'main' }, el('div', { class: 'head' }, el('div', {}, title, desc)), form, vers, bar);
  const top = el('header', { class: 'top' },
    el('a', { href: '../', target: '_blank', rel: 'noopener', class: 'toplogo', title: 'Apri il sito' }, el('img', { src: '../logo-oriz.png', alt: 'Orlando Autoscuole' })),
    el('span', { class: 'who', text: 'Ciao, ' + NOME }),
    el('a', { href: '../', target: '_blank', rel: 'noopener', class: 'b ghost sm site', text: 'Vedi il sito ↗' }),
    el('button', { type: 'button', class: 'b ghost sm', text: 'Esci', onclick: async () => { if (dirty && !confirm('Ci sono modifiche non salvate. Uscire lo stesso?')) return; dirty = false; try { await api('logout', { body: {} }); } catch (e) {} location.reload(); } }));
  app.append(top, el('div', { class: 'layout' }, nav, main));

  const items = [...Object.entries(SCHEMA).map(([k, s]) => [k, s.nome]), ['_account', ADMIN ? 'Utenti e password' : 'La mia password']];
  const navBtns = {};
  for (const [k, l] of items) {
    navBtns[k] = el('button', { type: 'button', class: 'navb' + (k === '_account' ? ' acc' : ''), text: l, onclick: () => go(k) });
    nav.append(navBtns[k]);
  }

  const go = async k => {
    if (k === current) return;
    if (dirty && !confirm('Ci sono modifiche non salvate in questa sezione. Vuoi abbandonarle?')) return;
    for (const [kk, b] of Object.entries(navBtns)) b.setAttribute('aria-current', kk === k ? 'page' : 'false');
    current = k; setDirty(false);
    form.replaceChildren(el('p', { class: 'muted', text: 'Caricamento…' }));
    location.hash = k;
    if (k === '_account') return account();
    const s = SCHEMA[k];
    title.textContent = s.nome; desc.textContent = s.desc; bar.hidden = false; vers.hidden = false;
    try {
      const r = await api('load', { q: '&f=' + k });
      data = r.dati && typeof r.dati === 'object' ? r.dati : {};
      form.replaceChildren(...s.fields.map(f => field(f, data)));
      setDirty(false);
      loadVers();
    } catch (e) { form.replaceChildren(el('p', { class: 'err', text: e.message })); }
    main.scrollTop = 0; window.scrollTo(0, 0);
  };

  const save = async () => {
    saveBtn.disabled = true; saveBtn.textContent = 'Salvataggio…';
    try {
      const r = await api('save', { body: { f: current, dati: data } });
      setDirty(false); fillVers(r.versioni); toast('Salvato! Le modifiche sono già online.');
    } catch (e) { toast(e.message, true); saveBtn.disabled = false; }
    saveBtn.textContent = 'Salva modifiche';
  };
  document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); if (dirty) save(); } });

  const fillVers = list => {
    versSel.replaceChildren(el('option', { value: '', text: list && list.length ? 'Scegli una versione…' : 'Nessuna versione precedente' }),
      ...(list || []).map(v => el('option', { value: v.file, text: `${v.quando} · ${v.chi}` })));
    restoreBtn.disabled = !(list && list.length);
  };
  const loadVers = async () => { try { fillVers((await api('backups', { q: '&f=' + current })).versioni); } catch (e) {} };
  const restore = async () => {
    const f = versSel.value; if (!f) return;
    if (!confirm('Ripristinare questa versione? La versione attuale verrà comunque conservata.')) return;
    try {
      const r = await api('restore', { body: { f: current, file: f } });
      data = r.dati; form.replaceChildren(...SCHEMA[current].fields.map(x => field(x, data))); setDirty(false); fillVers(r.versioni);
      toast('Versione ripristinata e già online.');
    } catch (e) { toast(e.message, true); }
  };

  // ---------- Account ----------
  const account = async () => {
    title.textContent = ADMIN ? 'Utenti e password' : 'La mia password';
    desc.textContent = ADMIN ? 'Aggiungi o togli chi può modificare il sito e cambia la tua password.' : 'Cambia la password con cui entri nell\'area riservata.';
    bar.hidden = true; vers.hidden = true;
    const msg = (box, t, bad) => { box.textContent = t; box.className = bad ? 'err' : 'ok'; };
    const pw = (() => {
      const o = el('input', { type: 'password', autocomplete: 'current-password', id: 'pwo' }), n = el('input', { type: 'password', autocomplete: 'new-password', id: 'pwn', minlength: 10 }), m = el('p');
      const f = el('form', { class: 'card', onsubmit: async e => { e.preventDefault(); try { await api('password', { body: { vecchia: o.value, nuova: n.value } }); msg(m, 'Password cambiata.'); o.value = n.value = ''; } catch (er) { msg(m, er.message, true); } } },
        el('h2', { text: 'Cambia la tua password' }),
        el('div', { class: 'fld' }, el('label', { for: 'pwo', text: 'Password attuale' }), o),
        el('div', { class: 'fld' }, el('label', { for: 'pwn', text: 'Nuova password (almeno 10 caratteri)' }), n),
        el('button', { type: 'submit', class: 'b primary', text: 'Cambia password' }), m);
      return f;
    })();
    const parts = [pw];
    if (ADMIN) {
      const list = el('div', { class: 'users' });
      const loadU = async () => {
        const r = await api('users');
        list.replaceChildren(...r.utenti.map(u => el('div', { class: 'user' },
          el('div', {}, el('b', { text: u.nome || u.username }), el('small', { text: ` ${u.username} · ${u.ruolo}${u.username === USER ? ' · sei tu' : ''}` })),
          u.username === USER ? el('span') : el('div', { class: 'uacts' },
            el('button', { type: 'button', class: 'b ghost sm', text: 'Nuova password', onclick: async () => { const p = prompt(`Nuova password per ${u.username} (almeno 10 caratteri):`); if (!p) return; try { await api('user_reset', { body: { username: u.username, password: p } }); toast('Password aggiornata. Comunicala a ' + (u.nome || u.username) + '.'); } catch (e) { toast(e.message, true); } } }),
            el('button', { type: 'button', class: 'b ghost sm danger', text: 'Elimina', onclick: async () => { if (!confirm(`Eliminare l'utente ${u.username}?`)) return; try { await api('user_del', { body: { username: u.username } }); loadU(); toast('Utente eliminato.'); } catch (e) { toast(e.message, true); } } })))));
      };
      const nn = el('input', { id: 'nun', autocomplete: 'off' }), un = el('input', { id: 'nuu', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false' }), up = el('input', { id: 'nup', type: 'password', autocomplete: 'new-password', minlength: 10 });
      const ur = el('select', { id: 'nur' }, el('option', { value: 'redattore', text: 'Redattore: modifica i contenuti' }), el('option', { value: 'amministratore', text: 'Amministratore: anche gli utenti' }));
      const m = el('p');
      const addF = el('form', { class: 'card', onsubmit: async e => { e.preventDefault(); try { await api('user_add', { body: { nome: nn.value, username: un.value, password: up.value, ruolo: ur.value } }); msg(m, `Utente ${un.value} creato. Comunicagli nome utente e password.`); nn.value = un.value = up.value = ''; loadU(); } catch (er) { msg(m, er.message, true); } } },
        el('h2', { text: 'Aggiungi un utente' }),
        el('div', { class: 'fld' }, el('label', { for: 'nun', text: 'Nome (es. Eliana Orlando)' }), nn),
        el('div', { class: 'fld' }, el('label', { for: 'nuu', text: 'Nome utente (es. eliana)' }), un),
        el('div', { class: 'fld' }, el('label', { for: 'nup', text: 'Password (almeno 10 caratteri)' }), up),
        el('div', { class: 'fld' }, el('label', { for: 'nur', text: 'Permessi' }), ur),
        el('button', { type: 'submit', class: 'b primary', text: 'Crea utente' }), m);
      parts.unshift(el('div', { class: 'card' }, el('h2', { text: 'Chi può entrare' }), list), addF);
      loadU().catch(e => toast(e.message, true));
    }
    form.replaceChildren(...parts);
  };

  const start = location.hash.slice(1);
  go(items.some(([k]) => k === start) ? start : 'home');
})();

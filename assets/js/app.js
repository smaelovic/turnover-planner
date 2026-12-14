/* ==========================================================================
   Turnover Planner — screens. Logic lives in core.js (tested).
   ========================================================================== */
(function () {
  'use strict';
  var TP = window.TP;
  var S = TP.load(window.localStorage);
  var now0 = new Date();
  var ui = { prop: '', range: 7, my: { y: now0.getFullYear(), m: now0.getMonth() }, past: false };
  var $app = document.getElementById('app');

  /* ---------- Helpers ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function persist() {
    try { TP.save(window.localStorage, S); }
    catch (e) { toast('Could not save on this device. Storage may be full or blocked.'); }
  }
  function commit() { persist(); render(); }
  function today() { return TP.today(); }
  var I = {
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    cal: '<rect x="3" y="4.5" width="18" height="16.5" rx="2.5"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
    bed: '<path d="M3 18V6M3 13h18v5M21 13a3 3 0 0 0-3-3h-7v3"/><circle cx="7" cy="10.5" r="1.8"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    chev: '<path d="M6 9l6 6 6-6"/>',
    left: '<path d="M15 18l-6-6 6-6"/>', right: '<path d="M9 18l6-6-6-6"/>',
    warn: '<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>',
    share: '<path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M16 6l-4-4-4 4M12 2v14"/>',
    copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    print: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    chat: '<path d="M21 11.5a8.4 8.4 0 0 1-12.3 7.4L3 21l2-5.5A8.4 8.4 0 1 1 21 11.5z"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    out: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H3"/>',
    in: '<path d="M9 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3M14 7l-5 5 5 5M9 12h12"/>',
    broom: '<path d="M19 3 11.5 10.5"/><path d="M9.5 9.5l5 5-1.4 1.4c-1.6 1.6-3.6 2.6-5.8 3L4 20l1.1-3.3c.4-2.2 1.4-4.2 3-5.8z"/><path d="M7 17l2-2"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
    house: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9v12h14V9"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    sync: '<path d="M21 12a9 9 0 0 1-15.5 6.2M3 12A9 9 0 0 1 18.5 5.8"/><path d="M21 3v6h-6M3 21v-6h6"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>'
  };
  function ico(name, cls) { return '<svg class="' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + I[name] + '</svg>'; }
  var LOGO = '<svg class="logo" viewBox="0 0 200 200" aria-hidden="true"><defs><linearGradient id="lg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#14B8A6"/><stop offset=".55" stop-color="#3EE6B0"/><stop offset="1" stop-color="#8CFAD6"/></linearGradient></defs><path d="M30 170 C26 92 74 34 172 28 C176 118 124 170 30 170 Z" fill="url(#lg)"/><g fill="none" stroke="#0B1F2A" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"><rect x="60" y="82" width="70" height="60" rx="10"/><path d="M60 103h70M80 70v18M110 70v18"/></g></svg>';

  var toastTimer;
  function toast(msg) {
    var old = document.querySelector('.toast'); if (old) old.remove();
    var t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
    document.body.appendChild(t); clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.remove(); }, 2800);
  }

  /* ---------- Sheet ---------- */
  var sheetEl = null, sheetCleanup = null, lastFocus = null;
  function openSheet(title, body, onMount, onClose) {
    closeSheet(true);
    lastFocus = document.activeElement;
    sheetEl = document.createElement('div'); sheetEl.className = 'scrim';
    sheetEl.innerHTML = '<div class="sheet" role="dialog" aria-modal="true" aria-label="' + esc(title) + '"><div class="grab"></div><div class="sheet-head"><h2>' + esc(title) + '</h2><button class="icon-btn" data-close aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div><div class="sheet-body">' + body + '</div></div>';
    document.body.appendChild(sheetEl); document.body.classList.add('sheet-open');
    sheetEl.addEventListener('click', function (e) { if (e.target === sheetEl || e.target.closest('[data-close]')) closeSheet(); });
    sheetCleanup = onClose || null;
    var sh = sheetEl.querySelector('.sheet');
    if (onMount) onMount(sh);
    var f = sh.querySelector('[autofocus]') || sh.querySelector('[data-close]'); if (f) f.focus();
    return sh;
  }
  function closeSheet(silent) {
    if (!sheetEl) return;
    sheetEl.remove(); sheetEl = null; document.body.classList.remove('sheet-open');
    var c = sheetCleanup; sheetCleanup = null; if (c && !silent) c();
    if (lastFocus && lastFocus.focus && document.contains(lastFocus)) lastFocus.focus();
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && sheetEl) closeSheet(); });

  /* ---------- Sharing ---------- */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text).then(function () { toast('Copied. Paste it in a text or email.'); }, function () { fallbackCopy(text); });
    fallbackCopy(text);
  }
  function fallbackCopy(text) {
    var ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select(); var okc = false; try { okc = document.execCommand('copy'); } catch (e) { /* ignore */ }
    ta.remove(); toast(okc ? 'Copied. Paste it in a text or email.' : 'Select the text and copy it.');
  }
  function shareText(text, title) {
    if (navigator.share) { navigator.share({ title: title, text: text }).catch(function () { }); return; }
    copyText(text);
  }
  function whatsapp(text) { window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener'); }
  function sms(text) { location.href = 'sms:' + (/iPhone|iPad|Mac/i.test(navigator.userAgent) ? '&' : '?') + 'body=' + encodeURIComponent(text); }
  function printText(title, text) {
    var p = document.getElementById('print'); p.innerHTML = '<h1>' + esc(title) + '</h1>' + esc(text);
    window.print();
  }
  function downloadFile(name, text, type) {
    type = type || 'application/json';
    var blob = new Blob([text], { type: type });
    try {
      var file = new File([blob], name, { type: type });
      if (navigator.canShare && navigator.share && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: name }).catch(function () { }); return;
      }
    } catch (e) { /* File not supported: download instead */ }
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  function shareButtons(kind) {
    return '<div class="btn-row"><button class="btn" data-sh="wa-' + kind + '">' + ico('chat') + 'WhatsApp</button><button class="btn light" data-sh="sms-' + kind + '">' + ico('chat') + 'Text</button></div>' +
      '<div class="btn-row"><button class="btn ghost small" data-sh="share-' + kind + '">' + ico('share') + 'Share</button><button class="btn ghost small" data-sh="copy-' + kind + '">' + ico('copy') + 'Copy</button><button class="btn ghost small" data-sh="print-' + kind + '">' + ico('print') + 'Print or PDF</button></div>';
  }
  function bindShare(root, kind, title, getText) {
    root.querySelectorAll('[data-sh$="-' + kind + '"]').forEach(function (b) {
      b.addEventListener('click', function () {
        var a = b.getAttribute('data-sh').split('-')[0], text = typeof getText === 'function' ? getText() : getText;
        if (a === 'share') shareText(text, title); else if (a === 'wa') whatsapp(text); else if (a === 'sms') sms(text); else if (a === 'copy') copyText(text); else printText(title, text);
      });
    });
  }
  function openChecklist(link) {
    if (!link) return;
    window.open(link.replace(/#.*$/, '') + '#/clean', '_blank', 'noopener');
  }

  /* ---------- Router ---------- */
  var ROUTES = ['home', 'month', 'stays', 'setup', 'received'];
  function route() { var h = (location.hash || '#/home').slice(2).split('?')[0]; return ROUTES.indexOf(h) >= 0 ? h : 'home'; }
  window.addEventListener('hashchange', function () { render(); window.scrollTo(0, 0); });

  function render() {
    if (!S.started || (!S.props.length && !S.received)) { renderWelcome(); return; }
    var r = route();
    if (!S.props.length) r = 'received';
    if (r === 'received' && !S.received) r = 'home';
    if (ui.prop && !TP.getProp(S, ui.prop)) ui.prop = '';
    var html = r === 'home' ? viewHome() : r === 'month' ? viewMonth() : r === 'stays' ? viewStays() : r === 'setup' ? viewSetup() : viewReceived();
    $app.innerHTML = html + (S.props.length ? nav(r) : '');
    document.body.classList.toggle('no-nav', !S.props.length);
    document.title = { home: 'Turnover Planner', month: 'Month · Turnover Planner', stays: 'Stays · Turnover Planner', setup: 'Setup · Turnover Planner', received: 'Your cleanings · Turnover Planner' }[r];
    bind(r);
  }

  function nav(r) {
    var sm = TP.summary(S, today(), 1);
    var t = function (id, label, icon, extra) {
      var on = r === id || (r === 'received' && id === 'home');
      return '<a href="#/' + id + '" class="' + (on ? 'active' : '') + '"' + (on ? ' aria-current="page"' : '') + '><span class="nav-ico">' + ico(icon) + (extra || '') + '</span>' + label + '</a>';
    };
    return '<nav class="nav" aria-label="Main"><div class="nav-in">' +
      t('home', 'Schedule', 'list', sm.todo ? '<span class="badge" aria-label="' + sm.todo + ' cleanings today">' + sm.todo + '</span>' : '') +
      t('month', 'Month', 'cal') + t('stays', 'Stays', 'bed') + t('setup', 'Setup', 'gear') + '</div></nav>';
  }

  function propFilter() {
    if (S.props.length < 2) return '';
    var opts = '<option value="">All rentals</option>' + S.props.map(function (p) { return '<option value="' + p.id + '"' + (p.id === ui.prop ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join('');
    return '<div class="prop-pick"><label class="sr-only" for="prop-sel">Rental</label><select id="prop-sel">' + opts + '</select></div>';
  }
  function topBar(title, sub, filter) {
    var f = filter ? propFilter() : '';
    return '<header class="top">' + LOGO + '<div><h1>' + esc(title) + '</h1>' + (f || (sub ? '<div class="sub">' + esc(sub) + '</div>' : '')) + '</div></header>';
  }
  function dot(color) { return '<i class="pdot" style="background:' + esc(color) + '"></i>'; }

  /* ---------- Welcome ---------- */
  function renderWelcome() {
    document.body.classList.remove('no-nav');
    $app.innerHTML = '<main class="welcome">' + LOGO +
      '<h1>Turnover <span>Planner</span></h1><p class="lead">Check-outs, cleanings and check-ins for your vacation rentals, on one simple schedule. On your phone, in your browser.</p>' +
      '<div class="feat"><div><i>' + ico('list') + '</i>Every turnover on one list, day by day</div><div><i>' + ico('bolt') + '</i>Same-day check-ins flagged automatically</div><div><i>' + ico('sync') + '</i>Import your Airbnb or Vrbo calendar file</div><div><i>' + ico('chat') + '</i>Send the schedule to your cleaner by WhatsApp or text</div></div>' +
      '<label class="field">Name of your rental<input id="w-name" placeholder="e.g. Lakeview Cabin" maxlength="60" autocomplete="off"></label>' +
      '<button class="btn block" id="w-start">Start planning</button>' +
      '<button class="btn ghost block" id="w-demo">Explore with sample data</button>' +
      '<button class="link" id="w-import" style="align-self:center">I have a schedule from my host, or a backup</button>' +
      '<p class="fine">No account · No subscription · Works offline<br>Your data stays on this device.</p></main>';
    document.getElementById('w-start').onclick = function () {
      var keep = S.received;
      var p = TP.newProperty(document.getElementById('w-name').value.trim() || 'My rental', 0);
      S = TP.emptyState(); S.received = keep; S.props.push(p); S.started = true; location.hash = '#/home'; commit();
      toast('Ready. Add your first stay or import your calendar.');
    };
    document.getElementById('w-demo').onclick = function () { S = TP.sampleState(); ui.prop = ''; location.hash = '#/home'; commit(); toast('Sample data loaded. Erase it in Setup when you are ready.'); };
    document.getElementById('w-import').onclick = pickImport;
  }

  /* ---------- Schedule (home) ---------- */
  function evRow(it) {
    var p = it.prop;
    if (it.type === 'clean') {
      var c = it.cleaning;
      var tag = c.done ? '<span class="tag">Done</span>' : c.sameDay ? '<span class="tag warn">' + ico('bolt', 'tag-ico') + 'Same day</span>' : !c.cleaner ? '<span class="tag bad">No cleaner</span>' : '';
      return '<button class="ev clean' + (c.done ? ' is-done' : '') + (c.sameDay && !c.done ? ' urgent' : '') + '" data-clean="' + c.id + '" style="--c:' + esc(p.color) + '"><span class="ev-ico">' + ico(c.done ? 'check' : 'broom') + '</span><span class="ev-main"><b>Cleaning · ' + esc(p.name) + '</b><span>' + esc(TP.windowText(c)) + ' · ' + (c.cleaner ? esc(c.cleaner) : 'not assigned') + (c.note ? ' · 📝' : '') + '</span></span>' + tag + '</button>';
    }
    var st = it.stay, out = it.type === 'out';
    return '<button class="ev ' + it.type + '" data-stay="' + st.id + '" style="--c:' + esc(p.color) + '"><span class="ev-ico">' + ico(out ? 'out' : 'in') + '</span><span class="ev-main"><b>' + (out ? 'Check-out' : 'Check-in') + ' · ' + esc(p.name) + '</b><span>' + TP.fmtClock(it.time) + ' · ' + esc(TP.stayLabel(st)) + (out ? '' : TP.guestsText(st.guests) + ' · ' + TP.nights(st) + ' night' + (TP.nights(st) > 1 ? 's' : '')) + '</span></span></button>';
  }
  function dayBlocks(days) {
    return days.map(function (d) {
      var isToday = d.date === today();
      return '<div class="section-title' + (isToday ? ' today' : '') + '">' + esc(TP.dayLabel(d.date)) + '</div><section class="card evs">' + d.items.map(evRow).join('') + '</section>';
    }).join('');
  }
  function viewHome() {
    var t = today(), sm = TP.summary(S, t, ui.range, ui.prop), days = TP.agenda(S, t, ui.range, ui.prop);
    var hero = '<section class="card hero"><h2>' + (sm.cleanings ? sm.cleanings + ' cleaning' + (sm.cleanings > 1 ? 's' : '') + ' coming up' : 'No cleanings coming up') + '</h2><p>Next ' + ui.range + ' days · ' + (ui.prop ? esc(TP.getProp(S, ui.prop).name) : S.props.length + ' rental' + (S.props.length > 1 ? 's' : '')) + '</p>' +
      '<div class="hero-stats"><div><b class="num">' + sm.cleanings + '</b><span>cleanings</span></div><div><b class="num">' + sm.sameDay + '</b><span>same-day</span></div><div><b class="num">' + sm.arrivals + '</b><span>check-ins</span></div></div>' +
      '<button class="btn white" id="send">' + ico('chat') + 'Send to my cleaner</button></section>';
    var alerts = '';
    if (sm.unassigned) alerts += '<a class="alert" href="#" id="first-unassigned"><span class="a-ico">' + ico('user') + '</span><span><b>' + sm.unassigned + ' cleaning' + (sm.unassigned > 1 ? 's have' : ' has') + ' no cleaner</b><span>Tap to assign · or set a default cleaner per rental in Setup</span></span>' + ico('chev', 'chev" style="transform:rotate(-90deg)') + '</a>';
    if (S.received) alerts += '<a class="alert calm" href="#/received"><span class="a-ico">' + ico('broom') + '</span><span><b>Schedule from ' + esc(S.received.host || 'your host') + '</b><span>' + S.received.items.length + ' cleanings · sent ' + TP.fmtDate(S.received.sentAt) + '</span></span>' + ico('chev', 'chev" style="transform:rotate(-90deg)') + '</a>';
    var chips = '<div class="chips" role="tablist">' + [7, 14, 30].map(function (n) { return '<button class="chip' + (ui.range === n ? ' on' : '') + '" data-range="' + n + '" role="tab" aria-selected="' + (ui.range === n) + '">' + n + ' days</button>'; }).join('') + '</div>';
    var list = days.length ? dayBlocks(days) : '<section class="card empty"><div class="done-badge">' + ico('cal') + '</div><h2>' + (S.stays.length ? 'Nothing in the next ' + ui.range + ' days' : 'Add your first stay') + '</h2><p class="muted">' + (S.stays.length ? 'Enjoy the calm, or look further ahead.' : 'Type a booking in a few seconds, or import your Airbnb or Vrbo calendar file. Cleanings are planned automatically after each check-out.') + '</p><br><div class="btn-row tight"><button class="btn" id="add-stay">' + ico('plus') + 'Add a stay</button><button class="btn light" id="import-ics">' + ico('sync') + 'Import calendar</button></div></section>';
    return topBar('Turnover Planner', S.props[0] && S.props.length === 1 ? S.props[0].name : '', true) + '<main class="view">' + hero + alerts + chips + list + '</main>';
  }

  /* ---------- Cleaning detail ---------- */
  function cleaningSheet(stayId) {
    var st = TP.getStay(S, stayId); if (!st) return;
    var c = TP.cleaningFor(S, st), names = TP.cleanerList(S);
    var dl = '<datalist id="cl-names">' + names.map(function (n) { return '<option value="' + esc(n) + '">'; }).join('') + '</datalist>';
    var cs = S.settings.csLink;
    openSheet('Cleaning · ' + c.propName,
      '<div class="card info" style="--c:' + esc(c.color) + '"><p class="big">' + esc(TP.fmtDay(c.date)) + '</p><p>' + ico('clock', 'i') + 'From ' + TP.fmtClock(c.start) + ' (check-out)' + (c.sameDay ? '' : '') + '</p>' +
      (c.sameDay ? '<p class="warn-line">' + ico('bolt', 'i') + 'Same-day check-in: ready by ' + TP.fmtClock(c.until) + TP.guestsText(c.nextGuests) + '</p>' : '<p>' + ico('in', 'i') + esc(TP.nextText(c)) + '</p>') +
      '<p class="muted">After ' + esc(TP.stayLabel(st)) + ' · ' + TP.fmtShort(st.from) + ' – ' + TP.fmtShort(st.to) + '</p></div>' +
      '<button class="btn block ' + (c.done ? 'light' : '') + '" id="cl-done">' + ico('check') + (c.done ? 'Done · tap to mark as to do' : 'Mark as done') + '</button>' +
      (cs ? '<button class="btn ghost block" id="cl-cs">' + ico('list') + 'Open checklist in Clean &amp; Stock</button>' : '') +
      '<div class="grid2"><label class="field">Cleaner<input id="cl-who" list="cl-names" value="' + esc(c.cleaner) + '" maxlength="40" placeholder="Name"></label><label class="field">Start time<input id="cl-time" type="time" value="' + esc(c.start) + '"></label></div>' + dl +
      '<label class="field">Note for the cleaner<textarea id="cl-note" maxlength="300" placeholder="e.g. Extra towels for 6 guests, check the hot tub">' + esc(c.note) + '</textarea></label>' +
      '<button class="btn block" id="cl-save">Save</button>' +
      '<div><p style="font-weight:700;margin-bottom:8px">Send this cleaning</p>' + shareButtons('cl') + '</div>', function (sh) {
      var read = function () { return { cleaner: sh.querySelector('#cl-who').value, note: sh.querySelector('#cl-note').value, time: sh.querySelector('#cl-time').value }; };
      var saveIt = function () { var r = read(); if (r.time === TP.getProp(S, st.propId).checkOut) r.time = ''; TP.updateCleaning(S, st.id, r); persist(); };
      sh.querySelector('#cl-save').onclick = function () { saveIt(); closeSheet(); render(); toast('Saved.'); };
      sh.querySelector('#cl-done').onclick = function () { saveIt(); TP.updateCleaning(S, st.id, { done: !c.done }); closeSheet(); commit(); toast(c.done ? 'Marked as to do.' : 'Cleaning done. 👍'); };
      var b = sh.querySelector('#cl-cs'); if (b) b.onclick = function () { openChecklist(cs); };
      bindShare(sh, 'cl', 'Cleaning', function () { saveIt(); return TP.cleaningText(TP.cleaningFor(S, st), S.settings.host); });
    });
  }

  /* ---------- Send to cleaner ---------- */
  function sendSheet(preset) {
    var names = TP.cleanerList(S), o = { cleaner: preset != null ? preset : names.length === 1 ? names[0] : '', days: ui.range > 7 ? ui.range : 14, propId: ui.prop };
    var text = function () { return TP.scheduleText(S, o); };
    openSheet('Send the schedule',
      '<div class="grid2"><label class="field">Cleaner<select id="sd-who"><option value="">All cleaners</option>' + names.map(function (n) { return '<option' + (n === o.cleaner ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') + '</select></label>' +
      '<label class="field">Period<select id="sd-days">' + [7, 14, 30].map(function (n) { return '<option value="' + n + '"' + (n === o.days ? ' selected' : '') + '>Next ' + n + ' days</option>'; }).join('') + '</select></label></div>' +
      '<div class="report" id="sd-text"></div>' + shareButtons('sd') +
      '<div class="card" style="padding:14px 16px"><p style="font-weight:700">Or send it as a file</p><p class="muted">Your cleaner opens Turnover Planner on their phone, taps <b>I have a schedule</b> and picks the file. They see their cleanings, and tap <b>Done</b> to text you back.</p><br><button class="btn ghost block small" id="sd-file">' + ico('download') + 'Share the schedule file</button></div>' +
      '<p class="muted" style="font-size:13px">Guest names are never included. Cleanings marked as done are left out.</p>', function (sh) {
      var upd = function () { o.cleaner = sh.querySelector('#sd-who').value; o.days = +sh.querySelector('#sd-days').value; sh.querySelector('#sd-text').textContent = text(); };
      sh.querySelector('#sd-who').onchange = upd; sh.querySelector('#sd-days').onchange = upd; upd();
      bindShare(sh, 'sd', 'Cleaning schedule', text);
      sh.querySelector('#sd-file').onclick = function () { downloadFile('cleaning-schedule' + (o.cleaner ? '-' + safeName(o.cleaner) : '') + '-' + today() + '.json', TP.exportSchedule(S, o)); };
    });
  }

  /* ---------- Month ---------- */
  function viewMonth() {
    var y = ui.my.y, m = ui.my.m, grid = TP.monthGrid(S, y, m, ui.prop), t = today();
    var head = '<div class="month-head"><button class="icon-btn" id="m-prev" aria-label="Previous month">' + ico('left') + '</button><h2>' + TP.MONTHS_LONG[m] + ' ' + y + '</h2><button class="icon-btn" id="m-next" aria-label="Next month">' + ico('right') + '</button></div>';
    var cells = grid.map(function (w) {
      return w.map(function (c) {
        var d = TP.parseYmd(c.date).getDate();
        var bars = c.nights.slice(0, 3).map(function (col) { return '<i style="background:' + esc(col) + '"></i>'; }).join('');
        var marks = (c.clean ? '<span class="mk ' + (c.sameDay ? 'same' : '') + '">' + ico(c.sameDay ? 'bolt' : 'broom') + (c.clean > 1 ? c.clean : '') + '</span>' : '');
        return '<button class="mc' + (c.inMonth ? '' : ' out') + (c.date === t ? ' today' : '') + '" data-day="' + c.date + '" aria-label="' + esc(TP.fmtDay(c.date)) + (c.clean ? ', ' + c.clean + ' cleaning' : '') + '"><span class="d">' + d + '</span>' + marks + '<span class="bars">' + bars + '</span></button>';
      }).join('');
    }).join('');
    var legend = '<div class="legend">' + S.props.filter(function (p) { return !ui.prop || p.id === ui.prop; }).map(function (p) { return '<span>' + dot(p.color) + esc(p.name) + '</span>'; }).join('') + '<span><span class="mk">' + ico('broom') + '</span>Cleaning</span><span><span class="mk same">' + ico('bolt') + '</span>Same-day</span></div>';
    var first = TP.toYmd(new Date(y, m, 1, 12)), last = TP.toYmd(new Date(y, m + 1, 0, 12));
    var cl = TP.cleanings(S, first, last, ui.prop);
    return topBar('Month', '', true) + '<main class="view"><section class="card month">' + head + '<div class="wk">' + TP.DAYS.map(function (d) { return '<span>' + d.charAt(0) + '</span>'; }).join('') + '</div><div class="mgrid">' + cells + '</div></section>' + legend +
      '<p class="muted center">' + cl.length + ' cleaning' + (cl.length === 1 ? '' : 's') + ' in ' + TP.MONTHS_LONG[m] + ' · ' + cl.filter(function (c) { return c.sameDay; }).length + ' same-day · Tap a day for details</p></main>';
  }
  function daySheet(date) {
    var d = TP.agenda(S, date, 1, ui.prop)[0];
    var occ = S.stays.filter(function (s) { return (!ui.prop || s.propId === ui.prop) && s.from < date && date < s.to && TP.getProp(S, s.propId); });
    var body = (d ? '<section class="card evs">' + d.items.map(evRow).join('') + '</section>' : '<p class="muted">No check-out, cleaning or check-in this day.</p>') +
      (occ.length ? '<p class="muted">Staying: ' + occ.map(function (s) { return esc(TP.getProp(S, s.propId).name) + ' (' + esc(TP.stayLabel(s)) + ')'; }).join(', ') + '</p>' : '') +
      '<button class="btn ghost block" id="ds-add">' + ico('plus') + 'Add a stay starting this day</button>';
    openSheet(TP.dayLabel(date), body, function (sh) {
      sh.querySelectorAll('[data-clean]').forEach(function (b) { b.onclick = function () { cleaningSheet(b.getAttribute('data-clean')); }; });
      sh.querySelectorAll('[data-stay]').forEach(function (b) { b.onclick = function () { staySheet(TP.getStay(S, b.getAttribute('data-stay'))); }; });
      sh.querySelector('#ds-add').onclick = function () { staySheet(null, date); };
    });
  }

  /* ---------- Stays ---------- */
  function viewStays() {
    var t = today();
    var list = S.stays.filter(function (s) { return TP.getProp(S, s.propId) && (!ui.prop || s.propId === ui.prop) && (ui.past ? s.to < t : s.to >= t); });
    if (ui.past) list.reverse();
    var rows = list.map(function (s) {
      var p = TP.getProp(S, s.propId), d = TP.parseYmd(s.from), n = TP.nights(s);
      var now = s.from <= t && t < s.to;
      return '<button class="hist" data-stay="' + s.id + '"><span class="hist-date" style="background:' + esc(p.color) + '22;color:var(--ink)"><small>' + TP.MONTHS[d.getMonth()] + '</small><b>' + d.getDate() + '</b></span><span class="hist-main"><b>' + esc(TP.stayLabel(s)) + '</b><span>' + dot(p.color) + esc(p.name) + ' · ' + n + ' night' + (n > 1 ? 's' : '') + ' · out ' + TP.fmtShort(s.to) + TP.guestsText(s.guests) + '</span></span>' + (now ? '<span class="tag">Staying</span>' : s.src === 'ical' ? '<span class="tag gray">Synced</span>' : '') + '</button>';
    }).join('') || '<p class="muted" style="padding:12px 0">' + (ui.past ? 'No past stays.' : 'No upcoming stays. Add one, or import your calendar.') + '</p>';
    var chips = '<div class="chips" role="tablist"><button class="chip' + (!ui.past ? ' on' : '') + '" data-past="0" role="tab" aria-selected="' + !ui.past + '">Upcoming</button><button class="chip' + (ui.past ? ' on' : '') + '" data-past="1" role="tab" aria-selected="' + ui.past + '">Past</button></div>';
    return topBar('Stays', '', true) + '<main class="view"><div class="btn-row tight"><button class="btn" id="add-stay">' + ico('plus') + 'Add a stay</button><button class="btn light" id="import-ics">' + ico('sync') + 'Import calendar</button></div>' + chips + '<section class="card" style="padding-top:6px;padding-bottom:6px">' + rows + '</section></main>';
  }

  function staySheet(st, date) {
    var isNew = !st;
    var t = date || today();
    st = st ? TP.clone(st) : { propId: ui.prop || S.props[0].id, guest: '', from: t, to: TP.addDays(t, 2), guests: 2, note: '', src: 'manual' };
    var opts = S.props.map(function (p) { return '<option value="' + p.id + '"' + (p.id === st.propId ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join('');
    openSheet(isNew ? 'Add a stay' : 'Edit stay',
      (st.src === 'ical' ? '<p class="muted">' + ico('sync', 'i') + ' From your calendar file. Dates are updated at the next import; the name, guests and note you type here are kept.</p>' : '') +
      '<label class="field">Rental<select id="s-prop">' + opts + '</select></label>' +
      '<label class="field">Guest name<input id="s-guest" value="' + esc(st.guest) + '" maxlength="60" placeholder="e.g. Sarah Miller"' + (isNew ? ' autofocus' : '') + '></label>' +
      '<div class="grid2"><label class="field">Check-in<input id="s-from" type="date" value="' + esc(st.from) + '"></label><label class="field">Check-out<input id="s-to" type="date" value="' + esc(st.to) + '"></label></div>' +
      '<div class="grid2"><label class="field">Guests<input id="s-guests" type="number" inputmode="numeric" min="0" max="99" value="' + st.guests + '"></label><div class="field" style="justify-content:flex-end"><small id="s-n" class="num" style="font-size:14px;padding-bottom:14px"></small></div></div>' +
      '<label class="field">Note<textarea id="s-note" maxlength="300" placeholder="e.g. Late check-out at 1 PM, baby crib">' + esc(st.note) + '</textarea></label>' +
      '<div id="s-warn"></div>' +
      '<button class="btn block" id="s-save">' + (isNew ? 'Add stay' : 'Save') + '</button>' + (isNew ? '' : '<button class="btn danger block" id="s-del">Delete stay</button>'),
      function (sh) {
        var v = function (id) { return sh.querySelector(id).value; };
        var read = function () { st.propId = v('#s-prop'); st.guest = v('#s-guest'); st.from = v('#s-from'); st.to = v('#s-to'); st.guests = v('#s-guests'); st.note = v('#s-note'); };
        var showN = function () { read(); var e = TP.stayError(st); sh.querySelector('#s-n').textContent = e ? '' : TP.nights(st) + ' night' + (TP.nights(st) > 1 ? 's' : ''); };
        sh.querySelector('#s-from').addEventListener('change', function () { if (v('#s-to') <= v('#s-from') && TP.isYmd(v('#s-from'))) sh.querySelector('#s-to').value = TP.addDays(v('#s-from'), 1); showN(); });
        sh.querySelector('#s-to').addEventListener('change', showN); showN();
        var sure = false;
        sh.querySelector('#s-save').onclick = function () {
          read();
          var err = TP.stayError(st); if (err) { toast(err); return; }
          var ov = TP.overlaps(S, st);
          if (ov.length && !sure) {
            sure = true;
            sh.querySelector('#s-warn').innerHTML = '<div class="alert" style="padding:12px 14px"><span class="a-ico">' + ico('warn') + '</span><span><b>Double booking?</b><span>These dates overlap ' + esc(TP.stayLabel(ov[0])) + ' (' + TP.fmtShort(ov[0].from) + ' – ' + TP.fmtShort(ov[0].to) + '). Tap again to save anyway.</span></span></div>';
            return;
          }
          TP.saveStay(S, st); closeSheet(); commit(); toast(isNew ? 'Stay added. Cleaning planned on ' + TP.fmtShort(st.to) + '.' : 'Saved.');
        };
        var del = sh.querySelector('#s-del');
        if (del) del.onclick = function () {
          if (!del.dataset.sure) { del.dataset.sure = 1; del.textContent = 'Tap again to delete'; return; }
          TP.deleteStay(S, st.id); closeSheet(); commit(); toast('Stay deleted.');
        };
      });
  }

  function importSheet() {
    var opts = S.props.map(function (p) { return '<option value="' + p.id + '"' + (p.id === (ui.prop || S.props[0].id) ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join('');
    openSheet('Import your calendar',
      '<p>Bring your bookings in from Airbnb, Vrbo or Booking.com with their calendar file (.ics).</p>' +
      '<ol class="howto"><li><b>Airbnb</b>: Calendar › pick the listing › Availability › <b>Connect calendars</b> › <b>Export calendar</b> › copy the link.<br><b>Vrbo</b>: Calendar › Import/Export › <b>Export</b> › copy the link.</li><li>Paste the link in your phone or computer browser: the calendar file downloads.</li><li>Pick the rental below, then choose the file.</li></ol>' +
      '<label class="field">Rental<select id="ic-prop">' + opts + '</select></label>' +
      '<button class="btn block" id="ic-go">' + ico('upload') + 'Choose the .ics file</button>' +
      '<p class="muted" style="font-size:13px">Import again whenever bookings change: new bookings are added, changed dates updated, and cancelled ones removed. Names, guests and notes you typed are kept. “Not available” blocks are skipped.</p>', function (sh) {
      sh.querySelector('#ic-go').onclick = function () {
        var propId = sh.querySelector('#ic-prop').value;
        pickFile('.ics,text/calendar', function (text) {
          var ev; try { ev = TP.parseICS(text); } catch (e) { toast(e.message); return; }
          var r = TP.importICS(S, propId, ev);
          closeSheet(); commit();
          var p = TP.getProp(S, propId);
          openSheet('Calendar imported', '<div class="done-badge">' + ico('check') + '</div><p class="center"><b>' + esc(p.name) + '</b></p><div class="card" style="padding:6px 16px">' +
            [['New stays', r.added], ['Dates updated', r.updated], ['Cancelled, removed', r.removed], ['Blocked dates skipped', r.blocked]].map(function (x) { return '<div class="shop-row"><b>' + x[0] + '</b><span class="q num">' + x[1] + '</span></div>'; }).join('') +
            '</div><p class="muted">Airbnb calendar files have no guest names: tap a stay to add the name and number of guests.</p><button class="btn block" data-close>See the schedule</button>', null, function () { location.hash = '#/home'; });
        });
      };
    });
  }

  /* ---------- Received schedule (cleaner side) ---------- */
  function viewReceived() {
    var R = S.received, t = today();
    var items = R.items.slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : a.start < b.start ? -1 : 1; });
    var open = items.filter(function (it) { return !R.done[it.id]; }).length;
    var byDay = {};
    items.forEach(function (it) { (byDay[it.date] = byDay[it.date] || []).push(it); });
    var blocks = Object.keys(byDay).sort().map(function (d) {
      return '<div class="section-title' + (d === t ? ' today' : '') + '">' + esc(TP.dayLabel(d)) + '</div>' + byDay[d].map(function (it) {
        var done = R.done[it.id];
        return '<section class="card rc' + (done ? ' is-done' : '') + (it.sameDay && !done ? ' urgent' : '') + '" style="--c:' + esc(it.color) + '"><div class="rc-head"><b>' + esc(it.prop) + '</b>' + (done ? '<span class="tag">Done ' + esc(TP.timeOf(done)) + '</span>' : it.sameDay ? '<span class="tag warn">' + ico('bolt', 'tag-ico') + 'Same day</span>' : '') + '</div>' +
          '<p>' + ico('clock', 'i') + 'From ' + TP.fmtClock(it.start) + (it.sameDay ? ' · ready by <b>' + TP.fmtClock(it.until) + '</b>' : '') + '</p>' +
          '<p>' + ico('in', 'i') + (it.hasNext ? (it.sameDay ? 'Next guests arrive today' : 'Next check-in ' + esc(TP.fmtDay(it.nextDate))) + TP.guestsText(it.nextGuests) : 'No next booking yet') + '</p>' +
          (it.note ? '<p class="note">📝 ' + esc(it.note) + '</p>' : '') +
          '<div class="btn-row">' + (done ? '<button class="btn ghost small" data-rundo="' + esc(it.id) + '">Undo</button><button class="btn light small" data-rtell="' + esc(it.id) + '">' + ico('chat') + 'Tell my host</button>' : '<button class="btn small" data-rdone="' + esc(it.id) + '">' + ico('check') + 'Done</button>' + (R.csLink ? '<button class="btn ghost small" data-rcs>' + ico('list') + 'Checklist</button>' : '')) + '</div></section>';
      }).join('');
    }).join('') || '<section class="card empty"><h2>No cleanings in this schedule</h2></section>';
    var sub = 'From ' + (R.host || 'your host') + ' · sent ' + TP.fmtDate(R.sentAt);
    return topBar('Your cleanings', sub) + '<main class="view">' + (S.props.length ? '<a class="link" href="#/home">← My own schedule</a>' : '') +
      '<section class="card hero"><h2>' + (open ? open + ' cleaning' + (open > 1 ? 's' : '') + ' to do' : 'All done. Thank you!') + '</h2><p>' + esc(R.cleaner ? 'For ' + R.cleaner + ' · ' : '') + TP.fmtShort(R.from) + ' – ' + TP.fmtShort(TP.addDays(R.from, R.days - 1)) + '</p></section>' + blocks +
      '<section class="card" style="padding:4px 18px"><button class="list-btn" id="r-open"><span class="l-ico">' + ico('upload') + '</span><span>Open a newer schedule<small>When your host sends an update</small></span>' + ico('chev', 'chev') + '</button>' +
      (S.props.length ? '' : '<button class="list-btn" id="r-own"><span class="l-ico">' + ico('house') + '</span><span>Plan my own rentals<small>Use Turnover Planner as a host</small></span>' + ico('chev', 'chev') + '</button>') +
      '<button class="list-btn" id="r-remove"><span class="l-ico" style="background:var(--bad-bg);color:var(--bad)">' + ico('trash') + '</span><span>Remove this schedule</span></button></section>' +
      '<p class="fine">Turnover Planner · Data saved on this device only</p></main>';
  }
  function findItem(id) { return S.received.items.filter(function (x) { return x.id === id; })[0]; }
  function tellHost(it) {
    var text = TP.doneText({ prop: it.prop, date: it.date, doneAt: S.received.done[it.id] });
    openSheet('Tell your host', '<div class="report">' + esc(text) + '</div>' + shareButtons('rt'), function (sh) { bindShare(sh, 'rt', 'Cleaning done', text); });
  }

  /* ---------- Setup ---------- */
  function viewSetup() {
    var rows = S.props.map(function (p) {
      var n = TP.staysOf(S, p.id).length;
      return '<button class="list-btn" data-prop="' + p.id + '"><span class="l-ico" style="background:' + esc(p.color) + '26;color:' + esc(p.color) + '">' + ico('house') + '</span><span>' + esc(p.name) + '<small>Out ' + TP.fmtClock(p.checkOut) + ' · in ' + TP.fmtClock(p.checkIn) + ' · ' + (p.cleaner ? esc(p.cleaner) : 'no default cleaner') + ' · ' + n + ' stay' + (n === 1 ? '' : 's') + (p.lastSync ? ' · synced ' + TP.fmtDate(p.lastSync) : '') + '</small></span>' + ico('chev', 'chev') + '</button>';
    }).join('');
    return topBar('Setup', S.props.length + ' rental' + (S.props.length > 1 ? 's' : '')) + '<main class="view">' +
      '<div class="section-title">Rentals</div><section class="card" style="padding:4px 18px">' + rows +
      '<button class="list-btn" id="s-addprop"><span class="l-ico">' + ico('plus') + '</span><span>Add a rental<small>Each has its own times, color and cleaner</small></span>' + ico('chev', 'chev') + '</button></section>' +
      '<div class="section-title">Cleaner &amp; checklist</div><section class="card" style="padding:4px 18px">' +
      '<label class="list-btn" style="cursor:default"><span class="l-ico">' + ico('user') + '</span><span style="flex:1">Your name<small>Shown on schedules you send</small></span><input id="s-host" value="' + esc(S.settings.host) + '" maxlength="40" placeholder="Name" class="inline-in"></label>' +
      '<button class="list-btn" id="s-cs"><span class="l-ico">' + ico('link') + '</span><span>Clean &amp; Stock link<small>' + (S.settings.csLink ? 'On: each cleaning opens your turnover checklist' : 'Off · add your Clean &amp; Stock app link to open the checklist from a cleaning') + '</small></span>' + ico('chev', 'chev') + '</button></section>' +
      '<div class="section-title">Your data</div><section class="card" style="padding:4px 18px">' +
      '<button class="list-btn" id="s-backup"><span class="l-ico">' + ico('download') + '</span><span>Download a backup<small>Everything, in one file. Do it once a month.</small></span>' + ico('chev', 'chev') + '</button>' +
      '<button class="list-btn" id="s-import"><span class="l-ico">' + ico('upload') + '</span><span>Open a file<small>A backup, or a schedule sent by your host</small></span>' + ico('chev', 'chev') + '</button>' +
      '<button class="list-btn" id="s-reset"><span class="l-ico" style="background:var(--bad-bg);color:var(--bad)">' + ico('trash') + '</span><span>Erase everything<small>Start again from zero, or remove the sample data</small></span></button></section>' +
      '<section class="card upsell"><h2>Need more than turnovers?</h2><p class="muted">Turnover Planner is part of the EverMint apps for hosts, all one-time purchases that work offline.</p><ul><li><b>Host Manager</b>: the upgrade. Calendar sync, turnovers, guest CRM, message templates, payments and owner statements</li><li><b>Clean &amp; Stock</b>: the turnover checklist and supply tracker that pairs with this planner</li><li><b>STR Tax &amp; Books</b>: bank and payout imports, Schedule E categories, CPA pack</li></ul><p class="muted" style="font-size:13px">Find them in the EverMintHub shop on Etsy.</p></section>' +
      '<p class="fine">Turnover Planner v1.0 · Data saved on this device only · Not affiliated with Airbnb, Vrbo or Booking.com</p></main>';
  }

  function propSheet(p) {
    var isNew = !p;
    p = p ? TP.clone(p) : TP.newProperty('', S.props.length);
    var sw = TP.COLORS.map(function (c) { return '<button class="sw' + (c === p.color ? ' on' : '') + '" data-col="' + c + '" style="background:' + c + '" aria-label="Color ' + c + '"></button>'; }).join('');
    openSheet(isNew ? 'Add a rental' : 'Edit rental',
      '<label class="field">Name<input id="p-name" value="' + esc(p.name) + '" maxlength="60" placeholder="e.g. Beach Bungalow"' + (isNew ? ' autofocus' : '') + '></label>' +
      '<div class="grid2"><label class="field">Check-out time<input id="p-out" type="time" value="' + p.checkOut + '"><small>Cleaning starts</small></label><label class="field">Check-in time<input id="p-in" type="time" value="' + p.checkIn + '"><small>Ready by, on same-day turns</small></label></div>' +
      '<label class="field">Default cleaner<input id="p-cl" value="' + esc(p.cleaner) + '" maxlength="40" placeholder="e.g. Maria" list="p-names"><small>Assigned to every cleaning here. Change one cleaning at a time from the schedule.</small></label><datalist id="p-names">' + TP.cleanerList(S).map(function (n) { return '<option value="' + esc(n) + '">'; }).join('') + '</datalist>' +
      '<div class="field">Color<div class="swatches">' + sw + '</div></div>' +
      '<button class="btn block" id="p-save">' + (isNew ? 'Add rental' : 'Save') + '</button>' + (!isNew && S.props.length > 1 ? '<button class="btn danger block" id="p-del">Delete rental and its stays</button>' : ''),
      function (sh) {
        sh.querySelectorAll('[data-col]').forEach(function (b) { b.onclick = function () { p.color = b.getAttribute('data-col'); sh.querySelectorAll('.sw').forEach(function (x) { x.classList.toggle('on', x === b); }); }; });
        sh.querySelector('#p-save').onclick = function () {
          var name = sh.querySelector('#p-name').value.trim(); if (!name) { toast('Give the rental a name.'); return; }
          p.name = name; p.cleaner = sh.querySelector('#p-cl').value.trim();
          if (TP.isTime(sh.querySelector('#p-out').value)) p.checkOut = sh.querySelector('#p-out').value;
          if (TP.isTime(sh.querySelector('#p-in').value)) p.checkIn = sh.querySelector('#p-in').value;
          var cur = TP.getProp(S, p.id);
          if (cur) S.props[S.props.indexOf(cur)] = p; else S.props.push(p);
          closeSheet(); commit(); toast(isNew ? name + ' added.' : 'Saved.');
        };
        var del = sh.querySelector('#p-del');
        if (del) del.onclick = function () {
          if (!del.dataset.sure) { del.dataset.sure = 1; del.textContent = 'Tap again: delete ' + p.name + ' and its ' + TP.staysOf(S, p.id).length + ' stays'; return; }
          S.props = S.props.filter(function (x) { return x.id !== p.id; });
          TP.staysOf(S, p.id).forEach(function (s) { TP.deleteStay(S, s.id); });
          closeSheet(); commit(); toast('Rental deleted.');
        };
      });
  }

  function csSheet() {
    openSheet('Clean & Stock link', '<p>Using <b>Clean &amp; Stock</b>, our turnover checklist app? Paste its link (from its START-HERE file). Each cleaning then gets a button that opens the checklist, and the link travels with the schedule files you send your cleaner.</p>' +
      '<label class="field">Clean &amp; Stock link<input id="cs-in" type="url" value="' + esc(S.settings.csLink) + '" placeholder="https://…/clean-and-stock/" autofocus></label>' +
      '<button class="btn block" id="cs-ok">Save</button>' + (S.settings.csLink ? '<button class="btn ghost block" id="cs-off">Turn off</button>' : '') +
      '<p class="muted" style="font-size:13px">Don’t have it yet? Clean &amp; Stock is in the EverMintHub shop on Etsy, alone or in the Daily Operations bundle with this planner.</p>', function (sh) {
      sh.querySelector('#cs-ok').onclick = function () {
        var v = sh.querySelector('#cs-in').value.trim();
        if (v && !/^https?:\/\/\S+$/i.test(v)) { toast('Paste the full link, starting with https://'); return; }
        S.settings.csLink = v; closeSheet(); commit(); toast(v ? 'Clean & Stock linked.' : 'Link removed.');
      };
      var off = sh.querySelector('#cs-off'); if (off) off.onclick = function () { S.settings.csLink = ''; closeSheet(); commit(); toast('Link removed.'); };
    });
  }

  function pickFile(accept, cb) {
    var inp = document.createElement('input'); inp.type = 'file'; inp.accept = accept;
    inp.onchange = function () {
      var f = inp.files[0]; if (!f) return;
      var rd = new FileReader(); rd.onload = function () { cb(String(rd.result)); }; rd.readAsText(f);
    };
    inp.click();
  }
  function pickImport() {
    pickFile('.json,application/json', function (text) {
      var res; try { res = TP.parseImport(text); } catch (e) { toast(e.message); return; }
      if (res.kind === 'backup') {
        var go = function () { S = res.data; location.hash = '#/home'; commit(); toast('Backup restored.'); };
        if (!S.started || !S.props.length) { go(); return; }
        openSheet('Restore this backup?', '<p>It replaces everything on this device: ' + res.data.props.length + ' rental(s), ' + res.data.stays.length + ' stays.</p><button class="btn block" id="rs-ok">Replace and restore</button>', function (sh) { sh.querySelector('#rs-ok').onclick = function () { closeSheet(); go(); }; });
      } else {
        TP.receiveSchedule(S, res.data); location.hash = '#/received'; commit();
        toast('Schedule from ' + (res.data.host || 'your host') + ': ' + res.data.items.length + ' cleaning' + (res.data.items.length === 1 ? '' : 's') + '.');
      }
    });
  }

  function safeName(s) { return s.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'rental'; }

  /* ---------- Events ---------- */
  function on(sel, ev, fn) { $app.querySelectorAll(sel).forEach(function (el) { el.addEventListener(ev, function (e) { fn(el, e); }); }); }

  function bind(r) {
    var sel = document.getElementById('prop-sel');
    if (sel) sel.onchange = function () { ui.prop = sel.value; render(); };
    on('[data-clean]', 'click', function (el) { cleaningSheet(el.getAttribute('data-clean')); });
    on('[data-stay]', 'click', function (el) { staySheet(TP.getStay(S, el.getAttribute('data-stay'))); });
    on('#add-stay', 'click', function () { staySheet(null); });
    on('#import-ics', 'click', importSheet);

    if (r === 'home') {
      on('#send', 'click', function () { sendSheet(); });
      on('[data-range]', 'click', function (el) { ui.range = +el.getAttribute('data-range'); render(); });
      on('#first-unassigned', 'click', function (el, e) { e.preventDefault(); var c = TP.cleanings(S, today(), TP.addDays(today(), ui.range - 1), ui.prop).filter(function (x) { return !x.cleaner && !x.done; })[0]; if (c) cleaningSheet(c.id); });
    }
    if (r === 'month') {
      on('#m-prev', 'click', function () { ui.my.m--; if (ui.my.m < 0) { ui.my.m = 11; ui.my.y--; } render(); });
      on('#m-next', 'click', function () { ui.my.m++; if (ui.my.m > 11) { ui.my.m = 0; ui.my.y++; } render(); });
      on('[data-day]', 'click', function (el) { daySheet(el.getAttribute('data-day')); });
    }
    if (r === 'stays') on('[data-past]', 'click', function (el) { ui.past = el.getAttribute('data-past') === '1'; render(); });
    if (r === 'received') {
      on('[data-rdone]', 'click', function (el) { var id = el.getAttribute('data-rdone'); S.received.done[id] = new Date().toISOString(); commit(); tellHost(findItem(id)); });
      on('[data-rundo]', 'click', function (el) { delete S.received.done[el.getAttribute('data-rundo')]; commit(); });
      on('[data-rtell]', 'click', function (el) { tellHost(findItem(el.getAttribute('data-rtell'))); });
      on('[data-rcs]', 'click', function () { openChecklist(S.received.csLink); });
      on('#r-open', 'click', pickImport);
      on('#r-own', 'click', function () { S.started = false; renderWelcome(); });
      on('#r-remove', 'click', function (el) {
        if (!el.dataset.sure) { el.dataset.sure = 1; el.querySelector('span:last-child').textContent = 'Tap again to remove'; return; }
        S.received = null; location.hash = '#/home'; commit();
      });
    }
    if (r === 'setup') {
      on('[data-prop]', 'click', function (el) { propSheet(TP.getProp(S, el.getAttribute('data-prop'))); });
      on('#s-addprop', 'click', function () { propSheet(null); });
      on('#s-host', 'change', function (el) { S.settings.host = el.value.trim(); persist(); toast('Saved.'); });
      on('#s-cs', 'click', csSheet);
      on('#s-backup', 'click', function () { downloadFile('turnover-planner-backup-' + today() + '.json', TP.exportBackup(S)); });
      on('#s-import', 'click', pickImport);
      on('#s-reset', 'click', function () {
        openSheet('Erase everything?', '<p>This deletes every rental, stay and cleaning on this device. Download a backup first if you may need them.</p><button class="btn block" id="rs-bk">' + ico('download') + 'Download a backup first</button><button class="btn danger block" id="rs-go">Erase everything</button>', function (sh) {
          sh.querySelector('#rs-bk').onclick = function () { downloadFile('turnover-planner-backup.json', TP.exportBackup(S)); };
          sh.querySelector('#rs-go').onclick = function () { S = TP.emptyState(); ui.prop = ''; closeSheet(); location.hash = '#/home'; commit(); };
        });
      });
    }
  }

  /* Save when the page is hidden (phones close tabs without warning). */
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') persist(); });

  /* Offline install when the app is served from a website (not needed when opened from a file). */
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () { }); });
  }

  window.App = { render: render, closeSheet: closeSheet, state: function () { return S; }, ui: ui };
  render();
})();

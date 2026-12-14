/* ==========================================================================
   Turnover Planner — core logic (no DOM). Runs in the browser and in Node (tests/).
   Dates are plain local "YYYY-MM-DD" strings and times "HH:MM", so there is no
   time-zone drift between phones.
   ========================================================================== */
(function (root) {
  'use strict';

  var STORAGE_KEY = 'turnover_planner_v1';
  var VERSION = 1;
  var APP = 'turnover-planner';
  var COLORS = ['#14B8A6', '#6366F1', '#F59E0B', '#EC4899', '#0EA5E9', '#84CC16', '#A855F7', '#EF4444'];
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  var _n = 0;
  function uid(prefix) {
    _n = (_n + 1) % 1e6;
    return (prefix || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7) + _n.toString(36);
  }
  function clampInt(v, min, max) {
    var n = Math.round(Number(v));
    if (!isFinite(n)) n = 0;
    if (min != null && n < min) n = min;
    if (max != null && n > max) n = max;
    return n;
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  /* ---------- Dates ---------- */
  function isYmd(s) { return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && toYmd(parseYmd(s)) === s; }
  function parseYmd(s) { var a = String(s).split('-'); return new Date(+a[0], +a[1] - 1, +a[2], 12); }
  function toYmd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function today(now) { return toYmd(now ? new Date(now) : new Date()); }
  function addDays(ymd, n) { var d = parseYmd(ymd); d.setDate(d.getDate() + n); return toYmd(d); }
  function daysBetween(a, b) { return Math.round((parseYmd(b) - parseYmd(a)) / 864e5); }
  function isTime(t) { return typeof t === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(t); }
  function fmtClock(t) {
    if (!isTime(t)) return '';
    var h = +t.slice(0, 2), m = t.slice(3), ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12;
    return h + ':' + m + ' ' + ap;
  }
  function fmtDay(ymd) { var d = parseYmd(ymd); return DAYS[d.getDay()] + ', ' + MONTHS[d.getMonth()] + ' ' + d.getDate(); }
  function fmtShort(ymd) { var d = parseYmd(ymd); return MONTHS[d.getMonth()] + ' ' + d.getDate(); }
  function fmtDate(iso) { var d = new Date(iso); if (isNaN(d)) return ''; return MONTHS[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear(); }
  function dayLabel(ymd, now) {
    var t = today(now), diff = daysBetween(t, ymd);
    if (diff === 0) return 'Today · ' + fmtDay(ymd);
    if (diff === 1) return 'Tomorrow · ' + fmtDay(ymd);
    if (diff === -1) return 'Yesterday · ' + fmtDay(ymd);
    return fmtDay(ymd);
  }

  /* ---------- State ---------- */
  function newProperty(name, i) {
    return { id: uid('p'), name: name || 'My rental', color: COLORS[(i || 0) % COLORS.length], checkIn: '16:00', checkOut: '11:00', cleaner: '' };
  }
  function emptyState() {
    return { v: VERSION, started: false, props: [], stays: [], cleanings: {}, settings: { host: '', csLink: '' }, received: null };
  }
  function getProp(state, id) {
    for (var i = 0; i < state.props.length; i++) if (state.props[i].id === id) return state.props[i];
    return null;
  }
  function getStay(state, id) {
    for (var i = 0; i < state.stays.length; i++) if (state.stays[i].id === id) return state.stays[i];
    return null;
  }

  /* ---------- Stays ---------- */
  /* Returns an error message, or '' when the stay is valid. */
  function stayError(st) {
    if (!st || !st.propId) return 'Pick a rental.';
    if (!isYmd(st.from) || !isYmd(st.to)) return 'Enter the check-in and check-out dates.';
    if (st.to <= st.from) return 'Check-out must be after check-in.';
    if (daysBetween(st.from, st.to) > 365) return 'A stay cannot be longer than a year.';
    return '';
  }
  /* Other stays at the same rental whose nights overlap this one (a check-out and a check-in on the same day is fine). */
  function overlaps(state, st) {
    return state.stays.filter(function (o) { return o.id !== st.id && o.propId === st.propId && o.from < st.to && st.from < o.to; });
  }
  function nights(st) { return daysBetween(st.from, st.to); }
  function saveStay(state, st) {
    var err = stayError(st); if (err) throw new Error(err);
    st.guest = String(st.guest || '').trim().slice(0, 60);
    st.note = String(st.note || '').trim().slice(0, 300);
    st.guests = clampInt(st.guests, 0, 99);
    st.src = st.src || 'manual';
    if (!st.id) st.id = uid('st');
    var cur = getStay(state, st.id);
    if (cur) state.stays[state.stays.indexOf(cur)] = st; else state.stays.push(st);
    sortStays(state);
    return st;
  }
  function deleteStay(state, id) {
    state.stays = state.stays.filter(function (s) { return s.id !== id; });
    delete state.cleanings[id];
  }
  function sortStays(state) {
    state.stays.sort(function (a, b) { return a.from < b.from ? -1 : a.from > b.from ? 1 : a.to < b.to ? -1 : a.to > b.to ? 1 : 0; });
  }
  function staysOf(state, propId) { return state.stays.filter(function (s) { return s.propId === propId; }); }
  function stayLabel(st) { return st.guest || (st.src === 'ical' ? 'Booked guest' : 'Guest'); }

  /* ---------- Cleanings (one after every check-out) ---------- */
  function nextArrival(state, st) {
    var best = null;
    state.stays.forEach(function (o) {
      if (o.propId === st.propId && o.id !== st.id && o.from >= st.to && (!best || o.from < best.from)) best = o;
    });
    return best;
  }
  function cleaningFor(state, st) {
    var p = getProp(state, st.propId); if (!p) return null;
    var c = state.cleanings[st.id] || {};
    var next = nextArrival(state, st);
    var sameDay = !!(next && next.from === st.to);
    return {
      id: st.id, propId: p.id, propName: p.name, color: p.color, date: st.to,
      start: c.time && isTime(c.time) ? c.time : p.checkOut,
      until: sameDay ? p.checkIn : '',
      sameDay: sameDay, next: next, after: st,
      nextDate: next ? next.from : '', nextGuests: next ? next.guests || 0 : 0,
      cleaner: c.cleaner != null ? c.cleaner : p.cleaner || '',
      note: c.note || '', done: !!c.done
    };
  }
  function cleanings(state, from, to, propId) {
    var out = [];
    state.stays.forEach(function (st) {
      if (propId && st.propId !== propId) return;
      if (from && st.to < from) return;
      if (to && st.to > to) return;
      var c = cleaningFor(state, st); if (c) out.push(c);
    });
    out.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : a.start < b.start ? -1 : a.start > b.start ? 1 : 0; });
    return out;
  }
  function updateCleaning(state, stayId, patch) {
    var c = state.cleanings[stayId] || (state.cleanings[stayId] = {});
    if ('done' in patch) c.done = !!patch.done;
    if ('cleaner' in patch) c.cleaner = String(patch.cleaner || '').trim().slice(0, 40);
    if ('note' in patch) c.note = String(patch.note || '').trim().slice(0, 300);
    if ('time' in patch) { if (isTime(patch.time)) c.time = patch.time; else delete c.time; }
    return c;
  }
  function windowText(c) {
    return fmtClock(c.start) + (c.until ? ' – ' + fmtClock(c.until) : '') ;
  }
  function nextText(c) {
    if (!c.next) return 'No next booking yet';
    if (c.sameDay) return 'Same-day check-in at ' + fmtClock(c.until) + guestsText(c.nextGuests);
    return 'Next check-in ' + fmtDay(c.nextDate) + guestsText(c.nextGuests);
  }
  function guestsText(n) { return n ? ' · ' + n + ' guest' + (n > 1 ? 's' : '') : ''; }
  function cleanerList(state) {
    var seen = {}, out = [];
    var add = function (n) { n = String(n || '').trim(); if (n && !seen[n.toLowerCase()]) { seen[n.toLowerCase()] = 1; out.push(n); } };
    state.props.forEach(function (p) { add(p.cleaner); });
    Object.keys(state.cleanings).forEach(function (k) { add(state.cleanings[k].cleaner); });
    return out.sort();
  }

  /* ---------- Agenda: check-outs, cleanings and check-ins on one list ---------- */
  function agenda(state, from, days, propId) {
    var to = addDays(from, days - 1), map = {};
    var day = function (d) { return map[d] || (map[d] = { date: d, items: [] }); };
    state.stays.forEach(function (st) {
      if (propId && st.propId !== propId) return;
      var p = getProp(state, st.propId); if (!p) return;
      if (st.to >= from && st.to <= to) {
        day(st.to).items.push({ type: 'out', time: p.checkOut, stay: st, prop: p });
        var c = cleaningFor(state, st);
        day(st.to).items.push({ type: 'clean', time: c.start, cleaning: c, prop: p });
      }
      if (st.from >= from && st.from <= to) day(st.from).items.push({ type: 'in', time: p.checkIn, stay: st, prop: p });
    });
    var order = { out: 0, clean: 1, in: 2 };
    return Object.keys(map).sort().map(function (k) {
      var d = map[k];
      d.items.sort(function (a, b) { return a.time < b.time ? -1 : a.time > b.time ? 1 : order[a.type] - order[b.type]; });
      return d;
    });
  }
  function summary(state, from, days, propId) {
    var to = addDays(from, days - 1);
    var cl = cleanings(state, from, to, propId);
    var ins = state.stays.filter(function (s) { return (!propId || s.propId === propId) && s.from >= from && s.from <= to && getProp(state, s.propId); });
    return {
      cleanings: cl.length,
      sameDay: cl.filter(function (c) { return c.sameDay && !c.done; }).length,
      unassigned: cl.filter(function (c) { return !c.cleaner && !c.done; }).length,
      todo: cl.filter(function (c) { return !c.done; }).length,
      arrivals: ins.length
    };
  }

  /* ---------- Month grid ---------- */
  function monthGrid(state, year, month, propId) {
    var first = new Date(year, month, 1, 12), start = addDays(toYmd(first), -first.getDay());
    var weeks = [], d = start;
    var stays = state.stays.filter(function (s) { return (!propId || s.propId === propId) && getProp(state, s.propId); });
    for (var w = 0; w < 6; w++) {
      var row = [];
      for (var i = 0; i < 7; i++) {
        var cell = { date: d, inMonth: parseYmd(d).getMonth() === month, nights: [], outs: 0, ins: 0, clean: 0, sameDay: 0 };
        stays.forEach(function (s) {
          if (s.from <= d && d < s.to) cell.nights.push(getProp(state, s.propId).color);
          if (s.from === d) cell.ins++;
          if (s.to === d) { cell.outs++; cell.clean++; if (nextArrival(state, s) && nextArrival(state, s).from === d) cell.sameDay++; }
        });
        row.push(cell); d = addDays(d, 1);
      }
      weeks.push(row);
      if (parseYmd(d).getMonth() !== month && w >= 3) break;
    }
    return weeks;
  }

  /* ---------- iCal (.ics) import ---------- */
  function icsDate(v) {
    var m = /^(\d{4})(\d{2})(\d{2})/.exec(String(v || '').trim());
    return m ? m[1] + '-' + m[2] + '-' + m[3] : '';
  }
  function icsText(v) { return String(v || '').replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1'); }
  /* Reads an .ics calendar export (Airbnb, Vrbo, Booking.com...). Returns [{uid, from, to, summary, description, blocked}]. */
  function parseICS(text) {
    text = String(text || '');
    if (text.indexOf('BEGIN:VCALENDAR') < 0) throw new Error('This is not a calendar (.ics) file.');
    var lines = text.replace(/\r\n?/g, '\n').replace(/\n[ \t]/g, '').split('\n');
    var out = [], ev = null;
    lines.forEach(function (ln) {
      if (/^BEGIN:VEVENT/i.test(ln)) { ev = {}; return; }
      if (/^END:VEVENT/i.test(ln)) {
        if (ev && ev.from) {
          if (!ev.to || ev.to <= ev.from) ev.to = addDays(ev.from, 1);
          var s = (ev.summary || '').toLowerCase();
          ev.blocked = /not available|blocked|unavailable|closed/.test(s);
          ev.uid = ev.uid || ev.from + '|' + ev.to;
          out.push(ev);
        }
        ev = null; return;
      }
      if (!ev) return;
      var i = ln.indexOf(':'); if (i < 0) return;
      var key = ln.slice(0, i).split(';')[0].toUpperCase(), val = ln.slice(i + 1);
      if (key === 'DTSTART') ev.from = icsDate(val);
      else if (key === 'DTEND') ev.to = icsDate(val);
      else if (key === 'UID') ev.uid = val.trim();
      else if (key === 'SUMMARY') ev.summary = icsText(val).trim();
      else if (key === 'DESCRIPTION') ev.description = icsText(val);
    });
    return out;
  }
  function guestFromEvent(ev) {
    var s = ev.summary || '';
    var m = /^(?:reserved|booked|reservation)\s*[-:–]\s*(.+)$/i.exec(s);
    if (m) return m[1].trim();
    if (/^(reserved|booked|reservation|airbnb)/i.test(s) || !s) {
      var ph = /Phone Number \(Last 4 Digits\):\s*(\d{4})/i.exec(ev.description || '');
      return ph ? 'Guest ···' + ph[1] : '';
    }
    return s.slice(0, 60);
  }
  /* Adds or updates the bookings of one rental from a calendar file.
     Bookings removed from the calendar (cancelled) are removed if they are still in the future.
     Names, guest counts and notes typed in the app are kept. */
  function importICS(state, propId, events, now) {
    if (!getProp(state, propId)) throw new Error('Pick a rental.');
    var t = today(now), res = { added: 0, updated: 0, removed: 0, blocked: 0 };
    var seen = {};
    events.forEach(function (ev) {
      if (ev.blocked) { res.blocked++; return; }
      seen[ev.uid] = 1;
      var cur = state.stays.filter(function (s) { return s.propId === propId && s.uid === ev.uid; })[0];
      if (cur) {
        if (cur.from !== ev.from || cur.to !== ev.to) { cur.from = ev.from; cur.to = ev.to; res.updated++; }
        if (!cur.guest) cur.guest = guestFromEvent(ev);
      } else {
        state.stays.push({ id: uid('st'), propId: propId, guest: guestFromEvent(ev), from: ev.from, to: ev.to, guests: 0, note: '', src: 'ical', uid: ev.uid });
        res.added++;
      }
    });
    state.stays = state.stays.filter(function (s) {
      var gone = s.propId === propId && s.src === 'ical' && !seen[s.uid] && s.to >= t;
      if (gone) { res.removed++; delete state.cleanings[s.id]; }
      return !gone;
    });
    var p = getProp(state, propId); p.lastSync = now || new Date().toISOString();
    sortStays(state);
    return res;
  }

  /* ---------- Sharing with the cleaner ---------- */
  function scheduleItems(state, opts) {
    opts = opts || {};
    var from = opts.from || today(opts.now), to = addDays(from, (opts.days || 14) - 1);
    var who = String(opts.cleaner || '').trim().toLowerCase();
    return cleanings(state, from, to, opts.propId).filter(function (c) {
      return !c.done && (!who || c.cleaner.toLowerCase() === who);
    });
  }
  function scheduleText(state, opts) {
    opts = opts || {};
    var from = opts.from || today(opts.now), days = opts.days || 14, to = addDays(from, days - 1);
    var items = scheduleItems(state, opts);
    var L = ['🧹 Cleaning schedule' + (opts.cleaner ? ' for ' + opts.cleaner : '') + ': ' + fmtShort(from) + ' – ' + fmtShort(to)];
    if (!items.length) { L.push(''); L.push('No cleanings planned. 👍'); return L.join('\n'); }
    items.forEach(function (c) {
      L.push('');
      L.push(fmtDay(c.date).toUpperCase() + ' · ' + c.propName);
      L.push('From ' + fmtClock(c.start) + (c.sameDay ? ' · ⚡ ready by ' + fmtClock(c.until) + ' (same-day check-in)' : ''));
      L.push(c.next ? (c.sameDay ? 'Next guests: ' + (c.nextGuests || '?') + ' today' : 'Next check-in: ' + fmtDay(c.nextDate) + guestsText(c.nextGuests)) : 'No next booking yet');
      if (!opts.cleaner && c.cleaner) L.push('Cleaner: ' + c.cleaner);
      if (c.note) L.push('Note: ' + c.note);
    });
    L.push(''); L.push(items.length + ' cleaning' + (items.length > 1 ? 's' : '') + '. Reply ✅ when each one is done.');
    return L.join('\n');
  }
  function cleaningText(c, host) {
    var L = ['🧹 Cleaning: ' + c.propName, fmtDay(c.date) + ', from ' + fmtClock(c.start)];
    if (c.sameDay) L.push('⚡ Same-day check-in: ready by ' + fmtClock(c.until));
    L.push(c.next ? nextText(c) : 'No next booking yet');
    if (c.note) L.push('Note: ' + c.note);
    if (host) L.push('— ' + host);
    return L.join('\n');
  }
  function doneText(item) {
    return '✅ Cleaning done: ' + item.prop + ', ' + fmtDay(item.date) + (item.doneAt ? ' at ' + timeOf(item.doneAt) : '') + '.' + (item.report ? '\n' + item.report : '');
  }
  function timeOf(iso) { var d = new Date(iso); if (isNaN(d)) return ''; return fmtClock(pad(d.getHours()) + ':' + pad(d.getMinutes())); }

  function exportSchedule(state, opts, nowIso) {
    opts = opts || {};
    var items = scheduleItems(state, opts).map(function (c) {
      return { id: c.id, date: c.date, prop: c.propName, color: c.color, start: c.start, until: c.until, sameDay: c.sameDay, nextDate: c.nextDate, nextGuests: c.nextGuests, hasNext: !!c.next, cleaner: c.cleaner, note: c.note };
    });
    return JSON.stringify({
      app: APP, kind: 'schedule', v: VERSION, exportedAt: nowIso || new Date().toISOString(),
      data: { host: state.settings.host || '', cleaner: opts.cleaner || '', from: opts.from || today(opts.now), days: opts.days || 14, csLink: state.settings.csLink || '', items: items }
    }, null, 1);
  }
  function exportBackup(state, nowIso) {
    return JSON.stringify({ app: APP, kind: 'backup', v: VERSION, exportedAt: nowIso || new Date().toISOString(), data: state }, null, 1);
  }
  function validStay(s) { return s && typeof s.propId === 'string' && isYmd(s.from) && isYmd(s.to) && s.to > s.from; }
  function validProp(p) { return p && typeof p.id === 'string' && typeof p.name === 'string'; }
  function normalizeProp(p, i) {
    p.color = /^#[0-9a-f]{6}$/i.test(p.color) ? p.color : COLORS[i % COLORS.length];
    p.checkIn = isTime(p.checkIn) ? p.checkIn : '16:00';
    p.checkOut = isTime(p.checkOut) ? p.checkOut : '11:00';
    p.cleaner = typeof p.cleaner === 'string' ? p.cleaner : '';
    return p;
  }
  function normalizeItem(it) {
    return {
      id: String(it.id || uid('c')), date: it.date, prop: String(it.prop || 'Rental').slice(0, 60), color: /^#[0-9a-f]{6}$/i.test(it.color) ? it.color : COLORS[0],
      start: isTime(it.start) ? it.start : '11:00', until: isTime(it.until) ? it.until : '', sameDay: !!it.sameDay,
      nextDate: isYmd(it.nextDate) ? it.nextDate : '', nextGuests: clampInt(it.nextGuests, 0, 99), hasNext: !!it.hasNext,
      cleaner: String(it.cleaner || '').slice(0, 40), note: String(it.note || '').slice(0, 300)
    };
  }
  /* Reads a file made by exportBackup or exportSchedule. Returns {kind, data} or throws a readable Error. */
  function parseImport(text) {
    var o;
    try { o = JSON.parse(text); } catch (e) {
      if (String(text).indexOf('BEGIN:VCALENDAR') >= 0) throw new Error('This is a calendar file: import it from the Stays tab.');
      throw new Error('This file is not a Turnover Planner file.');
    }
    if (!o || o.app !== APP) throw new Error(o && o.app === 'clean-and-stock' ? 'This is a Clean & Stock file: open it in Clean & Stock.' : 'This file is not a Turnover Planner file.');
    if (o.v > VERSION) throw new Error('This file comes from a newer version of the app.');
    if (o.kind === 'schedule') {
      var d = o.data;
      if (!d || !Array.isArray(d.items) || !d.items.every(function (it) { return it && isYmd(it.date); })) throw new Error('The schedule in this file is damaged.');
      return { kind: 'schedule', data: { host: String(d.host || '').slice(0, 60), cleaner: String(d.cleaner || '').slice(0, 40), from: isYmd(d.from) ? d.from : d.items.length ? d.items[0].date : today(), days: clampInt(d.days, 1, 90), csLink: /^https?:\/\//.test(d.csLink || '') ? d.csLink : '', sentAt: o.exportedAt, items: d.items.map(normalizeItem), done: {} } };
    }
    if (o.kind === 'backup') {
      var s = o.data;
      if (!s || !Array.isArray(s.props) || !s.props.every(validProp) || !Array.isArray(s.stays) || !s.stays.every(validStay)) throw new Error('This backup is damaged.');
      s.props.forEach(normalizeProp);
      s.cleanings = s.cleanings && typeof s.cleanings === 'object' ? s.cleanings : {};
      s.settings = s.settings || { host: '', csLink: '' };
      s.received = s.received || null;
      s.started = true; s.v = VERSION;
      sortStays(s);
      return { kind: 'backup', data: s };
    }
    throw new Error('This file is not a Turnover Planner file.');
  }
  /* A cleaner received a new schedule: keep the "done" marks of cleanings that are still in it. */
  function receiveSchedule(state, sched) {
    var old = state.received;
    if (old && old.done) sched.items.forEach(function (it) { if (old.done[it.id]) sched.done[it.id] = old.done[it.id]; });
    state.received = sched; state.started = true;
    return sched;
  }

  function load(storage) {
    try {
      var raw = storage && storage.getItem(STORAGE_KEY);
      if (!raw) return emptyState();
      var s = JSON.parse(raw);
      if (!s || !Array.isArray(s.props) || !Array.isArray(s.stays)) return emptyState();
      s.cleanings = s.cleanings || {}; s.settings = s.settings || { host: '', csLink: '' }; s.received = s.received || null;
      return s;
    } catch (e) { return emptyState(); }
  }
  function save(storage, state) { storage.setItem(STORAGE_KEY, JSON.stringify(state)); }

  /* ---------- Sample data ---------- */
  function sampleState(now) {
    var t = today(now), s = emptyState();
    s.started = true; s.settings.host = 'Jordan'; s.settings.csLink = 'https://smaelovic.github.io/clean-and-stock/';
    var a = newProperty('Lakeview Cabin', 0), b = newProperty('Downtown Loft', 1), c = newProperty('Beach Bungalow', 2);
    a.cleaner = 'Maria'; b.cleaner = 'Maria'; c.cleaner = 'Luis'; b.checkIn = '15:00'; b.checkOut = '10:00';
    s.props = [a, b, c];
    var add = function (p, guest, f, n, g, src, note) { s.stays.push({ id: uid('st'), propId: p.id, guest: guest, from: addDays(t, f), to: addDays(t, f + n), guests: g, note: note || '', src: src || 'manual', uid: src === 'ical' ? 'sample-' + guest.replace(/\W/g, '') + f : undefined }); };
    add(a, 'Sarah Miller', -3, 3, 4, 'ical');
    add(a, 'The Nguyen family', 0, 4, 5, 'ical', 'Baby crib in the second bedroom');
    add(a, 'Tom Becker', 6, 3, 2, 'ical');
    add(a, 'Emma Clark', 11, 5, 3, 'ical');
    add(b, 'David Kim', -2, 3, 2, 'ical');
    add(b, 'Olivia Brown', 2, 2, 2, 'ical');
    add(b, 'Liam Garcia', 4, 3, 1, 'ical');
    add(b, 'Ava Wilson', 7, 2, 2, 'manual', 'Early check-in requested');
    add(b, 'Noah Davis', 9, 4, 2, 'ical');
    add(c, 'Chloe Martin', -5, 6, 6, 'manual');
    add(c, 'James Lee', 3, 4, 4, 'manual');
    add(c, 'Mia Lopez', 8, 3, 2, 'manual');
    sortStays(s);
    s.stays.forEach(function (st) { if (st.to < t) s.cleanings[st.id] = { done: true }; });
    var bk = s.stays.filter(function (st) { return st.guest === 'David Kim'; })[0];
    s.cleanings[bk.id] = { note: 'Check the balcony door lock' };
    return s;
  }

  var api = {
    STORAGE_KEY: STORAGE_KEY, VERSION: VERSION, COLORS: COLORS, MONTHS: MONTHS, MONTHS_LONG: MONTHS_LONG, DAYS: DAYS,
    uid: uid, clampInt: clampInt, clone: clone, isYmd: isYmd, parseYmd: parseYmd, toYmd: toYmd, today: today, addDays: addDays,
    daysBetween: daysBetween, isTime: isTime, fmtClock: fmtClock, fmtDay: fmtDay, fmtShort: fmtShort, fmtDate: fmtDate, dayLabel: dayLabel,
    newProperty: newProperty, emptyState: emptyState, getProp: getProp, getStay: getStay,
    stayError: stayError, overlaps: overlaps, nights: nights, saveStay: saveStay, deleteStay: deleteStay, staysOf: staysOf, stayLabel: stayLabel,
    nextArrival: nextArrival, cleaningFor: cleaningFor, cleanings: cleanings, updateCleaning: updateCleaning, windowText: windowText, nextText: nextText,
    guestsText: guestsText, cleanerList: cleanerList, agenda: agenda, summary: summary, monthGrid: monthGrid,
    parseICS: parseICS, guestFromEvent: guestFromEvent, importICS: importICS,
    scheduleItems: scheduleItems, scheduleText: scheduleText, cleaningText: cleaningText, doneText: doneText, timeOf: timeOf,
    exportSchedule: exportSchedule, exportBackup: exportBackup, parseImport: parseImport, receiveSchedule: receiveSchedule,
    load: load, save: save, sampleState: sampleState
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.TP = api;
})(this);

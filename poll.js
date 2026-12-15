// Scheduling Wizard '98 — анкета за дата без сървър.
// Цялото състояние е в линка (#p=...). Всеки телефон слива гласовете от всички
// линкове, които е отворил (localStorage), така че паралелно гласуване не губи гласове.
const $ = id => document.getElementById(id);
const app = $('app'), st = $('st');
const DEF_WHO = ['Атанас Халкалиев', 'Димитър Стоянов', 'Красимир Бичкиджиев', 'Dimitar Kostov'];
const DEF_PLACE = 'Temple Bar, ул. Княз Александър I 38, Пловдив';
const LABEL = { y: 'Да', m: 'Може би', n: 'Не', '-': '— ? —' };
const NEXT = { '-': 'y', y: 'm', m: 'n', n: 'y' };

function store(k, v) { try { v === undefined ? (v = localStorage.getItem(k)) : localStorage.setItem(k, v); return v; } catch (e) { return null; } }
function b64e(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  let bin = ''; bytes.forEach(b => bin += String.fromCharCode(b));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64d(str) {
  const bin = atob(str.replace(/-/g, '+').replace(/_/g, '/'));
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0))));
}
function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) k in e ? (e[k] = v) : e.setAttribute(k, v);
  e.append(...kids.filter(k => k != null)); return e;
}
const ico = (n, sz = 16) => el('img', { className: 'ico', src: `icons/${n}.png`, width: sz, height: sz, alt: '' });
const pad = n => String(n).padStart(2, '0');
function parseDT(s) { const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/.exec(s); return m ? new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5]) : null; }
function fmt(s) {
  const d = parseDT(s); if (!d) return s;
  return d.toLocaleDateString('bg-BG', { weekday: 'short', day: 'numeric', month: 'short' }) + ', ' +
    d.toLocaleTimeString('bg-BG', { hour: '2-digit', minute: '2-digit' });
}
const first = n => n.split(' ')[0];
const pollLink = P => location.origin + location.pathname + '#p=' + b64e(P);

// ---------- create ----------
function renderCreate() {
  st.textContent = 'Стъпка 1 от 2: създай анкета.';
  const opts = el('div');
  const addOpt = v => {
    const i = el('input', { type: 'datetime-local', value: v || '', required: true });
    const rm = el('button', { type: 'button', textContent: '×', onclick: () => { if (opts.children.length > 2) row.remove(); } });
    const row = el('div', { className: 'opt' }, i, rm); opts.append(row);
  };
  const base = new Date(); base.setHours(19, 0, 0, 0);
  for (let k = 1; k <= 3; k++) { const d = new Date(base); d.setDate(d.getDate() + k); addOpt(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T19:00`); }
  const f = el('form', { className: 'form' },
    el('h2', {}, ico('sched16'), ' Кога ще пием?'),
    el('label', { textContent: 'Повод' }), el('input', { name: 't', value: 'Бира с приятели', required: true }),
    el('label', { textContent: 'Място' }), el('input', { name: 'pl', value: DEF_PLACE }),
    el('label', { textContent: 'Варианти за ден и час' }), opts,
    el('button', { type: 'button', textContent: '+ Добави вариант', onclick: () => addOpt(), style: 'margin-top:4px' }),
    el('label', {}, 'Участници ', el('small', { textContent: '(по един на ред)' })),
    el('textarea', { name: 'n', value: DEF_WHO.join('\n') }),
    el('div', { className: 'actions' }, el('button', { innerHTML: '<b>Next &gt;</b>' })));
  f.onsubmit = e => {
    e.preventDefault();
    const fd = new FormData(f);
    const o = [...new Set([...opts.querySelectorAll('input')].map(i => i.value.replace('T', ' ')).filter(Boolean))].sort();
    const n = fd.get('n').split(/[\n,]/).map(x => x.trim()).filter(Boolean);
    if (o.length < 2) { st.textContent = 'Трябват поне 2 варианта.'; return; }
    if (n.length < 2) { st.textContent = 'Трябват поне 2 участника.'; return; }
    const P = { i: (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36)).slice(0, 8), t: fd.get('t').trim(), pl: fd.get('pl').trim(), o, n, v: {} };
    location.hash = 'p=' + b64e(P);
  };
  app.replaceChildren(f);
}

// ---------- poll ----------
function merge(P) {
  const key = 'beer98:poll:' + P.i;
  let S = null; try { S = JSON.parse(store(key)); } catch (e) { }
  if (S && S.o && S.o.join('|') === P.o.join('|')) {
    for (const [name, rec] of Object.entries(S.v || {})) {
      if (!P.v[name] || P.v[name][1] < rec[1]) P.v[name] = rec;
    }
  }
  store(key, JSON.stringify(P));
  history.replaceState(null, '', '#p=' + b64e(P));
  return P;
}

function renderPoll(P) {
  P = merge(P);
  const meKey = 'beer98:me';
  let me = store(meKey) || '';
  if (!P.n.includes(me)) me = P.n.find(n => first(n) === first(me)) || '';
  let mine = (P.v[me] && P.v[me][0]) || '-'.repeat(P.o.length);
  let dirty = false;

  const score = i => P.n.reduce((a, n) => { const c = (P.v[n] || ['-'])[0][i]; return a + (c === 'y' ? 1 : c === 'm' ? 0.5 : 0); }, 0);
  const draw = () => {
    const scores = P.o.map((_, i) => score(i)), best = Math.max(...scores);
    const voted = P.n.filter(n => P.v[n]), waiting = P.n.filter(n => !P.v[n]);
    const sel = el('select', { onchange: e => { me = e.target.value; store(meKey, me); mine = (P.v[me] && P.v[me][0]) || '-'.repeat(P.o.length); dirty = false; draw(); } },
      el('option', { value: '', textContent: '— избери —' }), ...P.n.map(n => el('option', { value: n, textContent: n, selected: n === me })));
    const rows = el('div', { className: 'rows' }, ...P.o.map((o, i) => {
      const ys = P.n.filter(n => (P.v[n] || ['-'])[0][i] === 'y').map(first), ms = P.n.filter(n => (P.v[n] || ['-'])[0][i] === 'm').map(first);
      const c = mine[i] || '-';
      const btn = el('button', { className: 'vote ' + (c === '-' ? '' : c), textContent: LABEL[c], disabled: !me,
        onclick: () => { mine = mine.slice(0, i) + NEXT[c] + mine.slice(i + 1); dirty = true; draw(); } });
      return el('div', { className: 'row' + (best > 0 && scores[i] === best ? ' best' : '') },
        el('div', {}, el('span', { className: 'd', textContent: fmt(o) }), ' ',
          best > 0 && scores[i] === best ? el('span', { className: 'star', textContent: '★ ВОДИ' }) : null,
          el('div', { className: 'cnt', textContent: `Да: ${ys.length} · Може би: ${ms.length}` })),
        btn,
        (ys.length || ms.length) ? el('div', { className: 'names', textContent: [ys.join(', '), ms.length ? '(може би: ' + ms.join(', ') + ')' : ''].filter(Boolean).join(' ') }) : null);
    }));
    const bestIdx = scores.indexOf(best);
    const send = el('button', { innerHTML: '<b>Запази и изпрати гласа</b>', disabled: !me || mine.includes('-'),
      onclick: async () => {
        P.v[me] = [mine, Date.now()]; dirty = false;
        merge(P); draw();
        const url = pollLink(P), text = `🗳️ ${first(me)} гласува за „${P.t}“. Гласувай и ти:`;
        if (navigator.share) { try { await navigator.share({ text, url }); st.textContent = 'Гласът е изпратен.'; return; } catch (e) { } }
        try { await navigator.clipboard.writeText(text + ' ' + url); st.textContent = 'Линкът е копиран. Пусни го в групата.'; }
        catch (e) { st.textContent = 'Копирай линка от адреса и го пусни в групата.'; }
      } });
    const copy = el('button', { textContent: 'Копирай линка', onclick: async () => {
      try { await navigator.clipboard.writeText(pollLink(P)); st.textContent = 'Линкът е копиран.'; } catch (e) { st.textContent = pollLink(P); } } });
    const inv = new URL('invite.html', location.href);
    if (best > 0) {
      inv.searchParams.set('event', P.t); inv.searchParams.set('date', P.o[bestIdx]);
      if (P.pl) inv.searchParams.set('place', P.pl); inv.searchParams.set('who', P.n.join(','));
    }
    app.replaceChildren(...[
      el('h2', {}, ico('sched16'), ' ', P.t),
      P.pl ? el('p', { textContent: 'Място: ' + P.pl }) : null,
      el('div', { className: 'who' }, el('span', { textContent: 'Аз съм:' }), sel),
      !me ? el('p', {}, el('small', { textContent: 'Избери името си, после натискай бутоните: Да → Може би → Не.' })) : null,
      rows,
      el('div', { className: 'actions' }, send, copy),
      best > 0 ? el('div', { className: 'actions', style: 'margin-top:0' },
        el('a', { className: 'btn', href: inv.href }, ico('beer16'), ' Направи покана за ' + fmt(P.o[bestIdx]))) : null,
      el('p', {}, el('small', { textContent: 'Гласовете живеят в линка. Винаги отваряй последния линк от групата — телефонът ти помни и сглобява всички гласове, които е виждал.' }))].filter(Boolean));
    st.textContent = `Гласували: ${voted.length} от ${P.n.length}` + (waiting.length ? ' · Чакат: ' + waiting.map(first).join(', ') : ' · Всички гласуваха!') + (dirty ? ' · Незапазено' : '');
  };
  draw();
}

function route() {
  const m = /[#&]p=([^&]+)/.exec(location.hash);
  if (!m) return renderCreate();
  try { const P = b64d(m[1]); if (!P || !P.i || !Array.isArray(P.o) || !Array.isArray(P.n)) throw 0; P.v = P.v || {}; renderPoll(P); }
  catch (e) { st.textContent = 'Повреден линк. Създай нова анкета.'; renderCreate(); }
}
window.addEventListener('hashchange', route);
route();
function tick() { $('clock').textContent = new Date().toLocaleTimeString('bg-BG', { hour: '2-digit', minute: '2-digit' }); }
tick(); setInterval(tick, 1000);

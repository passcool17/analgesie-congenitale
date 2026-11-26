import { SOURCES, CONSULTE } from './sources.js';
import { SECTIONS, RAPPEL } from './content.js';
import { LEXIQUE } from './lexique.js';
import { QUIZ } from './quiz.js';
import { ILLU, art } from './art.js';

export const VERSION = '1.1.1';
const $ = (s, r = document) => r.querySelector(s);
const main = $('#main');
const srcIndex = Object.fromEntries(SOURCES.map((s, i) => [s.id, i + 1]));
const srcById = Object.fromEntries(SOURCES.map((s) => [s.id, s]));
const lexById = Object.fromEntries(LEXIQUE.map((l) => [l.id, l]));
const secById = Object.fromEntries(SECTIONS.map((s) => [s.id, s]));

/* ---------- petits outils DOM ---------- */
function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === false || v == null) continue;
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null && k !== false) e.append(k.nodeType ? k : document.createTextNode(k));
  return e;
}
const svgIcon = (d, size = 24) => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', size); s.setAttribute('height', size);
  s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false');
  s.innerHTML = `<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</g>`;
  return s;
};
const norm = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/[’']/g, ' ');
const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/* ---------- lexique : liens automatiques ---------- */
const variantMap = new Map();
for (const l of LEXIQUE) for (const v of l.variantes) variantMap.set(v.toLowerCase(), l.id);
const glossRe = new RegExp(`(?<![\\p{L}\\p{N}])(${[...variantMap.keys()].sort((a, b) => b.length - a.length).map(esc).join('|')})(?![\\p{L}\\p{N}])`, 'giu');

function linkTerms(text, seen) {
  const out = []; let last = 0;
  for (const m of text.matchAll(glossRe)) {
    const id = variantMap.get(m[1].toLowerCase());
    if (!seen || seen.has(id)) continue;
    seen.add(id);
    if (m.index > last) out.push(text.slice(last, m.index));
    out.push(h('button', { type: 'button', class: 'gloss', 'data-term': id, 'aria-haspopup': 'dialog', title: 'Voir la définition' }, m[1]));
    last = m.index + m[1].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}
function rich(text, seen) {
  const frag = document.createDocumentFragment();
  text.split('**').forEach((part, i) => {
    const nodes = linkTerms(part, seen);
    if (i % 2) frag.append(h('strong', null, ...nodes)); else frag.append(...nodes);
  });
  return frag;
}

/* ---------- citations ---------- */
function citeLink(id) {
  const n = srcIndex[id]; const s = srcById[id];
  return h('a', { class: 'cite', href: `#/sources/${id}`, 'aria-label': `Source ${n} : ${s.titre}` }, `[${n}]`);
}
function cites(ids) {
  if (!ids || !ids.length) return null;
  const sorted = [...new Set(ids)].sort((a, b) => srcIndex[a] - srcIndex[b]);
  return h('span', { class: 'cites' }, ' ', ...sorted.flatMap((id, i) => [i ? ' ' : '', citeLink(id)]));
}

/* ---------- sections citées par source ---------- */
function collectIds(sec) {
  const ids = new Set();
  const add = (a) => (a || []).forEach((x) => ids.add(x));
  for (const b of sec.blocs) {
    add(b.s);
    (b.items || []).forEach((it) => { add(it.s); if (it.id) ids.add(it.id); });
  }
  return ids;
}
const sectionsBySource = {};
for (const sec of SECTIONS) for (const id of collectIds(sec)) (sectionsBySource[id] ||= []).push(sec);
for (const l of LEXIQUE) for (const id of l.src || []) { (sectionsBySource[id] ||= []); if (!sectionsBySource[id].includes('lexique')) sectionsBySource[id].push('lexique'); }
for (const q of QUIZ) for (const id of q.s || []) { (sectionsBySource[id] ||= []); if (!sectionsBySource[id].includes('quiz')) sectionsBySource[id].push('quiz'); }

/* ---------- illustrations ---------- */
function figure(id, mini = false) {
  const meta = ILLU[id];
  const fig = h('figure', { class: `illu ${mini ? 'illu-mini' : id === 'hero' ? 'illu-hero' : 'illu-section'}`, style: `aspect-ratio:${meta.w}/${meta.h}` });
  if (meta.pret) {
    const attrs = { src: meta.fichier, width: String(meta.w), height: String(meta.h), alt: meta.alt, decoding: 'async' };
    if (id === 'hero') { attrs.loading = 'eager'; attrs.fetchpriority = 'high'; }
    else attrs.loading = 'lazy';
    fig.append(h('img', attrs));
  } else fig.append(art(id));
  return fig;
}
const tileArt = (id) => { const f = h('div', { class: 'tile-art' }); f.append(art(id)); return f; };

/* ---------- mémoire locale ---------- */
const store = {
  get(k, d) { try { const v = localStorage.getItem('icd.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('icd.' + k, JSON.stringify(v)); } catch { /* stockage indisponible */ } },
};

/* ---------- blocs ---------- */
function externalLink(href, label, cls = '') {
  return h('a', { href, class: cls, target: '_blank', rel: 'noopener noreferrer' }, label, h('span', { class: 'vh' }, ' (s’ouvre dans un nouvel onglet)'), h('span', { class: 'ext', 'aria-hidden': 'true' }, ' ↗'));
}

function renderBlock(b, seen) {
  switch (b.t) {
    case 'h': return h('h3', null, b.x);
    case 'p': return h('p', null, rich(b.x, seen), cites(b.s));
    case 'ul': { const ul = h('ul', { class: 'list' }, ...b.i.map((x) => h('li', null, rich(x, seen)))); const wrap = h('div'); wrap.append(ul); const c = cites(b.s); if (c) wrap.append(h('p', { class: 'cites-line' }, 'Sources :', c)); return wrap; }
    case 'note': return h('aside', { class: 'note' }, h('p', null, rich(b.x, seen), cites(b.s)));
    case 'genes': return genes(b, seen);
    case 'faq': return faq(b);
    case 'res': return resBlock(b);
    case 'check': return checklist(b, seen);
    default: return null;
  }
}

function genes(b, seen) {
  const wrap = h('div', { class: 'genes' });
  for (const g of b.items) {
    wrap.append(h('article', { class: 'gene' },
      h('header', null, h('h3', null, g.gene), h('span', { class: `tag ${g.tr === 'Dominante' ? 'tag-dom' : ''}` }, g.tr)),
      h('p', { class: 'gene-forme' }, g.forme),
      h('ul', { class: 'list' }, ...g.pts.map((x) => h('li', null, rich(x, seen))))));
  }
  const out = h('div'); out.append(wrap);
  const c = cites(b.s); if (c) out.append(h('p', { class: 'cites-line' }, 'Sources :', c));
  return out;
}

function faq(b) {
  const wrap = h('div', { class: 'faq' });
  b.items.forEach((it) => {
    wrap.append(h('details', null, h('summary', null, it.q), h('div', { class: 'faq-a' }, h('p', null, rich(it.r, new Set()), cites(it.s)))));
  });
  return wrap;
}

function resBlock(b) {
  const sec = h('section', { class: 'res' }, h('h3', null, b.groupe));
  const ul = h('ul', { class: 'res-list' });
  for (const it of b.items) {
    const s = srcById[it.id];
    ul.append(h('li', null,
      externalLink(s.url, it.nom, 'res-link'),
      h('span', { class: 'res-desc' }, it.desc),
      h('span', { class: 'res-meta' }, 'Source ', citeLink(it.id))));
  }
  sec.append(ul); return sec;
}

function dayKey() { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }
function checklist(b, seen) {
  const all = store.get('checks', {});
  let rec = all[b.id] || { d: dayKey(), done: [] };
  if (b.quotidien && rec.d !== dayKey()) rec = { d: dayKey(), done: [] };
  const save = () => { all[b.id] = rec; store.set('checks', all); };
  const box = h('section', { class: 'check', 'aria-labelledby': `ck-${b.id}` });
  const count = h('span', { class: 'check-count', role: 'status' });
  const upd = () => { count.textContent = `${rec.done.length} sur ${b.i.length} faits`; };
  const ul = h('ul', { class: 'check-list' });
  b.i.forEach((txt, i) => {
    const id = `ck-${b.id}-${i}`;
    const inp = h('input', { type: 'checkbox', id, checked: rec.done.includes(i) });
    inp.addEventListener('change', () => { rec.done = inp.checked ? [...new Set([...rec.done, i])] : rec.done.filter((x) => x !== i); save(); upd(); });
    ul.append(h('li', null, inp, h('label', { for: id }, rich(txt, seen))));
  });
  const reset = h('button', { type: 'button', class: 'btn ghost small', onclick: () => { rec.done = []; save(); ul.querySelectorAll('input').forEach((x) => { x.checked = false; }); upd(); } }, 'Tout décocher');
  box.append(h('h3', { id: `ck-${b.id}` }, b.titre), h('p', { class: 'muted' }, b.intro), ul, h('div', { class: 'check-foot' }, count, reset));
  const c = cites(b.s); if (c) box.append(h('p', { class: 'cites-line' }, 'Sources :', c));
  upd(); return box;
}

/* ---------- vues ---------- */
function disclaimer(home) { return h('aside', { class: 'rappel', role: 'note' }, h('strong', null, 'Important : '), home ? 'Cette application informe, elle ne remplace pas l’avis d’un médecin. Pour toute question sur une personne en particulier, parlez-en à son équipe soignante ou à un centre de référence.' : RAPPEL); }
function footer() { return h('footer', { class: 'foot' }, h('p', null, 'Information générale, pas un avis médical. Consultez un spécialiste ou un centre de référence pour toute situation précise.'), h('p', { class: 'muted' }, `Version ${VERSION} · sources consultées le ${CONSULTE}`)); }
function view(title, ...kids) { main.replaceChildren(...kids.flat().filter(Boolean)); document.title = title ? `${title} · Comprendre l’ICD` : 'Comprendre l’insensibilité congénitale à la douleur'; }
function pageHead(eyebrow, title, lead) { return h('header', { class: 'page-head' }, eyebrow && h('p', { class: 'eyebrow' }, eyebrow), h('h1', { id: 'h1', tabindex: '-1' }, title), lead && h('p', { class: 'lead' }, lead)); }

function homeView() {
  const form = h('form', { class: 'search-form', role: 'search', onsubmit: (e) => { e.preventDefault(); const q = new FormData(e.target).get('q').trim(); location.hash = `#/recherche${q ? '?q=' + encodeURIComponent(q) : ''}`; } },
    h('label', { for: 'hq', class: 'vh' }, 'Rechercher dans les fiches'),
    h('input', { id: 'hq', name: 'q', type: 'search', placeholder: 'Rechercher : anhidrose, SCN9A, école…', autocomplete: 'off', enterkeyhint: 'search' }),
    h('button', { type: 'submit', class: 'btn' }, 'Chercher'));
  const list = h('ol', { class: 'cards' });
  SECTIONS.forEach((s, i) => list.append(h('li', null, h('a', { class: 'card', href: `#/fiche/${s.id}` }, h('span', { class: 'card-n', 'aria-hidden': 'true' }, String(i + 1)), h('span', { class: 'card-t' }, h('strong', null, s.titre), h('span', null, s.court)), h('span', { class: 'chev', 'aria-hidden': 'true' }, '›')))));
  const extras = h('ul', { class: 'extras' },
    ...[['lexique', 'Lexique', `${LEXIQUE.length} termes expliqués`, '#/lexique'], ['quiz', 'Quiz', '10 questions', '#/quiz'], ['sources', 'Sources', `${SOURCES.length} références`, '#/sources']]
      .map(([id, t, d, href]) => h('li', null, h('a', { class: 'tile', href }, tileArt(id), h('strong', null, t), h('span', null, d)))));
  view('', figure('hero'),
    h('header', { class: 'page-head home-head' }, h('p', { class: 'eyebrow' }, 'Pour les familles et les proches'), h('h1', { id: 'h1', tabindex: '-1' }, 'Comprendre l’insensibilité congénitale à la douleur'),
      h('p', { class: 'lead' }, 'Des fiches claires en français sur une maladie génétique extrêmement rare : l’absence de douleur dès la naissance.')),
    disclaimer(true), form,
    h('h2', { class: 'sec-title' }, 'Les 9 fiches'), list,
    h('h2', { class: 'sec-title' }, 'Pour aller plus loin'), extras, footer());
}

function sectionView(id) {
  const sec = secById[id]; if (!sec) return notFound();
  const i = SECTIONS.indexOf(sec); const seen = new Set();
  const ids = [...collectIds(sec)].sort((a, b) => srcIndex[a] - srcIndex[b]);
  const body = h('div', { class: 'prose' }, ...sec.blocs.map((b) => renderBlock(b, seen)));
  const prev = SECTIONS[i - 1], next = SECTIONS[i + 1];
  view(sec.titre,
    h('nav', { class: 'crumb', 'aria-label': 'Fil d’Ariane' }, h('a', { href: '#/' }, '‹ Toutes les fiches')),
    figure(sec.id),
    pageHead(`Fiche ${i + 1} sur ${SECTIONS.length}`, sec.titre, sec.court),
    h('section', { class: 'retenir', 'aria-labelledby': 'rt' }, h('h2', { id: 'rt' }, 'L’essentiel'), h('ul', { class: 'list' }, ...sec.retenir.map((x) => h('li', null, x)))),
    body, disclaimer(),
    h('section', { class: 'fiche-src', 'aria-labelledby': 'fs' }, h('h2', { id: 'fs' }, 'Sources de cette fiche'),
      h('ul', { class: 'src-chips' }, ...ids.map((s) => h('li', null, h('a', { href: `#/sources/${s}` }, h('span', { class: 'n' }, `[${srcIndex[s]}]`), ' ', shortName(srcById[s]))))),
      h('p', null, h('a', { class: 'btn ghost', href: '#/sources' }, 'Voir le tableau complet des sources'))),
    h('nav', { class: 'pager', 'aria-label': 'Fiches voisines' }, prev ? h('a', { class: 'btn ghost', href: `#/fiche/${prev.id}`, rel: 'prev' }, '‹ ', prev.titre) : h('span'), next ? h('a', { class: 'btn', href: `#/fiche/${next.id}`, rel: 'next' }, next.titre, ' ›') : h('span')),
    footer());
}
function shortName(s) { return s.titre.length > 52 ? s.titre.slice(0, 50).trimEnd() + '…' : s.titre; }

function lexiqueView(focus) {
  const input = h('input', { id: 'lq', type: 'search', placeholder: 'Filtrer les termes…', autocomplete: 'off' });
  const ul = h('ul', { class: 'lex' });
  const sorted = [...LEXIQUE].sort((a, b) => a.terme.localeCompare(b.terme, 'fr'));
  const items = sorted.map((l) => {
    const li = h('li', { id: `lex-${l.id}`, class: 'lex-item' }, h('h2', null, l.terme), h('p', null, l.def), h('p', { class: 'cites-line' }, 'Sources :', cites(l.src)));
    ul.append(li); return { l, li };
  });
  const status = h('p', { class: 'muted', role: 'status', id: 'lex-status' });
  input.addEventListener('input', () => {
    const q = norm(input.value.trim()); let n = 0;
    items.forEach(({ l, li }) => { const ok = !q || norm(l.terme + ' ' + l.def + ' ' + l.variantes.join(' ')).includes(q); li.hidden = !ok; if (ok) n++; });
    status.textContent = q ? `${n} terme${n > 1 ? 's' : ''}` : '';
  });
  view('Lexique', pageHead(null, 'Lexique', 'Les mots difficiles, expliqués simplement. Dans les fiches, les mots soulignés ouvrent leur définition.'),
    figure0('lexique'), h('div', { class: 'search-form single' }, h('label', { for: 'lq', class: 'vh' }, 'Filtrer le lexique'), input), status, ul,
    h('p', { class: 'muted' }, 'Définitions rédigées pour cette application à partir des sources indiquées et du vocabulaire médical courant.'), footer());
  if (focus && $(`#lex-${focus}`)) { const el = $(`#lex-${focus}`); el.classList.add('hl'); el.scrollIntoView({ block: 'start' }); }
}
function figure0(id) { return figure(id, true); }

/* ---------- recherche ---------- */
let INDEX = null;
function buildIndex() {
  const out = [];
  const flat = (b) => {
    if (b.t === 'p' || b.t === 'note' || b.t === 'h') return [b.x];
    if (b.t === 'ul') return [b.i.join(' · ')];
    if (b.t === 'genes') return b.items.map((g) => `${g.gene}. ${g.forme}. ${g.pts.join(' ')}`);
    if (b.t === 'check') return [`${b.titre}. ${b.i.join(' · ')}`];
    return [];
  };
  const clean = (t) => t.replace(/\*\*/g, '');
  for (const s of SECTIONS) {
    let head = '';
    for (const b of s.blocs) {
      if (b.t === 'h') head = b.x;
      if (b.t === 'faq') b.items.forEach((q) => out.push({ type: 'FAQ', titre: q.q, texte: clean(q.r), href: `#/fiche/faq`, sec: s.titre }));
      else if (b.t === 'res') b.items.forEach((r) => out.push({ type: 'Ressource', titre: r.nom, texte: r.desc, href: `#/fiche/${s.id}`, sec: s.titre }));
      else flat(b).forEach((t) => out.push({ type: 'Fiche', titre: head || s.titre, texte: clean(t), href: `#/fiche/${s.id}`, sec: s.titre }));
    }
    out.push({ type: 'Fiche', titre: s.titre, texte: s.court + ' ' + s.retenir.join(' '), href: `#/fiche/${s.id}`, sec: s.titre, top: true });
  }
  LEXIQUE.forEach((l) => out.push({ type: 'Lexique', titre: l.terme, texte: l.def, href: `#/lexique/${l.id}`, sec: 'Lexique', extra: l.variantes.join(' ') }));
  SOURCES.forEach((s) => out.push({ type: 'Source', titre: s.titre, texte: `${s.org} ${s.annee}`, href: `#/sources/${s.id}`, sec: 'Sources' }));
  out.forEach((r) => { r.n = norm(`${r.titre} ${r.texte} ${r.extra || ''}`); r.nt = norm(r.titre); });
  return out;
}
function search(q) {
  INDEX ||= buildIndex();
  const toks = norm(q).split(/\s+/).filter((t) => t.length >= 2);
  if (!toks.length) return [];
  const hits = [];
  for (const r of INDEX) {
    if (!toks.every((t) => r.n.includes(t))) continue;
    let sc = 0; toks.forEach((t) => { sc += r.nt.includes(t) ? 6 : 0; sc += r.n.split(t).length - 1; });
    if (r.type === 'Lexique') sc += 4; if (r.top) sc += 2;
    hits.push({ r, sc });
  }
  hits.sort((a, b) => b.sc - a.sc);
  const perSec = {}; const outHits = [];
  for (const { r } of hits) { const k = r.type + r.sec; perSec[k] = (perSec[k] || 0) + 1; if (perSec[k] <= 3) outHits.push(r); }
  return outHits.slice(0, 30);
}
function snippet(text, toks) {
  const n = norm(text); let at = -1;
  for (const t of toks) { const i = n.indexOf(t); if (i >= 0 && (at < 0 || i < at)) at = i; }
  let start = Math.max(0, at - 50); if (start > 0) { const sp = text.indexOf(' ', start); if (sp > 0 && sp < at) start = sp + 1; } const piece = text.slice(start, start + 170);
  return (start > 0 ? '… ' : '') + piece + (start + 170 < text.length ? ' …' : '');
}
function markInto(parent, text, toks) {
  const n = norm(text); const ranges = [];
  toks.forEach((t) => { let i = n.indexOf(t); while (i >= 0) { ranges.push([i, i + t.length]); i = n.indexOf(t, i + t.length); } });
  ranges.sort((a, b) => a[0] - b[0]);
  let pos = 0;
  for (const [a, b] of ranges) { if (a < pos) continue; if (a > pos) parent.append(text.slice(pos, a)); parent.append(h('mark', null, text.slice(a, b))); pos = b; }
  parent.append(text.slice(pos));
}
function searchView(q0) {
  const input = h('input', { id: 'sq', type: 'search', value: q0 || '', placeholder: 'Un mot, un gène, un symptôme…', autocomplete: 'off', enterkeyhint: 'search' });
  const out = h('div', { class: 'results' });
  const status = h('p', { class: 'muted', role: 'status', id: 'sq-status' });
  let timer;
  const run = () => {
    const q = input.value.trim(); const toks = norm(q).split(/\s+/).filter((t) => t.length >= 2);
    out.replaceChildren();
    history.replaceState(null, '', q ? `#/recherche?q=${encodeURIComponent(q)}` : '#/recherche');
    if (!toks.length) { status.textContent = ''; out.append(h('p', { class: 'empty' }, 'Tapez au moins 2 lettres. Essayez « anhidrose », « SCN9A » ou « école ».')); return; }
    const res = search(q);
    status.textContent = res.length ? `${res.length} résultat${res.length > 1 ? 's' : ''}` : 'Aucun résultat';
    if (!res.length) { out.append(h('div', { class: 'empty' }, h('p', null, 'Rien ne correspond à « ', q, ' ». Essayez un autre mot, ou parcourez les fiches.'), h('a', { class: 'btn ghost', href: '#/' }, 'Voir les fiches'))); return; }
    const ul = h('ul', { class: 'res-hits' });
    res.forEach((r) => { const p = h('p', { class: 'hit-text' }); markInto(p, snippet(r.texte, toks), toks); const t = h('strong', { class: 'hit-t' }); markInto(t, r.titre, toks); ul.append(h('li', null, h('a', { class: 'hit', href: r.href }, h('span', { class: 'hit-type' }, r.type === r.sec ? r.type : `${r.type} · ${r.sec}`), t, p))); });
    out.append(ul);
  };
  input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 120); });
  view('Recherche', pageHead(null, 'Recherche', 'Cherche dans les fiches, la FAQ, le lexique et les sources.'),
    h('form', { class: 'search-form single', role: 'search', onsubmit: (e) => { e.preventDefault(); run(); input.blur(); } }, h('label', { for: 'sq', class: 'vh' }, 'Rechercher'), input, h('button', { type: 'submit', class: 'btn' }, 'Chercher')),
    status, out, footer());
  run();
}

/* ---------- quiz ---------- */
function quizView() {
  let i = 0, score = 0;
  const box = h('div', { class: 'quiz' });
  const best = () => store.get('quizBest', null);
  const start = () => { i = 0; score = 0; ask(); };
  const intro = () => {
    const b = best();
    box.replaceChildren(h('p', { class: 'lead' }, `${QUIZ.length} questions, avec une explication après chaque réponse. Rien n’est envoyé : seul votre meilleur score reste sur cet appareil.`),
      b != null && h('p', { class: 'best' }, `Meilleur score : ${b} sur ${QUIZ.length}`),
      h('button', { type: 'button', class: 'btn big', onclick: start }, 'Commencer le quiz'));
  };
  function ask() {
    const q = QUIZ[i]; let done = false;
    const name = `q${i}`;
    const fs = h('fieldset', { class: 'opts' }, h('legend', { id: 'qlegend' }, q.q));
    q.o.forEach((o, k) => fs.append(h('label', { class: 'opt' }, h('input', { type: 'radio', name, value: String(k) }), h('span', null, o))));
    const fb = h('div', { class: 'feedback', role: 'status', 'aria-live': 'polite' });
    const go = h('button', { type: 'submit', class: 'btn big' }, 'Valider');
    const form = h('form', { class: 'qform', onsubmit: (e) => {
      e.preventDefault();
      if (done) { i++; if (i < QUIZ.length) ask(); else finish(); return; }
      const v = form.elements[name].value; if (v === '') { fb.replaceChildren(h('p', { class: 'warn' }, 'Choisissez une réponse.')); return; }
      done = true; const ok = Number(v) === q.a; if (ok) score++;
      fs.disabled = true;
      [...fs.querySelectorAll('.opt')].forEach((l, k) => { if (k === q.a) l.classList.add('good'); else if (String(k) === v) l.classList.add('bad'); });
      fb.replaceChildren(h('p', { class: ok ? 'ok' : 'ko' }, h('strong', null, ok ? 'Bonne réponse. ' : 'Pas tout à fait. '), ok ? '' : `La bonne réponse : ${q.o[q.a]}. `), h('p', null, q.e, cites(q.s)));
      go.textContent = i + 1 < QUIZ.length ? 'Question suivante' : 'Voir mon résultat'; go.focus();
    } }, fs, fb, go);
    box.replaceChildren(h('p', { class: 'qcount' }, `Question ${i + 1} sur ${QUIZ.length}`), h('progress', { max: QUIZ.length, value: i, 'aria-label': 'Avancement du quiz' }), form);
    fs.querySelector('input')?.focus({ preventScroll: true });
  }
  function finish() {
    const b = best(); const isBest = b == null || score > b; if (isBest) store.set('quizBest', score);
    box.replaceChildren(h('h2', { class: 'score' }, `${score} sur ${QUIZ.length}`), h('p', { class: 'lead', role: 'status' }, score >= 8 ? 'Très bien, vous avez bien compris l’essentiel.' : score >= 5 ? 'Bien. Les fiches peuvent vous aider à revoir quelques points.' : 'C’est un début. Les fiches sont là pour ça, prenez votre temps.'),
      isBest && h('p', { class: 'best' }, 'Nouveau meilleur score !'), h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn big', onclick: start }, 'Recommencer'), h('a', { class: 'btn ghost big', href: '#/' }, 'Revoir les fiches')));
    box.querySelector('h2').setAttribute('tabindex', '-1'); box.querySelector('h2').focus();
  }
  intro();
  view('Quiz', pageHead(null, 'Quiz', 'Testez ce que vous avez retenu.'), figure0('quiz'), box, footer());
}

/* ---------- sources ---------- */
function sourcesView(focus) {
  const rows = SOURCES.map((s, i) => {
    const secs = (sectionsBySource[s.id] || []).map((x) => (x === 'lexique' ? h('a', { href: '#/lexique' }, 'Lexique') : x === 'quiz' ? h('a', { href: '#/quiz' }, 'Quiz') : h('a', { href: `#/fiche/${x.id}` }, x.titre)));
    return h('tr', { id: `src-${s.id}` },
      h('td', { 'data-label': 'N°', class: 'c-n' }, `[${i + 1}]`),
      h('td', { 'data-label': 'Titre', class: 'c-t' }, h('div', null, externalLink(s.url, s.titre), h('span', { class: 'tag' }, s.langue))),
      h('td', { 'data-label': 'Organisation / auteurs' }, s.org),
      h('td', { 'data-label': 'Année' }, s.annee),
      h('td', { 'data-label': 'Type' }, s.type),
      h('td', { 'data-label': 'Sections' }, h('ul', { class: 'sec-chips' }, ...secs.map((a) => h('li', null, a)))),
      h('td', { 'data-label': 'Lien', class: 'c-l' }, externalLink(s.url, s.url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''), 'url')));
  });
  const tbl = h('table', { class: 'src-table' }, h('caption', { class: 'vh' }, 'Sources utilisées'),
    h('thead', null, h('tr', null, ...['N°', 'Titre', 'Organisation / auteurs', 'Année', 'Type', 'Sections', 'Lien'].map((x) => h('th', { scope: 'col' }, x)))), h('tbody', null, ...rows));
  view('Sources', pageHead(null, 'Sources', `Toutes les sources utilisées pour cette application, vérifiées en ligne le ${CONSULTE}. Dans les fiches, les numéros entre crochets, comme [1], renvoient à ce tableau.`),
    h('aside', { class: 'note' }, h('p', null, '**Important :** ces sources sont des documents publics, souvent en anglais. Elles ne remplacent pas l’avis d’un médecin.'.split('**').map((t, k) => k % 2 ? h('strong', null, t) : t))),
    figure0('sources'), h('div', { class: 'table-wrap' }, tbl),
    h('p', { class: 'muted' }, 'Wikipédia est une source secondaire : nous l’utilisons seulement pour le contexte, et pour des informations recoupées avec les autres sources.'), footer());
  if (focus && $(`#src-${focus}`)) { const el = $(`#src-${focus}`); el.classList.add('hl'); el.scrollIntoView({ block: 'center' }); }
}

function notFound() { view('Page introuvable', pageHead(null, 'Page introuvable', 'Cette page n’existe pas.'), h('p', null, h('a', { class: 'btn', href: '#/' }, 'Retour aux fiches')), footer()); }

/* ---------- onglets ---------- */
const TABS = [
  ['fiches', 'Fiches', '#/', '<path d="M6 3.5h9l3 3v14H6z"/><path d="M9 11h6M9 15h6"/>'],
  ['recherche', 'Recherche', '#/recherche', '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.500 4.500"/>'],
  ['lexique', 'Lexique', '#/lexique', '<path d="M5 19 9.500 5h1L15 19"/><path d="M7 14h6"/><path d="M18 8v11"/>'],
  ['quiz', 'Quiz', '#/quiz', '<circle cx="12" cy="12" r="8.500"/><path d="M9.500 9.500c0-3 5-3 5 0 0 2-2.500 2-2.500 4.500"/><path d="M12 17.200v.1"/>'],
  ['sources', 'Sources', '#/sources', '<path d="M7 3.500h7l4 4v13H7z"/><path d="M14 3.500v4h4"/><path d="M10 12h5M10 16h5"/>'],
];
function buildTabs() {
  const nav = $('#tabs');
  TABS.forEach(([id, label, href, d]) => nav.append(h('a', { href, 'data-tab': id }, svgIcon(d), h('span', null, label))));
}
function setTab(name) { document.querySelectorAll('#tabs a').forEach((a) => { if (a.dataset.tab === name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }); }

/* ---------- routeur ---------- */
function route(first) {
  const raw = location.hash.replace(/^#\/?/, ''); const [path, query = ''] = raw.split('?'); const parts = path.split('/').filter(Boolean);
  const params = new URLSearchParams(query);
  const [a, b] = parts;
  if (!a) { setTab('fiches'); homeView(); }
  else if (a === 'fiche') { setTab('fiches'); sectionView(b); }
  else if (a === 'recherche') { setTab('recherche'); searchView(params.get('q') || ''); }
  else if (a === 'lexique') { setTab('lexique'); lexiqueView(b); }
  else if (a === 'quiz') { setTab('quiz'); quizView(); }
  else if (a === 'sources') { setTab('sources'); sourcesView(b); }
  else { setTab(''); notFound(); }
  if (!first) { if (!(a === 'sources' && b) && !(a === 'lexique' && b)) window.scrollTo(0, 0); if (!(a === 'recherche')) $('#h1')?.focus({ preventScroll: true }); }
  else if (a === 'recherche' && !params.get('q')) { /* champ prêt */ }
}
let lastPath = '';
window.addEventListener('hashchange', () => { const p = location.hash.split('?')[0]; if (p === lastPath && p === '#/recherche') return; lastPath = p; route(false); });

/* ---------- boîte de définition ---------- */
const dlg = $('#gloss'); let opener = null;
document.addEventListener('click', (e) => {
  const t = e.target.closest('button.gloss'); if (!t) return;
  const l = lexById[t.dataset.term]; if (!l) return; opener = t;
  $('#gloss-t').textContent = l.terme; $('#gloss-d').textContent = l.def;
  const s = $('#gloss-s'); s.replaceChildren('Sources :', cites(l.src));
  $('#gloss-l').setAttribute('href', `#/lexique/${l.id}`);
  dlg.showModal();
});
$('#gloss-x').addEventListener('click', () => dlg.close());
dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
dlg.addEventListener('close', () => { opener?.focus(); });
dlg.addEventListener('click', (e) => { if (e.target.closest('a')) dlg.close(); });

/* ---------- installation et hors ligne ---------- */
let deferred = null; const installBtn = $('#install');
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; installBtn.hidden = false; });
installBtn.addEventListener('click', async () => { if (!deferred) return; deferred.prompt(); await deferred.userChoice; deferred = null; installBtn.hidden = true; });
window.addEventListener('appinstalled', () => { installBtn.hidden = true; });
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

buildTabs(); lastPath = location.hash.split('?')[0]; route(true);

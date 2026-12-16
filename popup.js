/* SEO Meta One Click – popup logic. No dependencies, no tracking. */
'use strict';

const UTM = 'utm_source=chrome-extension&utm_medium=referral&utm_campaign=seo-meta-one-click';
const LIMITS = {
  title: { min: 30, max: 60, px: 580 },
  description: { min: 70, max: 160, px: 920 }
};

let report = null;   // data collected from the page
let pageUrl = '';
let psiData = null;

/* ---------- runs inside the inspected page ---------- */
function collectSeoData() {
  const q = (s) => document.querySelector(s);
  const qa = (s) => Array.from(document.querySelectorAll(s));
  const attr = (s, a) => { const n = q(s); return n ? (n.getAttribute(a) || '').trim() : null; };
  const clean = (t) => (t || '').replace(/\s+/g, ' ').trim();

  const metaByPrefix = (attrName, prefix) => qa(`meta[${attrName}^="${prefix}"]`)
    .map((m) => ({ key: m.getAttribute(attrName), value: (m.getAttribute('content') || '').trim() }));

  const schemas = qa('script[type="application/ld+json"]').map((s) => {
    const raw = s.textContent.trim();
    try {
      const json = JSON.parse(raw);
      const types = [];
      const walk = (node) => {
        if (Array.isArray(node)) return node.forEach(walk);
        if (node && typeof node === 'object') {
          if (node['@type']) types.push([].concat(node['@type']).join(', '));
          if (node['@graph']) walk(node['@graph']);
        }
      };
      walk(json);
      return { valid: true, types, raw: JSON.stringify(json, null, 2) };
    } catch (e) {
      return { valid: false, types: [], error: e.message, raw: raw.slice(0, 2000) };
    }
  });

  const host = location.hostname.replace(/^www\./, '');
  const links = { internal: 0, external: 0, nofollow: 0, total: 0 };
  qa('a[href]').forEach((a) => {
    let u;
    try { u = new URL(a.getAttribute('href'), location.href); } catch (e) { return; }
    if (!/^https?:$/.test(u.protocol)) return;
    links.total++;
    if (u.hostname.replace(/^www\./, '') === host) links.internal++; else links.external++;
    if (/\bnofollow\b/i.test(a.getAttribute('rel') || '')) links.nofollow++;
  });

  const imgs = qa('img');
  const missingAlt = imgs.filter((i) => !i.hasAttribute('alt'));
  const emptyAlt = imgs.filter((i) => i.hasAttribute('alt') && i.getAttribute('alt').trim() === '');

  return {
    url: location.href,
    lang: document.documentElement.getAttribute('lang') || null,
    title: clean(document.title),
    description: attr('meta[name="description" i]', 'content'),
    canonical: attr('link[rel="canonical" i]', 'href'),
    robots: attr('meta[name="robots" i]', 'content'),
    googlebot: attr('meta[name="googlebot" i]', 'content'),
    viewport: attr('meta[name="viewport" i]', 'content'),
    hreflang: qa('link[rel="alternate" i][hreflang]').map((l) => ({ lang: l.getAttribute('hreflang'), href: l.href })),
    headings: qa('h1, h2, h3').map((h) => ({ level: Number(h.tagName[1]), text: clean(h.textContent).slice(0, 200) })),
    og: metaByPrefix('property', 'og:'),
    twitter: metaByPrefix('name', 'twitter:'),
    schemas,
    images: {
      total: imgs.length,
      missingAlt: missingAlt.map((i) => i.currentSrc || i.src).slice(0, 100),
      missingAltCount: missingAlt.length,
      emptyAltCount: emptyAlt.length
    },
    links,
    words: clean(document.body ? document.body.innerText : '').split(' ').filter(Boolean).length
  };
}

/* ---------- small DOM helpers (textContent only, never innerHTML) ---------- */
function el(tag, props, ...children) {
  const n = document.createElement(tag);
  if (props) for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') n.className = v;
    else if (k === 'text') n.textContent = v;
    else n.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat(Infinity)) if (c != null) n.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return n;
}

const measureCanvas = document.createElement('canvas').getContext('2d');
function pixelWidth(text, font) { measureCanvas.font = font; return Math.round(measureCanvas.measureText(text || '').width); }

function lengthBadge(text, lim) {
  const len = (text || '').length;
  if (!len) return el('span', { class: 'badge bad', text: 'missing' });
  const cls = len < lim.min || len > lim.max ? 'warn' : 'ok';
  return el('span', { class: `badge ${cls}`, text: `${len} chars` });
}

function item(label, value, badge, hint) {
  const empty = value == null || value === '';
  return el('div', { class: 'item' },
    el('div', { class: 'label' }, el('span', { text: label }), badge || null),
    el('div', { class: `value${empty ? ' empty' : ''}`, text: empty ? 'Not set' : value }),
    hint ? el('div', { class: 'hint', text: hint }) : null);
}

function stat(n, label) { return el('div', { class: 'stat' }, el('b', { text: String(n) }), el('span', { text: label })); }

/* ---------- panels ---------- */
function renderOverview(d) {
  const titlePx = pixelWidth(d.title, '20px Arial');
  const descPx = pixelWidth(d.description || '', '14px Arial');
  const h1s = d.headings.filter((h) => h.level === 1);
  const canonicalNote = d.canonical
    ? (sameUrl(d.canonical, d.url) ? 'Self-referencing canonical.' : 'Canonical points to another URL.')
    : 'No canonical tag found.';
  const robotsVal = [d.robots, d.googlebot && `googlebot: ${d.googlebot}`].filter(Boolean).join(' · ');
  const noindex = /noindex/i.test(robotsVal);

  return [
    item('Title', d.title, lengthBadge(d.title, LIMITS.title),
      `≈ ${titlePx}px of ~${LIMITS.title.px}px shown on desktop. Aim for ${LIMITS.title.min}–${LIMITS.title.max} characters.`),
    item('Meta description', d.description, lengthBadge(d.description, LIMITS.description),
      d.description ? `≈ ${descPx}px of ~${LIMITS.description.px}px. Aim for ${LIMITS.description.min}–${LIMITS.description.max} characters.` : 'Google will write its own snippet.'),
    item('Canonical', d.canonical, null, canonicalNote),
    item('Robots', robotsVal || 'index, follow (default)',
      el('span', { class: `badge ${noindex ? 'bad' : 'ok'}`, text: noindex ? 'noindex' : 'indexable' }),
      'Meta tags only. X-Robots-Tag headers are not visible to the page.'),
    item('H1', h1s.map((h) => h.text).join(' | '),
      el('span', { class: `badge ${h1s.length === 1 ? 'ok' : h1s.length ? 'warn' : 'bad'}`, text: `${h1s.length} × H1` })),
    item('Language', d.lang),
    el('div', { class: 'item' },
      el('div', { class: 'label' }, el('span', { text: 'hreflang' }), el('span', { class: 'badge', text: String(d.hreflang.length) })),
      d.hreflang.length
        ? el('dl', { class: 'kv' }, d.hreflang.map((h) => [el('dt', { text: h.lang }), el('dd', { text: h.href })]))
        : el('div', { class: 'value empty', text: 'No hreflang alternates' })),
    item('Words on page', String(d.words))
  ];
}

function renderHeadings(d) {
  if (!d.headings.length) return [el('p', { class: 'muted', text: 'No H1–H3 headings found.' })];
  const counts = [1, 2, 3].map((l) => d.headings.filter((h) => h.level === l).length);
  return [
    el('div', { class: 'stats' }, stat(counts[0], 'H1'), stat(counts[1], 'H2'), stat(counts[2], 'H3')),
    el('ul', { class: 'list' }, d.headings.map((h) =>
      el('li', { class: `lvl-${h.level}` }, el('span', { class: 'h', text: `H${h.level}` }), h.text || '(empty)')))
  ];
}

function tagList(title, tags, required) {
  const keys = tags.map((t) => t.key);
  const missing = required.filter((r) => !keys.includes(r));
  return el('div', { class: 'item' },
    el('div', { class: 'label' }, el('span', { text: title }),
      el('span', { class: `badge ${missing.length ? 'warn' : 'ok'}`, text: missing.length ? `missing ${missing.join(', ')}` : `${tags.length} tags` })),
    tags.length
      ? el('dl', { class: 'kv' }, tags.map((t) => [el('dt', { text: t.key }), el('dd', { text: t.value })]))
      : el('div', { class: 'value empty', text: 'None found' }));
}

function renderSocial(d) {
  return [
    tagList('Open Graph', d.og, ['og:title', 'og:description', 'og:image', 'og:url']),
    tagList('Twitter / X', d.twitter, ['twitter:card'])
  ];
}

function renderSchema(d) {
  if (!d.schemas.length) return [el('p', { class: 'muted', text: 'No JSON-LD structured data found.' })];
  return d.schemas.map((s, i) => el('div', { class: 'item' },
    el('div', { class: 'label' },
      el('span', { text: s.valid ? (s.types.join(' · ') || 'JSON-LD without @type') : `Block ${i + 1}` }),
      el('span', { class: `badge ${s.valid ? 'ok' : 'bad'}`, text: s.valid ? 'valid JSON' : 'invalid JSON' })),
    s.error ? el('div', { class: 'hint', text: s.error }) : null,
    el('details', null, el('summary', { class: 'muted small', text: 'Show code' }), el('pre', { text: s.raw }))));
}

function renderImages(d) {
  const im = d.images;
  return [
    el('div', { class: 'stats' }, stat(im.total, 'images'), stat(im.missingAltCount, 'no alt attribute'), stat(im.emptyAltCount, 'empty alt (decorative)')),
    im.missingAlt.length
      ? el('ul', { class: 'list' }, im.missingAlt.map((src) => el('li', null, el('code', { text: src || '(inline image)' }))))
      : el('p', { class: 'muted', text: 'Every image has an alt attribute.' })
  ];
}

function renderLinks(d) {
  const l = d.links;
  return [
    el('div', { class: 'stats' }, stat(l.internal, 'internal'), stat(l.external, 'external'), stat(l.nofollow, 'nofollow')),
    el('p', { class: 'muted small', text: `${l.total} http(s) links in total. Subdomains count as external.` })
  ];
}

const RENDERERS = { overview: renderOverview, headings: renderHeadings, social: renderSocial, schema: renderSchema, images: renderImages, links: renderLinks };

function render(d) {
  const main = document.getElementById('panels');
  main.replaceChildren();
  const current = document.querySelector('.tabs [aria-selected="true"]').dataset.tab;
  for (const [name, fn] of Object.entries(RENDERERS)) {
    main.append(el('div', { class: 'panel', id: `panel-${name}`, role: 'tabpanel', hidden: name !== current }, fn(d)));
  }
}

/* ---------- copy as text ---------- */
function toText(d) {
  const lines = [];
  const add = (k, v) => lines.push(`${k}: ${v == null || v === '' ? '(not set)' : v}`);
  lines.push(`SEO Meta One Click report – ${d.url}`, '');
  add('Title', `${d.title} [${d.title.length} chars]`);
  add('Meta description', d.description ? `${d.description} [${d.description.length} chars]` : null);
  add('Canonical', d.canonical);
  add('Robots', [d.robots, d.googlebot && `googlebot: ${d.googlebot}`].filter(Boolean).join(' · ') || 'index, follow (default)');
  add('Language', d.lang);
  add('hreflang', d.hreflang.map((h) => `${h.lang} → ${h.href}`).join(' | ') || null);
  lines.push('', 'Headings:');
  d.headings.forEach((h) => lines.push(`${'  '.repeat(h.level - 1)}H${h.level} ${h.text}`));
  lines.push('', 'Open Graph:');
  d.og.forEach((t) => lines.push(`  ${t.key}: ${t.value}`));
  lines.push('Twitter:');
  d.twitter.forEach((t) => lines.push(`  ${t.key}: ${t.value}`));
  lines.push('', `JSON-LD: ${d.schemas.map((s) => (s.valid ? s.types.join(', ') || 'untyped' : 'INVALID')).join(' | ') || 'none'}`);
  lines.push(`Images: ${d.images.total} total, ${d.images.missingAltCount} without alt, ${d.images.emptyAltCount} with empty alt`);
  d.images.missingAlt.forEach((s) => lines.push(`  no alt: ${s}`));
  lines.push(`Links: ${d.links.internal} internal, ${d.links.external} external, ${d.links.nofollow} nofollow`);
  lines.push(`Words: ${d.words}`);
  if (psiData) lines.push('', `PageSpeed (mobile): performance ${psiData.score}, LCP ${psiData.lcp}, CLS ${psiData.cls}, TBT ${psiData.tbt}`);
  lines.push('', '—', 'Checked with SEO Meta One Click, a free Chrome extension by Furia: https://github.com/furia-fi/seo-meta-checker-chrome-extension');
  return lines.join('\n');
}

/* ---------- PageSpeed Insights ---------- */
function psiReportUrl(url) { return `https://pagespeed.web.dev/report?url=${encodeURIComponent(url)}`; }

async function runPsi() {
  const btn = document.getElementById('psiRun');
  const box = document.getElementById('psiResult');
  btn.disabled = true; btn.textContent = 'Running… (~20 s)';
  box.hidden = false; box.replaceChildren(el('span', { class: 'muted', text: 'Waiting for PageSpeed Insights (mobile)…' }));
  try {
    const { psiKey } = await chrome.storage.local.get('psiKey');
    const api = new URL('https://www.googleapis.com/pagespeedonline/v5/runPagespeed');
    api.searchParams.set('url', pageUrl);
    api.searchParams.set('strategy', 'mobile');
    api.searchParams.set('category', 'performance');
    if (psiKey) api.searchParams.set('key', psiKey);
    const res = await fetch(api);
    const json = await res.json();
    if (!res.ok) throw new Error(json.error ? json.error.message : `HTTP ${res.status}`);
    const a = json.lighthouseResult.audits;
    psiData = {
      score: Math.round(json.lighthouseResult.categories.performance.score * 100),
      lcp: a['largest-contentful-paint'].displayValue,
      cls: a['cumulative-layout-shift'].displayValue,
      tbt: a['total-blocking-time'].displayValue
    };
    box.replaceChildren(
      el('div', { class: 'label' }, el('span', { text: 'PageSpeed Insights · mobile' })),
      el('div', { class: 'stats' }, stat(psiData.score, 'performance'), stat(psiData.lcp, 'LCP'), stat(psiData.cls, 'CLS')));
  } catch (e) {
    box.replaceChildren(el('span', { class: 'muted', text: `PSI failed: ${e.message}. Try "Open in PageSpeed Insights" or add an API key in settings.` }));
  } finally {
    btn.disabled = false; btn.textContent = 'Run PSI here';
  }
}

/* ---------- utils ---------- */
function sameUrl(a, b) {
  try { const x = new URL(a), y = new URL(b); x.hash = ''; y.hash = ''; return x.href.replace(/\/$/, '') === y.href.replace(/\/$/, ''); }
  catch (e) { return false; }
}

async function getTargetTab() {
  // ?tab=<id> lets the popup be opened as a normal page for testing and screenshots.
  const fromQuery = new URLSearchParams(location.search).get('tab');
  if (fromQuery) return chrome.tabs.get(Number(fromQuery));
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

function showMessage(text) {
  document.getElementById('panels').replaceChildren(el('p', { class: 'muted pad', text }));
  ['psiRun', 'copy'].forEach((id) => { document.getElementById(id).disabled = true; });
}

/* ---------- init ---------- */
async function init() {
  document.querySelectorAll('.tabs button').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('.tabs button').forEach((x) => x.setAttribute('aria-selected', String(x === b)));
    document.querySelectorAll('.panel').forEach((p) => { p.hidden = p.id !== `panel-${b.dataset.tab}`; });
  }));

  const settingsBtn = document.getElementById('settingsBtn');
  settingsBtn.addEventListener('click', () => {
    const s = document.getElementById('settings');
    s.hidden = !s.hidden;
    settingsBtn.setAttribute('aria-expanded', String(!s.hidden));
  });
  const keyInput = document.getElementById('psiKey');
  const { psiKey } = await chrome.storage.local.get('psiKey');
  if (psiKey) keyInput.value = psiKey;
  document.getElementById('saveKey').addEventListener('click', async (ev) => {
    const v = keyInput.value.trim();
    if (v) await chrome.storage.local.set({ psiKey: v }); else await chrome.storage.local.remove('psiKey');
    ev.target.textContent = 'Saved';
    setTimeout(() => { ev.target.textContent = 'Save'; }, 1200);
  });

  const tab = await getTargetTab();
  pageUrl = tab && tab.url ? tab.url : '';
  const urlEl = document.getElementById('url');
  urlEl.textContent = pageUrl; urlEl.title = pageUrl;

  document.getElementById('psiOpen').addEventListener('click', () => {
    if (/^https?:/.test(pageUrl)) chrome.tabs.create({ url: psiReportUrl(pageUrl) });
  });
  document.getElementById('psiRun').addEventListener('click', runPsi);
  document.getElementById('copy').addEventListener('click', async (ev) => {
    if (!report) return;
    await navigator.clipboard.writeText(toText(report));
    ev.target.textContent = 'Copied';
    setTimeout(() => { ev.target.textContent = 'Copy results'; }, 1200);
  });

  if (!/^https?:/.test(pageUrl)) {
    document.getElementById('psiOpen').disabled = true;
    return showMessage('Open a regular web page (http or https) to check it. Browser pages and the Chrome Web Store cannot be read.');
  }
  try {
    const [res] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: collectSeoData });
    report = res.result;
    render(report);
  } catch (e) {
    showMessage(`This page could not be read: ${e.message}`);
  }
}

document.getElementById('madeBy').href = `https://www.furia.fi/en/?${UTM}`;
init();

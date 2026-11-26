// Test Playwright 412x915. Usage : node tests/e2e.mjs [URL de base] [--shots]   (défaut : serveur local à lancer soi-même)
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
const BASE = (process.argv.find((a) => /^https?:/.test(a)) || 'http://localhost:38417/').replace(/\/?$/, '/');
const SHOTS = '/workspace/qa/analgesie-congenitale';
const live = !/localhost|127\.0\.0\.1/.test(BASE);
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'fr-CA' });
const page = await ctx.newPage();
const errs = []; let pass = 0, fail = 0;
page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errs.push(m.text()); });
page.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message));
page.on('response', (r) => { if (r.status() >= 400 && r.url().startsWith(BASE)) errs.push(`HTTP ${r.status()} ${r.url()}`); });
const ok = (c, msg) => { if (c) { pass++; } else { fail++; console.log('  ✗ ' + msg); } };
const go = async (h = '') => { await page.goto('about:blank'); await page.goto(BASE + h); await page.waitForSelector('#h1'); };

// 1. accueil
await go();
ok(await page.locator('html').getAttribute('lang') === 'fr', 'lang=fr');
ok(await page.locator('h1').count() === 1, 'un seul h1 (accueil)');
ok(await page.locator('.cards .card').count() === 9, '9 cartes de fiches');
ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'pas de défilement horizontal');
ok((await page.locator('.rappel').innerText()).includes('ne remplace pas'), 'rappel spécialiste sur l’accueil');

// 2. chaque fiche
const ids = await page.$$eval('.cards .card', (a) => a.map((x) => x.getAttribute('href').split('/').pop()));
const srcIds = await page.evaluate(async () => (await import('./js/sources.js')).SOURCES.map((s) => s.id));
for (const id of ids) {
  await go('#/fiche/' + id);
  ok(await page.locator('h1').count() === 1, `${id}: un h1`);
  ok(await page.locator('.rappel').count() >= 1, `${id}: rappel`);
  ok(await page.locator('.fiche-src .src-chips li').count() >= 1, `${id}: sources de la fiche`);
  const levels = await page.$$eval('main h1,main h2,main h3', (a) => a.map((x) => +x.tagName[1]));
  ok(levels.every((l, i) => i === 0 || l <= levels[i - 1] + 1), `${id}: niveaux de titres sans saut`);
  const hrefs = await page.$$eval('a.cite', (a) => a.map((x) => x.getAttribute('href').split('/').pop()));
  ok(hrefs.every((h) => srcIds.includes(h)), `${id}: toutes les citations pointent vers une source`);
  if (id !== 'faq' && id !== 'ressources') ok(hrefs.length > 0, `${id}: citations dans le texte`);
}
// FAQ ouvrable
await go('#/fiche/faq');
ok(await page.locator('details').count() >= 10, 'FAQ : 10+ questions');
await page.locator('details summary').first().click();
ok(await page.locator('details[open]').count() === 1, 'FAQ : une question s’ouvre');

// 3. lexique lié depuis le texte
await go('#/fiche/causes');
const gl = page.locator('button.gloss').first();
ok(await gl.count() === 1, 'termes du lexique liés dans le texte');
await gl.click();
ok(await page.locator('dialog#gloss[open]').count() === 1, 'définition ouverte');
ok((await page.locator('#gloss-d').innerText()).length > 20, 'définition non vide');
await page.keyboard.press('Escape');
ok(await page.locator('dialog#gloss[open]').count() === 0, 'définition fermée (Échap)');
await go('#/lexique');
const nLex = await page.locator('.lex-item').count();
ok(nLex >= 25, `lexique : ${nLex} termes`);
await page.fill('#lq', 'anosmie');
ok(await page.locator('.lex-item:not([hidden])').count() === 1, 'filtre du lexique');
await go('#/lexique/charcot');
ok(await page.locator('#lex-charcot.hl').count() === 1, 'lien direct vers un terme');

// 4. recherche
await go('#/recherche?q=anhidrose');
ok(await page.locator('.hit').count() >= 4, 'recherche : résultats pour « anhidrose »');
await page.fill('#sq', 'Ecole');
await page.waitForTimeout(300);
ok(await page.locator('.hit').count() >= 1, 'recherche sans accent : « Ecole »');
await page.fill('#sq', 'zzzzqq');
await page.waitForTimeout(300);
ok(await page.locator('.empty').count() === 1, 'recherche : état vide');
await go('#/');
await page.fill('#hq', 'SCN9A'); await page.keyboard.press('Enter');
await page.waitForSelector('.hit');
ok(page.url().includes('recherche?q=SCN9A'), 'recherche depuis l’accueil');

// 5. quiz
const quiz = await page.evaluate(async () => (await import('./js/quiz.js')).QUIZ);
ok(quiz.length === 10, 'quiz : 10 questions');
await go('#/quiz');
await page.evaluate(() => localStorage.removeItem('icd.quizBest'));
await page.click('text=Commencer le quiz');
for (let i = 0; i < quiz.length; i++) {
  await page.locator('.opt input').nth(quiz[i].a).check();
  await page.click('button[type=submit]');
  ok(await page.locator('.feedback .ok').count() === 1, `quiz Q${i + 1} : bonne réponse reconnue`);
  ok((await page.locator('.feedback').innerText()).length > 40, `quiz Q${i + 1} : explication`);
  await page.click('button[type=submit]');
}
ok((await page.locator('.score').innerText()).startsWith('10 sur 10'), 'quiz : score 10/10');
await go('#/quiz');
ok((await page.locator('.best').innerText()).includes('10 sur 10'), 'quiz : meilleur score gardé après rechargement');
await page.click('text=Commencer le quiz');
await page.locator('.opt input').nth((quiz[0].a + 1) % 4).check(); await page.click('button[type=submit]');
ok(await page.locator('.feedback .ko').count() === 1 && await page.locator('.opt.good').count() === 1, 'quiz : mauvaise réponse corrigée');

// 6. listes à cocher
await go('#/fiche/vivre-avec');
const first = page.locator('.check-list input').first();
await first.check();
await page.reload(); await page.waitForSelector('#h1');
ok(await page.locator('.check-list input').first().isChecked(), 'liste à cocher gardée après rechargement');
ok((await page.locator('.check-count').first().innerText()).startsWith('1 sur'), 'compteur de la liste');

// 7. sources : tableau
await go('#/sources');
const nRows = await page.locator('.src-table tbody tr').count();
ok(nRows === srcIds.length, `sources : ${nRows} lignes`);
ok(await page.locator('.src-table tbody tr:not(:has(.sec-chips li))').count() === 0, 'chaque source liée à une section');
ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'sources : lisible à 412 px sans défilement horizontal');
await go('#/sources/gr');
ok(await page.locator('#src-gr.hl').count() === 1, 'lien direct vers une source');
const ext = await page.$$eval('.src-table td.c-l a', (a) => a.map((x) => x.href));
ok(ext.length === srcIds.length, 'sources : un lien cliquable par ligne');
const secLinks = await page.$$eval('.src-table .sec-chips a', (a) => a.length);
ok(secLinks >= 30, `sources : ${secLinks} liens vers des sections`);

// 8. cibles tactiles >= 44 px
const small = [];
for (const [route, sel] of [['', '.btn,.card,.tile,.tabs a,.brand,input[type=search]'], ['#/fiche/causes', '.btn,.src-chips a,.crumb a,.tabs a,button.gloss,a.cite'], ['#/fiche/vivre-avec', '.check-list li,.btn'], ['#/fiche/faq', 'summary'], ['#/fiche/ressources', '.res-link'], ['#/sources', '.sec-chips a,.src-table a.url,.c-t a'], ['#/recherche?q=douleur', '.hit']]) {
  await go(route);
  const r = await page.$$eval(sel, (els) => els.filter((e) => e.offsetParent).map((e) => { const b = e.getBoundingClientRect(); return { s: e.className || e.tagName, w: Math.round(b.width), h: Math.round(b.height) }; }).filter((x) => x.h < 44 || x.w < 44));
  r.forEach((x) => small.push(`${route} ${x.s} ${x.w}x${x.h}`));
}
ok(small.length === 0, 'cibles tactiles >= 44 px : ' + small.slice(0, 5).join(' | '));

// 8b. le centre de chaque gloss / citation appartient à l’élément (toutes les fiches)
const miss = [];
for (const id of ids) {
  await go('#/fiche/' + id);
  await page.$$eval('details', (ds) => ds.forEach((d) => { d.open = true; }));
  const n = await page.locator('button.gloss, a.cite').count();
  for (let i = 0; i < n; i++) {
    const loc = page.locator('button.gloss, a.cite').nth(i);
    await loc.evaluate((e) => {
      const header = 64, footer = 88;
      const b0 = e.getBoundingClientRect();
      const cy = b0.top + b0.height / 2;
      const mid = header + (innerHeight - footer - header) / 2;
      if (cy < header || cy > innerHeight - footer) window.scrollBy(0, cy - mid);
    });
    const r = await loc.evaluate((e) => {
      const b = e.getBoundingClientRect();
      const x = b.left + b.width / 2, y = b.top + b.height / 2;
      const top = document.elementFromPoint(x, y);
      return { ok: !!(top && (top === e || e.contains(top))), t: (e.textContent || '').trim().slice(0, 40), w: +b.width.toFixed(2), h: +b.height.toFixed(2), cls: e.className, hit: top ? ((top.className || '') + ' ' + top.tagName).trim() : 'null' };
    });
    if (!r.ok) miss.push(`${id} «${r.t}» ${r.w}x${r.h} -> ${r.hit}`);
    if (r.w < 44 || r.h < 44) miss.push(`${id} «${r.t}» ${r.cls} ${r.w}x${r.h} < 44`);
  }
}
ok(miss.length === 0, 'elementFromPoint au centre = l’élément : ' + miss.slice(0, 6).join(' | '));

// 9. manifeste + installabilité
const mres = await page.request.get(BASE + 'manifest.webmanifest'); const man = await mres.json();
ok(mres.status() === 200 && man.display === 'standalone' && man.lang === 'fr' && man.name && man.short_name, 'manifeste : champs de base');
ok(man.icons.some((i) => i.sizes === '192x192') && man.icons.some((i) => i.sizes === '512x512') && man.icons.some((i) => i.purpose === 'maskable'), 'manifeste : icônes 192, 512, maskable');
for (const i of man.icons) { const r = await page.request.get(new URL(i.src, BASE + 'manifest.webmanifest').href); ok(r.status() === 200, 'icône ' + i.src); }
ok(new URL(man.start_url, BASE).href.startsWith(new URL(man.scope, BASE).href), 'start_url dans le scope');
{
  const tmp = fs.mkdtempSync('/tmp/icd-pw-');
  const pc = await chromium.launchPersistentContext(tmp, { executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'], viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true });
  const pp = pc.pages()[0] || await pc.newPage();
  await pp.goto(BASE); await pp.waitForSelector('#h1'); await pp.evaluate(() => navigator.serviceWorker.ready);
  const cdp = await pc.newCDPSession(pp);
  const inst = await cdp.send('Page.getInstallabilityErrors');
  ok(inst.installabilityErrors.length === 0, 'installable (aucune erreur Chrome) : ' + JSON.stringify(inst.installabilityErrors));
  const pm = await cdp.send('Page.getAppManifest');
  ok(!pm.errors?.length, 'manifeste sans erreur : ' + JSON.stringify(pm.errors));
  await pc.close(); fs.rmSync(tmp, { recursive: true, force: true });
}

// 10. service worker + hors ligne
await go();
await page.evaluate(() => navigator.serviceWorker.ready);
await page.reload(); await page.waitForSelector('#h1');
const sw = await page.evaluate(async () => ({ ctrl: !!navigator.serviceWorker.controller, keys: await caches.keys() }));
ok(sw.ctrl, 'service worker actif et contrôle la page');
ok(sw.keys.length === 1 && /^icd-\d+\.\d+\.\d+/.test(sw.keys[0]), 'cache versionné : ' + sw.keys);
await ctx.setOffline(true);
await page.reload(); await page.waitForSelector('#h1');
ok(await page.locator('.cards .card').count() === 9, 'hors ligne : l’accueil se charge');
await page.goto(BASE + '#/fiche/diagnostic'); await page.waitForSelector('#h1');
ok((await page.locator('h1').innerText()) === 'Diagnostic', 'hors ligne : une fiche s’ouvre');
await page.goto(BASE + '#/sources'); await page.waitForSelector('.src-table');
ok(await page.locator('.src-table tbody tr').count() === srcIds.length, 'hors ligne : tableau des sources');
await page.goto(BASE + '#/quiz'); await page.waitForSelector('text=Commencer le quiz');
ok(true, 'hors ligne : quiz');
await ctx.setOffline(false);

// 11. captures
if (process.argv.includes('--shots')) {
  fs.mkdirSync(SHOTS, { recursive: true });
  const tag = live ? 'live' : 'local';
  await go(); await page.screenshot({ path: path.join(SHOTS, `01-accueil-${tag}.png`) });
  await go('#/fiche/causes'); await page.locator('.genes').scrollIntoViewIfNeeded(); await page.evaluate(() => window.scrollBy(0, -80)); await page.screenshot({ path: path.join(SHOTS, `02-causes-${tag}.png`) });
  await go('#/sources'); await page.locator('.src-table tbody tr').nth(1).scrollIntoViewIfNeeded(); await page.evaluate(() => window.scrollBy(0, -60)); await page.screenshot({ path: path.join(SHOTS, `03-sources-${tag}.png`) });
}

// 12. console
const real = errs.filter((e) => !/Failed to load resource: net::ERR_INTERNET_DISCONNECTED/.test(e) && !/ERR_INTERNET_DISCONNECTED/.test(e));
ok(real.length === 0, 'console propre : ' + real.slice(0, 3).join(' | '));
await browser.close();
console.log(`${fail ? 'ÉCHEC' : 'TOUT EST OK'} : ${pass} contrôles réussis, ${fail} échecs (${BASE})`);
process.exit(fail ? 1 : 0);

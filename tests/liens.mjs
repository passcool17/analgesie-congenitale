// Vérifie que chaque lien externe de js/sources.js répond 200 (page réelle, ouverte dans Chrome) et n'est pas une page « introuvable ».
import { chromium } from 'playwright-core';
import { SOURCES } from '../js/sources.js';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const ctx = await b.newContext({ locale: 'fr-CA', userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36' });
let bad = 0;
for (const s of SOURCES) {
  const p = await ctx.newPage(); let st = 0, title = '', err = '';
  try { const r = await p.goto(s.url, { waitUntil: 'domcontentloaded', timeout: 45000 }); st = r.status(); await p.waitForTimeout(1500); title = (await p.title()).slice(0, 70); } catch (e) { err = e.message.split('\n')[0].slice(0, 80); }
  const notFound = /not found|introuvable|404/i.test(title);
  const challenge = /recaptcha|v[ée]rification de votre navigateur|just a moment/i.test(title); // NCBI protège ses pages contre les robots : la page existe (vérifiée aussi via NCBI Bookshelf)
  const good = st === 200 && !notFound && !err; if (!good) bad++;
  console.log(`${good ? 'OK ' : 'KO '} ${st} ${s.id.padEnd(11)} ${challenge ? '(page de contrôle anti-robot : ouvrir à la main pour voir le titre) ' : ''}${title || err}`);
  await p.close();
}
await b.close();
console.log(bad ? `${bad} lien(s) à revoir` : `Tous les ${SOURCES.length} liens répondent 200`);
process.exit(bad ? 1 : 0);

// Percorre o app real (conta demonstrativa) e salva cada tela + a posição de cada toque.
// Uso: servidor estático na raiz do app (python3 -m http.server 8765) e depois
//   node tutorial-video/capture/capture.js
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '..', 'public', 'shots');
fs.mkdirSync(OUT, { recursive: true });
const W = 390, H = 844, DSF = 3;
const shots = [];

(async () => {
  const b = await chromium.launch({ args: ['--lang=pt-BR'], env: { ...process.env, LANG: 'pt_BR.UTF-8', LANGUAGE: 'pt_BR:pt', LC_ALL: 'pt_BR.UTF-8' } });
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DSF, hasTouch: true, isMobile: true, permissions: ['notifications'], locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' });
  await ctx.addInitScript(() => { window.SUPA_LIB = '/tutorial-video/capture/mock-supabase.js'; window.__FIRST = true; try { Object.defineProperty(Notification, 'permission', { get: () => 'default' }); } catch (e) { } });
  const p = await ctx.newPage();
  await p.clock.install({ time: new Date('2026-12-16T09:12:00-03:00') });
  p.on('pageerror', e => console.log('ERR', e.message));
  const wait = async ms => { await p.clock.runFor(ms); await p.waitForTimeout(120); };
  const rect = async sel => { const r = await p.locator(sel).first().boundingBox(); if (!r) throw new Error('sem caixa: ' + sel); return { x: r.x, y: r.y, w: r.width, h: r.height }; };
  // fixos: barra de abas embaixo e cabeçalho mini do treino em cima
  const fixed = () => p.evaluate(() => {
    const vis = el => el && !el.hidden && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden' && el.getBoundingClientRect().height > 0;
    const t = document.querySelector('#tabs'), m = document.querySelector('.wk-mini'), sh = document.querySelector('#sheet');
    return { bottom: vis(t) ? Math.round(innerHeight - t.getBoundingClientRect().top) : 0, top: vis(m) && getComputedStyle(m).opacity !== '0' && m.getBoundingClientRect().top >= 0 ? Math.round(m.getBoundingClientRect().bottom) : 0, sheet: vis(sh), scrollY: Math.round(scrollY) };
  });
  const MARKS = require('./marks.js');
  async function shot(id, extra = {}) {
    await p.waitForTimeout(150);
    const file = id + '.jpg'; await p.screenshot({ path: path.join(OUT, file), type: 'jpeg', quality: 90 });
    const marks = {};
    for (const [k, [sel, txt]] of Object.entries(MARKS[id] || {})) {
      try { let l = p.locator(sel); if (txt) l = l.filter({ hasText: txt }); const r = await l.first().boundingBox({ timeout: 300 }); if (r) marks[k] = { x: r.x, y: r.y, w: r.width, h: r.height }; else console.log('  sem marca', id, k); } catch (e) { console.log('  sem marca', id, k); }
    }
    const f = await fixed(); shots.push({ id, file, ...f, marks, ...extra }); console.log('shot', id, JSON.stringify(f));
  }
  // toca no elemento: guarda a posição na tela anterior (para o cursor do vídeo) e clica
  async function tap(sel, opts = {}) {
    const loc = p.locator(sel).first(); await loc.scrollIntoViewIfNeeded().catch(() => { });
    const r = await rect(sel); const last = shots[shots.length - 1];
    if (opts.record !== false && last) (last.taps = last.taps || []).push({ ...r, sel });
    await loc.click(); await wait(opts.wait ?? 700);
  }
  async function scrollTo(sel, offset = 90) { await p.locator(sel).first().evaluate((el, o) => scrollTo(0, el.getBoundingClientRect().top + scrollY - o), offset); await wait(400); }
  async function scrollY(y) { await p.evaluate(y => scrollTo(0, y), y); await wait(400); }
  async function type(sel, text) { await p.locator(sel).first().fill(text); await wait(200); }

  await p.goto('http://localhost:8765/', { waitUntil: 'domcontentloaded' });
  await wait(1500); await p.waitForLoadState('networkidle'); await wait(500);

  // 1. login
  await shot('login');
  await tap('#lEmail', { wait: 200 }); await type('#lEmail', 'ana.demo@exemplo.com'); await shot('login-email');
  await tap('#lPass', { wait: 200 }); await type('#lPass', 'senha-provisoria'); await shot('login-pass');
  await tap('#fLogin button[type=submit]', { wait: 1500 });
  // 2. primeiro acesso: cria a senha
  await shot('senha');
  await tap('#nPass', { wait: 200 }); await type('#nPass', 'minhasenha'); await type('#nPass2', 'minhasenha'); await shot('senha-ok');
  await tap('#fSenha button[type=submit]', { wait: 600 });
  await shot('senha-salva'); await wait(3500);
  // 3. início
  await scrollY(0); await shot('home');
  await scrollTo('.cst', 80); await shot('home-meta');
  await scrollTo('h2:text-matches("Cardio","i")', 70).catch(() => { }); await shot('home-cardio');
  await scrollTo('h2:text-matches("Seus treinos","i")', 70).catch(() => { }); await shot('home-treinos');
  await scrollY(0); await shot('home-top2');
  await tap('[data-act=tab][data-v=perfil]', { wait: 600 }); await shot('perfil');
  await tap('.voltar', { wait: 600 });
  // 4. ficha
  await shot('home-back');
  await tap('#tabs [data-v=workout]', { wait: 600 }); await shot('treinar');
  await tap('[data-act=start]', { wait: 900 }); await shot('treino');
  await scrollTo('.card.ex', 70); await shot('ex1');
  // método da série (aquecimento)
  await tap('.card.ex [data-act=mInfo]', { wait: 600 }); await shot('metodo');
  await tap('#sheet .btn', { wait: 600 });
  // notas e orientações
  await tap('.card.ex .notes summary', { wait: 500 }); await shot('notas');
  await tap('.card.ex .notes summary', { wait: 400, record: false });
  await scrollTo('.card.ex', 70); await shot('ex1b');
  // 5. registro da série
  await tap('.card.ex [data-f=kg][data-si="1"]', { wait: 200 }); await p.locator('.card.ex [data-f=kg][data-si="1"]').first().fill('35'); await wait(200);
  await shot('kg');
  await tap('.card.ex [data-act=chk][data-si="0"]', { wait: 400 }); await shot('chk1');
  await wait(4000);
  await tap('.card.ex [data-act=chk][data-si="1"]', { wait: 600 }); await shot('descanso');
  await wait(20000); await shot('descanso2');
  await tap('#rest [data-act=restSkip]', { wait: 500 });
  for (const si of [2, 3]) { await wait(60000); await p.locator(`.card.ex [data-act=chk][data-si="${si}"]`).first().click(); await wait(300); }
  await p.locator('#rest [data-act=restSkip]').click().catch(() => { }); await wait(300);
  await scrollTo('.card.ex', 70); await shot('ex1-feito');
  // completa o restante (sem gravar cada toque)
  const n = await p.locator('[data-act=chk]').count();
  for (let i = 0; i < n; i++) { const c = p.locator('[data-act=chk]').nth(i); const done = await c.evaluate(el => el.closest('.sr').classList.contains('done')); if (!done) { const r = c.locator('xpath=..').locator('[data-f=reps]'); if ((await r.inputValue()) === '0') { await r.fill('15'); await wait(100); } await c.scrollIntoViewIfNeeded(); await c.click(); await wait(90000); } }
  await p.locator('#rest [data-act=restSkip]').click().catch(() => { }); await wait(300);
  await scrollTo('[data-act=finish]', 500); await shot('finalizar');
  await tap('[data-act=finish]', { wait: 1500 }); await shot('concluido');
  fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify({ W, H, DSF, shots }, null, 1));
  console.log('ok parte 1'); await p.pause?.call;
  // segue na parte 2 (mesma página)
  await require('./capture2.js')({ p, shot, tap, wait, scrollTo, scrollY, type, shots, OUT });
  fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify({ W, H, DSF, shots }, null, 1));
  await b.close();
})().catch(async e => { console.error(e); fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify({ W, H, DSF, shots }, null, 1)); process.exit(1); });

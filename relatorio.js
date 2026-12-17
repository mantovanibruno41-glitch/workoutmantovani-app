// Relatório do aluno em PDF (semanal ou mensal), gerado pelo treinador quando precisar.
// Desenha as páginas A4 em canvas e monta o PDF no próprio aparelho: não depende de biblioteca nem de servidor.
const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const MESL = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const DSEM = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const p2 = n => String(n).padStart(2, '0');
const inicioSemana = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };
const maisDias = (t, n) => { const d = new Date(t); d.setDate(d.getDate() + n); return d.getTime(); };
const dm = t => { const d = new Date(t); return `${p2(d.getDate())} ${MES[d.getMonth()]}`; };
const dmy = t => { const d = new Date(t); return `${p2(d.getDate())}/${p2(d.getMonth() + 1)}/${d.getFullYear()}`; };
function faixa(a, b) {
  const x = new Date(a), y = new Date(b);
  if (x.getFullYear() !== y.getFullYear()) return `${dm(a)} ${x.getFullYear()} a ${dm(b)} ${y.getFullYear()}`;
  if (x.getMonth() === y.getMonth()) return `${p2(x.getDate())} a ${p2(y.getDate())} ${MES[y.getMonth()]} ${y.getFullYear()}`;
  return `${dm(a)} a ${dm(b)} ${y.getFullYear()}`;
}

export function periodos(tipo, agora = Date.now()) {
  const out = [];
  if (tipo === 'semana') {
    let s = inicioSemana(agora);
    for (let i = 0; i < 8; i++) {
      const f = maisDias(s, 7);
      out.push({ tipo, ini: s, fim: f, rot: i === 0 ? 'Esta semana' : i === 1 ? 'Semana passada' : '', txt: faixa(s, f - 1) });
      s = maisDias(s, -7);
    }
  } else {
    const n = new Date(agora);
    for (let i = 0; i < 6; i++) {
      const a = new Date(n.getFullYear(), n.getMonth() - i, 1), b = new Date(n.getFullYear(), n.getMonth() - i + 1, 1);
      out.push({ tipo, ini: a.getTime(), fim: b.getTime(), rot: i === 0 ? 'Este mês' : i === 1 ? 'Mês passado' : '', txt: `${MESL[a.getMonth()]} ${a.getFullYear()}` });
    }
  }
  return out;
}
/* período escolhido pelo treinador: datas no formato AAAA-MM-DD, a data final entra inteira */
export function periodoLivre(de, ate) {
  const d = s => { const [y, m, dd] = String(s).split('-').map(Number); return new Date(y, m - 1, dd).getTime(); };
  let a = d(de), b = d(ate); if (isNaN(a) || isNaN(b)) return null; if (b < a) [a, b] = [b, a];
  const fim = maisDias(b, 1);
  return { tipo: 'livre', ini: a, fim, rot: '', txt: a === b ? dmy(a) : faixa(a, b) };
}
const anterior = P => P.tipo === 'livre' ? { ini: P.ini - (P.fim - P.ini), fim: P.ini } : P.tipo === 'semana'
  ? { ini: maisDias(P.ini, -7), fim: P.ini }
  : (() => { const a = new Date(P.ini); return { ini: new Date(a.getFullYear(), a.getMonth() - 1, 1).getTime(), fim: P.ini }; })();

/* ---------- números do período ---------- */
export function calcular({ hist, planos, meta, alvoSemana, cardio, P, num, gk, grupos, AQUEC, filtro = null, agora = Date.now() }) {
  /* período em andamento: conta até agora e compara com o mesmo ponto do período anterior */
  const parcial = agora < P.fim, ate = parcial ? agora : P.fim, Pa = anterior(P);
  if (parcial) Pa.fim = Math.min(Pa.fim, Pa.ini + (ate - P.ini));
  const dentro = (t, Q) => t >= Q.ini && t < Q.fim;
  const ok = h => !filtro || filtro(h);
  const S = hist.filter(h => dentro(h.start, P) && ok(h)).sort((a, b) => a.start - b.start), Ant = hist.filter(h => dentro(h.start, Pa) && ok(h));
  /* aquecimento e reconhecimento não contam como volume nem como série */
  const val = s => !AQUEC.includes(s.m);
  const vol = h => Math.round(h.ex.reduce((a, e) => a + e.sets.reduce((b, s) => b + (val(s) ? num(s.kg) * num(s.reps) : 0), 0), 0));
  const series = h => h.ex.reduce((a, e) => a + e.sets.filter(val).length, 0);
  const tempo = h => { const d = h.end - h.start; return d > 0 && d < 6 * 36e5 ? d : 0; };
  const soma = (L, f) => L.reduce((a, h) => a + f(h), 0);
  const dias = Math.max(1, Math.ceil((ate - P.ini) / 864e5)), alvo = Math.max(1, Math.round((meta || 4) * dias / 7));
  const r = {
    parcial, ate, n: S.length, nAnt: Ant.length, alvo, vol: soma(S, vol), volAnt: soma(Ant, vol), ser: soma(S, series), serAnt: soma(Ant, series),
    tempo: soma(S, tempo), sess: S.map(h => ({ start: h.start, nome: h.name, planId: h.planId, dur: tempo(h), ser: series(h), vol: vol(h) }))
  };
  /* treinos realizados agrupados pela ficha, na ordem A, B, C… */
  const ordem = new Map((planos || []).map((p, i) => [p.id, i])), GS = new Map();
  r.sess.forEach(s => { const k = s.planId && ordem.has(s.planId) ? 'p' + s.planId : 'n' + (s.nome || 'Treino'); if (!GS.has(k)) GS.set(k, { nome: s.nome || 'Treino', ord: ordem.has(s.planId) ? ordem.get(s.planId) : 999, itens: [] }); GS.get(k).itens.push(s); });
  r.porFicha = [...GS.values()].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR', { numeric: true, sensitivity: 'base' }) || a.ord - b.ord);
  const nDias = Math.round((P.fim - P.ini) / 864e5); r.diario = P.tipo === 'semana' || (P.tipo === 'livre' && nDias <= 7);
  r.media = r.n ? r.tempo / Math.max(1, S.filter(h => tempo(h)).length) : 0;
  /* barras: dia a dia na semana, semana a semana no mês */
  r.barras = [];
  if (r.diario) for (let i = 0; i < nDias; i++) { const a = maisDias(P.ini, i), b = maisDias(P.ini, i + 1), L = S.filter(h => h.start >= a && h.start < b), d = new Date(a); r.barras.push({ rot: DSEM[d.getDay()], sub: p2(d.getDate()), v: soma(L, vol), n: L.length, treinos: L.map(h => h.name || 'Treino'), futuro: a > agora }); }
  else for (let a = inicioSemana(P.ini); a < P.fim; a = maisDias(a, 7)) { const i0 = Math.max(a, P.ini), i1 = Math.min(maisDias(a, 7), P.fim), L = S.filter(h => h.start >= i0 && h.start < i1); r.barras.push({ rot: `${p2(new Date(i0).getDate())}–${p2(new Date(i1 - 1).getDate())}`, sub: MES[new Date(i0).getMonth()], v: soma(L, vol), n: L.length, futuro: i0 > agora }); }
  r.sessH = S;
  r.porTreino = S.map(h => ({ t: h.start, nome: h.name || 'Treino', v: vol(h) }));
  /* séries por grupo muscular (sem aquecimento e reconhecimento, como na meta da semana) */
  const pm = new Map(); (planos || []).forEach(p => (p.ex || []).forEach(x => { if (x.name) pm.set(gk(x.name), x); }));
  const G = {};
  S.forEach(h => h.ex.forEach(e => { const ss = e.sets.filter(s => !AQUEC.includes(s.m)); if (!ss.length) return; grupos(e, pm).forEach(g => { const o = G[g] = G[g] || { s: 0, v: 0 }; o.s += ss.length; o.v += ss.reduce((a, s) => a + num(s.kg) * num(s.reps), 0); }); }));
  /* séries previstas no período inteiro: meta semanal de cada grupo × número de semanas do período */
  const diasP = Math.max(1, Math.round((P.fim - P.ini) / 864e5));
  Object.entries(alvoSemana || {}).forEach(([g, n]) => { const o = G[g] = G[g] || { s: 0, v: 0 }; o.a = Math.round(n * diasP / 7); });
  r.grupos = Object.entries(G).sort((a, b) => b[1].s - a[1].s || (b[1].a || 0) - (a[1].a || 0) || b[1].v - a[1].v);
  r.serA = r.grupos.reduce((t, [, o]) => t + (o.a || 0), 0); r.serG = r.grupos.reduce((t, [, o]) => t + o.s, 0); r.volG = r.grupos.reduce((t, [, o]) => t + o.v, 0);
  /* recordes: carga acima da melhor marca anterior (primeira vez no exercício não conta) */
  const best = {}, nome = {};
  hist.filter(h => h.start < P.ini).forEach(h => h.ex.forEach(e => { const k = gk(e.name), m = Math.max(0, ...e.sets.map(s => num(s.kg))); if (!(k in best) || m > best[k]) best[k] = m; }));
  const pr = {};
  S.forEach(h => h.ex.forEach(e => { const k = gk(e.name), m = Math.max(0, ...e.sets.map(s => num(s.kg))); nome[k] = e.name; if (k in best && m > best[k] && m > 0) { const base = pr[k] ? pr[k].base : best[k]; pr[k] = { n: e.name, kg: m, d: m - base, base, t: h.start }; } if (!(k in best) || m > best[k]) best[k] = m; }));
  r.prs = Object.values(pr).sort((a, b) => b.d / Math.max(1, b.base) - a.d / Math.max(1, a.base));
  /* evolução de carga dos exercícios mais feitos: última vez antes do período x melhor carga no período */
  const freq = {};
  S.forEach(h => h.ex.forEach(e => { const k = gk(e.name), m = Math.max(0, ...e.sets.map(s => num(s.kg))); if (!m) return; const o = freq[k] = freq[k] || { n: e.name, c: 0, kg: 0, reps: 0 }; o.c++; if (m > o.kg) { o.kg = m; o.reps = Math.max(...e.sets.filter(s => num(s.kg) === m).map(s => num(s.reps))); } }));
  const antes = k => { for (const h of hist.filter(x => x.start < P.ini).sort((a, b) => b.start - a.start)) { const e = h.ex.find(x => gk(x.name) === k); if (e) { const m = Math.max(0, ...e.sets.map(s => num(s.kg))); if (m) return m; } } return null; };
  /* sem registro antes do período: compara com a primeira vez dentro do período */
  const primeira = k => { for (const h of S) { const e = h.ex.find(x => gk(x.name) === k); if (e) { const m = Math.max(0, ...e.sets.filter(s => !AQUEC.includes(s.m)).map(s => num(s.kg))); if (m) return m; } } return null; };
  r.evol = Object.entries(freq).sort((a, b) => b[1].c - a[1].c || b[1].kg - a[1].kg).slice(0, 8).map(([k, o]) => { const a = antes(k); return { ...o, antes: a != null ? a : o.c > 1 ? primeira(k) : null, ini: a == null && o.c > 1 }; });
  r.evolIni = r.evol.length && r.evol.every(o => o.ini || o.antes == null) && r.evol.some(o => o.ini);
  /* comparativo mês a mês: no mensal, o mês e os dois anteriores; num período de 2 meses ou mais, cada mês dele */
  const MESC = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  let mz = [];
  if (P.tipo === 'mes') { const a = new Date(P.ini); for (let i = 2; i >= 0; i--) mz.push([new Date(a.getFullYear(), a.getMonth() - i, 1).getTime(), new Date(a.getFullYear(), a.getMonth() - i + 1, 1).getTime()]); }
  else if (P.tipo === 'livre' && P.fim - P.ini >= 45 * 864e5) { let a = new Date(P.ini); a = new Date(a.getFullYear(), a.getMonth(), 1); while (a.getTime() < P.fim && mz.length < 6) { const b = new Date(a.getFullYear(), a.getMonth() + 1, 1); mz.push([Math.max(a.getTime(), P.ini), Math.min(b.getTime(), P.fim)]); a = b; } }
  r.meses = mz.map(([i0, i1]) => { const L = hist.filter(h => h.start >= i0 && h.start < i1 && ok(h)), d = new Date(i0), fichaV = {}; L.forEach(h => { const n = h.name || 'Treino'; fichaV[n] = (fichaV[n] || 0) + vol(h); });
    return { rot: `${MESC[d.getMonth()]}/${String(d.getFullYear()).slice(2)}`.toLocaleUpperCase('pt-BR'), n: L.length, ser: soma(L, series), vol: soma(L, vol), tempo: soma(L, tempo), ficha: fichaV, atual: i1 >= P.fim, parcial: i1 > agora, ate: Math.min(agora, i1 - 1) }; });
  /* cardio */
  const cd = (cardio || []).filter(l => dentro(Date.parse(l.feito_em), P)).sort((a, b) => Date.parse(a.feito_em) - Date.parse(b.feito_em));
  r.cardio = cd; r.cardioMin = cd.reduce((a, l) => a + num(l.minutos), 0); r.cardioAnt = (cardio || []).filter(l => dentro(Date.parse(l.feito_em), Pa)).length;
  return r;
}

/* ---------- PDF: uma imagem JPEG por página A4 ---------- */
function montarPdf(paginas, titulo) {
  const enc = new TextEncoder(), partes = [], offs = [];
  let tam = 0;
  const put = x => { const b = typeof x === 'string' ? enc.encode(x) : x; partes.push(b); tam += b.length; };
  const obj = (i, corpo) => { offs[i] = tam; put(`${i} 0 obj\n`); corpo(); put('\nendobj\n'); };
  const pw = 595.28, ph = 841.89, n = paginas.length, kids = paginas.map((_, i) => `${4 + i * 3} 0 R`).join(' ');
  const txtPdf = s => '(' + String(s).replace(/[^\x20-\x7e]/g, c => ({ 'á': 'a', 'à': 'a', 'â': 'a', 'ã': 'a', 'é': 'e', 'ê': 'e', 'í': 'i', 'ó': 'o', 'ô': 'o', 'õ': 'o', 'ú': 'u', 'ç': 'c', 'Á': 'A', 'É': 'E', 'Í': 'I', 'Ó': 'O', 'Ú': 'U', 'Ç': 'C' }[c] || ' ')).replace(/[()\\]/g, '\\$&') + ')';
  put('%PDF-1.4\n'); put(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));
  obj(1, () => put('<< /Type /Catalog /Pages 2 0 R >>'));
  obj(2, () => put(`<< /Type /Pages /Kids [${kids}] /Count ${n} >>`));
  obj(3, () => put(`<< /Title ${txtPdf(titulo)} /Producer (Mantovani Team) /CreationDate (D:${new Date().toISOString().replace(/\D/g, '').slice(0, 14)}) >>`));
  paginas.forEach((pg, i) => {
    const o = 4 + i * 3, cs = `q ${pw} 0 0 ${ph} 0 0 cm /Im${i} Do Q`;
    obj(o, () => put(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im${i} ${o + 2} 0 R >> >> /Contents ${o + 1} 0 R >>`));
    obj(o + 1, () => put(`<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`));
    obj(o + 2, () => { put(`<< /Type /XObject /Subtype /Image /Width ${pg.w} /Height ${pg.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${pg.bytes.length} >>\nstream\n`); put(pg.bytes); put('\nendstream'); });
  });
  const total = 4 + n * 3, xref = tam;
  put(`xref\n0 ${total}\n0000000000 65535 f \n`);
  for (let i = 1; i < total; i++) put(String(offs[i]).padStart(10, '0') + ' 00000 n \n');
  put(`trailer\n<< /Size ${total} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(partes, { type: 'application/pdf' });
}

/* ---------- desenho das páginas ---------- */
export async function gerarPdf({ aluno, P, r, obs, treinador, fmt, U, num, AQUEC = [], treino = null, logoSrc = 'logo.png' }) {
  const W = 1240, H = 1754, MG = 92, CW = W - 2 * MG, BASE = H - 130;
  const C = { tinta: '#141415', sec: '#4f4f56', mut: '#86868e', linha: '#e3e3e8', fundo: '#f4f4f6', acc: '#ffde00', sobe: '#16794a', desce: '#b3261e' };
  const OS = 'Oswald, Impact, sans-serif', BA = 'Barlow, system-ui, sans-serif';
  try { await Promise.all(['500 60px Oswald', '600 30px Barlow', '400 30px Barlow', '500 30px Barlow'].map(f => document.fonts.load(f))); } catch (e) { }
  const logo = await new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = logoSrc; });
  const hm = ms => { const m = Math.round(ms / 6e4); return m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${p2(m % 60)}`; };
  const pct = (a, b) => b ? Math.round((a - b) / b * 100) : null;
  const titulo = (treino ? `${String(treino).toLocaleUpperCase('pt-BR')} · ` : '') + (P.tipo === 'semana' ? 'RELATÓRIO SEMANAL' : P.tipo === 'mes' ? 'RELATÓRIO MENSAL' : 'RELATÓRIO DO PERÍODO'), compara = P.tipo === 'semana' ? 'semana anterior' : P.tipo === 'mes' ? 'mês anterior' : 'período anterior';
  /* legenda das cores dos gráficos de volume */
  const legenda = (quais) => {
    let x = MG; g.textBaseline = 'alphabetic';
    quais.forEach(([tipo, rot]) => {
      if (tipo === 'max') { caixa(x, y + 6, 34, 22, 5, C.tinta); g.fillStyle = C.acc; g.fillRect(x, y + 6, 34, 6); }
      else if (tipo === 'maxR') { caixa(x, y + 6, 34, 22, 5, C.tinta); g.fillStyle = C.acc; g.fillRect(x + 26, y + 6, 8, 22); }
      else caixa(x, y + 6, 34, 22, 5, tipo === 'out2' ? '#9a9aa2' : '#3a3a3f');
      x += 46 + txt(rot, x + 46, y + 25, `500 21px ${BA}`, C.sec) + 40;
    });
    y += 44;
  };
  const paginas = []; let g, y;

  /* todo o texto do relatório em maiúsculas, menos o comentário do treinador */
  let manter = false; const MA = t => manter ? String(t) : String(t).toLocaleUpperCase('pt-BR');
  const txt = (t, x, yy, font, cor, al = 'left') => { t = MA(t); g.font = font; g.fillStyle = cor; g.textAlign = al; g.fillText(t, x, yy); return g.measureText(t).width; };
  const cabe = (t, font, max, min = 18) => { t = MA(t); let s = parseInt(font.match(/(\d+)px/)[1]); const f = n => font.replace(/\d+px/, n + 'px'); g.font = f(s); while (g.measureText(t).width > max && s > min) { s -= 2; g.font = f(s); } return f(s); };
  const corta = (t, font, max) => { t = MA(t); g.font = font; if (g.measureText(t).width <= max) return t; let s = t; while (s.length > 1 && g.measureText(s + '…').width > max) s = s.slice(0, -1); return s.trimEnd() + '…'; };
  const caixa = (x, yy, w, h, rad, cor) => { g.beginPath(); g.roundRect(x, yy, w, h, rad); g.fillStyle = cor; g.fill(); };
  const linha = (yy, cor = C.linha) => { g.fillStyle = cor; g.fillRect(MG, yy, CW, 2); };
  const quebra = (t, font, max) => { t = MA(t); g.font = font; const out = []; String(t).split(/\n/).forEach(par => { let l = ''; par.split(/\s+/).forEach(w => { const z = l ? l + ' ' + w : w; if (g.measureText(z).width > max && l) { out.push(l); l = w; } else l = z; }); out.push(l); }); return out; };

  function novaPagina() {
    const c = document.createElement('canvas'); c.width = W; c.height = H; g = c.getContext('2d'); paginas.push(c);
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
    if (paginas.length === 1) {
      g.fillStyle = C.tinta; g.fillRect(0, 0, W, 262); g.fillStyle = C.acc; g.fillRect(0, 262, W, 10);
      if (logo) { const lh = 148, lw = lh * logo.width / logo.height; g.drawImage(logo, MG - 6, 57, lw, lh); }
      txt(titulo, W - MG, 112, `600 25px ${BA}`, C.acc, 'right');
      txt(P.txt, W - MG, 170, cabe(P.txt, `500 48px ${OS}`, 560), '#ededed', 'right');
      txt(r.parcial ? `Em andamento · dados até ${dmy(r.ate)}` : `Gerado em ${dmy(Date.now())}`, W - MG, 212, `400 23px ${BA}`, '#a3a3aa', 'right');
      y = 360;
      txt('ALUNO', MG, y - 18, `600 21px ${BA}`, C.mut);
      const nm = U(aluno.nome || 'Aluno'); txt(nm, MG, y + 52, cabe(nm, `500 66px ${OS}`, CW - 340), C.tinta);
      txt('TREINADOR', W - MG, y - 18, `600 21px ${BA}`, C.mut, 'right'); txt(treinador, W - MG, y + 22, `500 30px ${BA}`, C.tinta, 'right');
      y += 52; if (aluno.objetivo) { y += 46; txt(corta(aluno.objetivo, `400 27px ${BA}`, CW), MG, y, `400 27px ${BA}`, C.sec); }
      y += 44;
    } else {
      g.fillStyle = C.tinta; g.fillRect(0, 0, W, 110); g.fillStyle = C.acc; g.fillRect(0, 110, W, 6);
      if (logo) { const lh = 72, lw = lh * logo.width / logo.height; g.drawImage(logo, MG - 4, 19, lw, lh); }
      const cab2 = `${U(aluno.nome || '')} · ${treino ? treino + ' · ' : ''}${P.txt}`; txt(cab2, W - MG, 66, cabe(cab2, `500 28px ${OS}`, 700), '#ededed', 'right');
      y = 186;
    }
  }
  let secAtual = null;
  const cabeNa = h => {
    if (y + h <= BASE) return false;
    novaPagina();
    if (secAtual) { y += 10; txt(`${secAtual} (continuação)`, MG, y + 26, `500 26px ${OS}`, C.mut); y += 50; }
    return true;
  };
  /* título de seção: só começa na página se couberem o título e as primeiras linhas */
  const secao = (t, sub, prox = 120) => {
    secAtual = null; cabeNa(100 + prox); secAtual = t; y += 56;
    g.fillStyle = C.acc; g.fillRect(MG, y - 30, 10, 36);
    txt(t, MG + 26, y, `500 36px ${OS}`, C.tinta);
    if (sub) txt(sub, W - MG, y, `400 23px ${BA}`, C.mut, 'right');
    y += 34;
  };
  const varTxt = (v, suf) => v == null ? { t: "sem treinos no período anterior", c: C.mut } : v === 0 ? { t: `igual ao período anterior`, c: C.mut } : { t: `${v > 0 ? '▲ +' : '▼ '}${v}${suf} vs ${compara}`, c: v > 0 ? C.sobe : C.desce };

  novaPagina();

  /* indicadores */
  const fq = Math.round(r.n / r.alvo * 100), dv = pct(r.vol, r.volAnt), ds = pct(r.ser, r.serAnt);
  const kpis = [
    ['Treinos feitos', String(r.n), '', { t: `de ${r.alvo} previstos${r.parcial ? ' até hoje' : ''} · ${fq}%`, c: fq >= 100 ? C.sobe : C.sec }],
    ['Volume total', fmt(r.vol), 'kg', varTxt(dv, '%')],
    ['Séries', String(r.ser), '', varTxt(ds, '%')],
    ['Tempo treinando', r.tempo ? hm(r.tempo) : '—', '', { t: r.media ? `média de ${hm(r.media)} por treino` : 'sem registro de tempo', c: C.sec }],
    ['Recordes', String(r.prs.length), '', { t: r.prs.length ? `exercício${r.prs.length > 1 ? 's' : ''} com carga nova` : 'nenhuma carga nova', c: r.prs.length ? C.sobe : C.mut }],
    treino ? (() => { const n = new Set(r.sessH.flatMap(h => h.ex.filter(e => e.sets.some(s => !AQUEC.includes(s.m))).map(e => e.name))).size; return ['Exercícios', String(n), '', { t: 'diferentes no período', c: C.sec }]; })() : ['Cardio', String(r.cardio.length), r.cardio.length === 1 ? 'sessão' : 'sessões', { t: r.cardioMin ? `${r.cardioMin} min no total` : 'nenhum registro', c: C.sec }]
  ];
  const kw = (CW - 2 * 20) / 3, kh = 176;
  kpis.forEach(([l, v, u, s], i) => {
    const x = MG + (i % 3) * (kw + 20), yy = y + Math.floor(i / 3) * (kh + 20);
    caixa(x, yy, kw, kh, 18, C.fundo);
    txt(l, x + 28, yy + 48, `500 24px ${BA}`, C.sec);
    const f = cabe(v, `500 62px ${OS}`, kw - 56 - (u ? 90 : 0), 30); const w = txt(v, x + 28, yy + 118, f, C.tinta);
    if (u) txt(u, x + 28 + w + 10, yy + 118, `400 24px ${BA}`, C.mut);
    txt(s.t, x + 28, yy + 152, cabe(s.t, `500 21px ${BA}`, kw - 56, 15), s.c);
  });
  y += 2 * kh + 20 + 20;
  if (r.parcial) { txt(`Período em andamento: as comparações usam os mesmos dias ${P.tipo === 'semana' ? 'da semana anterior' : P.tipo === 'mes' ? 'do mês anterior' : 'do período anterior'} (até ${dm(r.ate)}).`, MG, y + 6, `400 21px ${BA}`, C.mut); y += 30; }

  if (!r.n && !r.cardio.length) {
    y += 40; caixa(MG, y, CW, 150, 18, C.fundo);
    txt('Nenhum treino registrado neste período.', W / 2, y + 70, `500 32px ${BA}`, C.tinta, 'center');
    txt('Quando o aluno registrar treinos, eles aparecem aqui.', W / 2, y + 112, `400 24px ${BA}`, C.mut, 'center');
    y += 190;
  }

  /* séries por grupo muscular: feitas x previstas e kg levantados, sempre inteira na primeira página */
  if (r.grupos.length) {
    const G = r.grupos.slice(0, 14), livre = BASE - y - 56 - 34 - 46 - 100, rh = Math.max(30, Math.min(46, Math.floor(livre / G.length))), fz = rh >= 40 ? 24 : rh >= 34 ? 21 : 19;
    secao('Séries por grupo muscular', 'feitas de previstas · kg', 0);
    y += 8;
    let lx = MG; const leg = (desenha, rot) => { desenha(lx); lx += 46 + txt(rot, lx + 46, y + 25, `500 20px ${BA}`, C.sec) + 34; };
    leg(x => { caixa(x, y + 8, 34, 18, 9, '#d6d6dc'); caixa(x, y + 8, 22, 18, 9, C.tinta); }, 'Preto: séries feitas');
    leg(x => caixa(x, y + 8, 34, 18, 9, '#d6d6dc'), 'Cinza claro: previstas');
    leg(x => caixa(x, y + 8, 34, 18, 9, C.acc), 'Amarelo: meta batida');
    y += 46;
    const nW = 200, cKg = W - MG, cSer = cKg - 170, lx2 = MG + nW + 14, bwM = cSer - 150 - lx2, mx = Math.max(1, ...G.map(([, o]) => Math.max(o.s, o.a || 0)));
    G.forEach(([gr, o], i) => {
      if (i % 2 === 0) caixa(MG - 12, y + 2, CW + 24, rh - 2, 8, '#fafafb');
      const meio = y + rh / 2, bh = Math.min(20, rh - 14);
      txt(corta(gr, `500 ${fz}px ${BA}`, nW), MG, meio + fz * .36, `500 ${fz}px ${BA}`, C.tinta);
      const wa = o.a ? Math.max(bh, o.a / mx * bwM) : 0, ws = o.s ? Math.max(bh, o.s / mx * bwM) : 0, bateu = o.a && o.s >= o.a;
      if (wa) caixa(lx2, meio - bh / 2, wa, bh, bh / 2, '#d6d6dc');
      if (ws) caixa(lx2, meio - bh / 2, ws, bh, bh / 2, bateu ? C.acc : C.tinta);
      txt(o.a ? `${o.s} de ${o.a}` : `${o.s} série${o.s === 1 ? '' : 's'}`, cSer, meio + fz * .36, `600 ${fz}px ${BA}`, bateu ? C.sobe : C.tinta, 'right');
      txt(`${fmt(Math.round(o.v))} kg`, cKg, meio + fz * .36, `400 ${fz}px ${BA}`, C.sec, 'right');
      y += rh;
    });
    g.fillStyle = C.tinta; g.fillRect(MG, y + 6, CW, 2);
    txt('Total', MG, y + 44, `600 25px ${BA}`, C.tinta);
    txt(r.serA ? `${r.serG} de ${r.serA} séries` : `${r.serG} séries`, cSer, y + 44, `600 25px ${BA}`, C.tinta, 'right');
    txt(`${fmt(r.vol)} kg`, cKg, y + 44, `600 25px ${BA}`, C.tinta, 'right');
    txt('Sem aquecimento e reconhecimento · exercício com dois grupos conta as séries e os kg nos dois', MG, y + 80, cabe('Sem aquecimento e reconhecimento · exercício com dois grupos conta as séries e os kg nos dois', `400 19px ${BA}`, CW, 14), C.mut);
    y += 96; secAtual = null;
  }

  /* volume ao longo do período: na semana, dia a dia com o treino feito; no mês, uma barra por treino */
  if (r.n && r.diario) {
    const ch = 250, n = r.barras.length, slot = CW / n, bw = Math.min(110, slot * .56), fN = `500 19px ${BA}`, lhN = 23;
    const nomes = r.barras.map(b => b.treinos.flatMap(t => quebra(t, fN, slot - 14)).slice(0, 4));
    const nL = Math.max(1, ...nomes.map(x => x.length));
    secao('Volume por dia', 'kg levantados (carga × repetições)', ch + 124 + nL * lhN);
    y += 10; legenda([['max', 'Preto com faixa amarela: dia de maior volume'], ['out', 'Cinza: demais dias com treino']]);
    const top = y + 34, mx = Math.max(1, ...r.barras.map(b => b.v));
    g.fillStyle = C.linha; g.fillRect(MG, top + ch, CW, 2);
    r.barras.forEach((b, i) => {
      const cx = MG + slot * i + slot / 2, h = b.v ? Math.max(8, b.v / mx * ch) : 0;
      if (h) { g.beginPath(); g.roundRect(cx - bw / 2, top + ch - h, bw, h, [10, 10, 0, 0]); g.fillStyle = b.v === mx ? C.tinta : '#3a3a3f'; g.fill(); if (b.v === mx) { g.fillStyle = C.acc; g.fillRect(cx - bw / 2, top + ch - h, bw, 8); } txt(fmt(b.v), cx, top + ch - h - 12, `600 21px ${BA}`, C.tinta, 'center'); }
      else txt(b.futuro ? '' : '—', cx, top + ch - 14, `400 22px ${BA}`, C.mut, 'center');
      txt(`${b.rot} ${b.sub}`, cx, top + ch + 36, `600 22px ${BA}`, b.futuro ? C.mut : C.tinta, 'center');
      if (nomes[i].length) nomes[i].forEach((l, k) => txt(l, cx, top + ch + 66 + k * lhN, fN, C.sec, 'center'));
      else txt(b.futuro ? '' : 'descanso', cx, top + ch + 66, `400 19px ${BA}`, C.mut, 'center');
    });
    y = top + ch + 66 + nL * lhN + 10;
  } else if (r.n) {
    const rh = 50, mx = Math.max(1, ...r.porTreino.map(x => x.v)), lx = MG + 130, nx = lx + 40, bx = nx + 16, bwM = W - MG - 150 - bx;
    secao('Volume por treino', `kg levantados em cada treino ${P.tipo === 'mes' ? 'do mês' : 'do período'}`, 44 + Math.min(r.porTreino.length, 4) * rh);
    y += 10; legenda([['maxR', 'Preto com ponta amarela: maior volume de cada treino'], ['out2', 'Cinza: demais dias']]);
    y += 2;
    /* agrupado pela ficha, na ordem A, B, C…, e por data dentro de cada treino */
    r.porFicha.forEach((G, gi) => {
      cabeNa(48 + rh); y += gi ? 14 : 0;
      g.fillStyle = C.acc; g.fillRect(MG, y + 6, 8, 28);
      const wn = txt(corta(G.nome, `500 26px ${OS}`, CW - 420), MG + 22, y + 30, `500 26px ${OS}`, C.tinta);
      txt(`${G.itens.length} ${G.itens.length === 1 ? 'vez' : 'vezes'}`, MG + 22 + wn + 16, y + 29, `500 20px ${BA}`, C.mut);
      y += 46;
      const gmx = Math.max(...G.itens.map(x => x.vol));
      G.itens.forEach((s, i) => { const o = { t: s.start, nome: s.nome || 'Treino', v: s.vol }, top = G.itens.length > 1 && o.v === gmx;
      cabeNa(rh);
      const d = new Date(o.t);
      if (i % 2 === 0) caixa(MG, y, CW, rh - 6, 10, C.fundo);
      txt(`${DSEM[d.getDay()]} ${p2(d.getDate())}/${p2(d.getMonth() + 1)}`, MG + 16, y + 30, `600 22px ${BA}`, C.tinta);
      const w = Math.max(10, o.v / mx * bwM);
      g.beginPath(); g.roundRect(bx, y + 12, w, 20, 10); g.fillStyle = top ? C.tinta : '#9a9aa2'; g.fill();
      if (top) { g.fillStyle = C.acc; g.fillRect(bx + w - 8, y + 12, 8, 20); }
      txt(`${fmt(o.v)} kg`, W - MG - 16, y + 30, `600 22px ${BA}`, C.tinta, 'right');
      y += rh;
      });
      /* somatória do treino */
      cabeNa(44);
      const tot = G.itens.reduce((t, x) => t + x.vol, 0);
      g.fillStyle = C.tinta; g.fillRect(MG, y + 2, CW, 2);
      txt(`Total ${G.nome}`, MG + 16, y + 34, `600 23px ${BA}`, C.tinta);
      txt(`${fmt(tot)} kg`, W - MG - 16, y + 34, `600 25px ${OS}`, C.tinta, 'right');
      y += 50;
    });
    y += 6;
  }

  /* comparativo mês a mês */
  if (r.meses && r.meses.length > 1) {
    const M = r.meses, nM = M.length, c0 = MG + 250, cw = (CW - 250) / nM, col = i => c0 + cw * i + cw - 16, rh = 50;
    const fichas = [...new Set(M.flatMap(m => Object.keys(m.ficha)))].sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true }));
    secao('Comparativo mês a mês', nM === 3 && P.tipo === 'mes' ? 'o mês do relatório e os dois anteriores' : 'cada mês do período', 60 + (4 + fichas.length) * rh);
    y += 6;
    M.forEach((m, i) => { txt(m.rot, col(i), y + 26, `600 20px ${BA}`, m.atual ? C.tinta : C.mut, 'right'); if (m.parcial) txt('até ' + dm(m.ate), col(i), y + 48, `400 17px ${BA}`, C.mut, 'right'); });
    y += 58;
    const linhaM = (rot, vals, fmtV, forte, i) => {
      cabeNa(rh);
      if (i % 2 === 0) caixa(MG, y, CW, rh - 4, 10, C.fundo);
      txt(rot, MG + 16, y + 31, `${forte ? 600 : 500} 22px ${BA}`, C.tinta);
      const mx = Math.max(...vals);
      vals.forEach((v, j) => {
        const best = vals.length > 1 && v === mx && v > 0;
        const t = fmtV(v), w2 = txt(t, col(j), y + 31, `${best ? 600 : 400} 22px ${BA}`, best ? C.tinta : C.sec, 'right');
        if (best) { g.fillStyle = C.acc; g.fillRect(col(j) - w2, y + 38, w2, 4); }
        if (j) { const a = vals[j - 1]; if (a) { const p = Math.round((v - a) / a * 100); if (p) txt(`${p > 0 ? '▲' : '▼'}${Math.abs(p)}%`, col(j) - w2 - 12, y + 31, `600 17px ${BA}`, p > 0 ? C.sobe : C.desce, 'right'); } }
      });
      y += rh;
    };
    let li = 0;
    linhaM('Treinos', M.map(m => m.n), v => String(v), true, li++);
    linhaM('Séries', M.map(m => m.ser), v => String(v), true, li++);
    linhaM('Volume total', M.map(m => m.vol), v => `${fmt(v)} kg`, true, li++);
    linhaM('Tempo treinando', M.map(m => Math.round(m.tempo / 6e4)), v => v ? hm(v * 6e4) : '—', false, li++);
    fichas.forEach(f => linhaM(`Volume ${f}`, M.map(m => m.ficha[f] || 0), v => v ? `${fmt(v)} kg` : '—', false, li++));
    y += 8;
    txt('Sublinhado amarelo: melhor mês em cada linha · % comparado com o mês anterior', MG, y + 18, `400 19px ${BA}`, C.mut);
    y += 36;
    /* gráficos do comparativo */
    const barras = (titulo, sub, series, legendaS, fmtV) => {
      /* series: [{nome, cor, vals[]}] — barras agrupadas por mês */
      const ch = 230, alt = 34 + 44 + ch + 70;
      cabeNa(alt + 20); y += 20;
      txt(titulo, MG, y + 26, `500 27px ${OS}`, C.tinta); if (sub) txt(sub, W - MG, y + 25, `400 21px ${BA}`, C.mut, 'right');
      y += 42;
      if (legendaS) { let lx = MG; series.forEach(s => { caixa(lx, y + 6, 26, 18, 4, s.cor); lx += 36 + txt(s.nome, lx + 36, y + 22, `500 20px ${BA}`, C.sec) + 30; }); y += 38; }
      const top = y + 30, slot = CW / nM, gap = 10, nS = series.length, bw = Math.min(96, (slot * .7 - gap * (nS - 1)) / nS), mx = Math.max(1, ...series.flatMap(s => s.vals));
      g.fillStyle = C.linha; g.fillRect(MG, top + ch, CW, 2);
      M.forEach((m, i) => {
        const gx = MG + slot * i + (slot - (bw * nS + gap * (nS - 1))) / 2;
        series.forEach((s, k) => {
          const v = s.vals[i], h = v ? Math.max(6, v / mx * ch) : 0, x = gx + k * (bw + gap);
          if (h) { g.beginPath(); g.roundRect(x, top + ch - h, bw, h, [8, 8, 0, 0]); g.fillStyle = s.cor; g.fill(); if (s.destaque && v === Math.max(...s.vals)) { g.fillStyle = C.acc; g.fillRect(x, top + ch - h, bw, 8); } }
          txt(v ? fmtV(v) : '—', x + bw / 2, top + ch - h - 10, `600 ${nS > 2 ? 17 : 20}px ${BA}`, C.tinta, 'center');
          if (s.destaque && i) { const a = s.vals[i - 1]; if (a) { const p = Math.round((v - a) / a * 100); txt(p ? `${p > 0 ? '▲ +' : '▼ '}${p}%` : 'igual', x + bw / 2, top + ch + 64, `600 19px ${BA}`, p > 0 ? C.sobe : p < 0 ? C.desce : C.mut, 'center'); } }
        });
        txt(m.rot, MG + slot * i + slot / 2, top + ch + 36, `600 22px ${BA}`, m.atual ? C.tinta : C.sec, 'center');
      });
      y = top + ch + 80;
    };
    barras('Volume total por mês', 'kg levantados · % comparado com o mês anterior', [{ nome: 'Volume', cor: C.tinta, vals: M.map(m => m.vol), destaque: true }], false, v => `${fmt(Math.round(v / 100) / 10)} t`);
    txt('Faixa amarela: mês de maior volume · t = toneladas (1 t = 1.000 kg)', MG, y + 4, `400 19px ${BA}`, C.mut); y += 24;
    const CORES = [C.tinta, '#7a7a82', '#c4c4cb', '#a88f00', '#4f4f56', '#e0d48a'];
    if (fichas.length > 1) barras('Volume de cada treino por mês', 'kg levantados', fichas.map((f, k) => ({ nome: f, cor: CORES[k % CORES.length], vals: M.map(m => m.ficha[f] || 0) })), true, v => `${fmt(Math.round(v / 100) / 10)} t`);
    barras('Treinos feitos por mês', 'frequência', [{ nome: 'Treinos', cor: '#4f4f56', vals: M.map(m => m.n), destaque: true }], false, v => String(v));
    y += 10;

  }

  /* recordes */
  if (r.prs.length) {
    const rh = 58; secao('Recordes do período', 'carga acima da melhor marca anterior', Math.min(r.prs.length, 4) * rh);
    r.prs.forEach((p, i) => {
      cabeNa(rh);
      if (i) linha(y);
      g.fillStyle = C.acc; g.beginPath(); g.moveTo(MG + 4, y + 38); g.lineTo(MG + 28, y + 38); g.lineTo(MG + 16, y + 16); g.closePath(); g.fill();
      const dir = `${fmt(p.kg)} kg`; txt(dir, W - MG - 300, y + 38, `500 30px ${OS}`, C.tinta, 'right');
      txt(`+${fmt(p.d)} kg`, W - MG - 150, y + 38, `600 24px ${BA}`, C.sobe, 'right');
      txt(dm(p.t), W - MG, y + 38, `400 23px ${BA}`, C.mut, 'right');
      txt(corta(U(p.n), `500 28px ${OS}`, CW - 360 - 44), MG + 44, y + 38, `500 28px ${OS}`, C.tinta);
      y += rh;
    });
    y += 6;
  }

  /* evolução de carga */
  if (r.evol.length) {
    const rh = 56; secao('Evolução de carga', 'exercícios mais feitos no período', 40 + Math.min(r.evol.length, 4) * rh);
    const cols = [W - MG - 380, W - MG - 210, W - MG];
    txt(r.evolIni ? 'INÍCIO' : 'ANTES', cols[0], y + 26, `600 19px ${BA}`, C.mut, 'right'); txt('NO PERÍODO', cols[1], y + 26, `600 19px ${BA}`, C.mut, 'right'); txt('VARIAÇÃO', cols[2], y + 26, `600 19px ${BA}`, C.mut, 'right');
    y += 40;
    r.evol.forEach(o => {
      cabeNa(rh);
      linha(y);
      txt(corta(U(o.n), `500 27px ${OS}`, cols[0] - MG - 150), MG, y + 38, `500 27px ${OS}`, C.tinta);
      txt(o.antes ? `${fmt(o.antes)} kg` : '—', cols[0], y + 38, `400 24px ${BA}`, C.sec, 'right');
      txt(`${fmt(o.kg)} kg × ${o.reps}`, cols[1], y + 38, `600 24px ${BA}`, C.tinta, 'right');
      const d = o.antes ? o.kg - o.antes : null;
      txt(d == null ? 'novo' : d === 0 ? 'mantida' : `${d > 0 ? '+' : ''}${fmt(d)} kg`, cols[2], y + 38, `600 24px ${BA}`, d > 0 ? C.sobe : d < 0 ? C.desce : C.mut, 'right');
      y += rh;
    });
    y += 6;
  }

  /* relatório de um treino: cada exercício com as séries de cada dia */
  if (treino && r.sessH.length) {
    const ordem = []; r.sessH.forEach(h => h.ex.forEach(e => { if (!ordem.includes(e.name) && e.sets.some(s => !AQUEC.includes(s.m))) ordem.push(e.name); }));
    const rh = 46, cD = MG + 16, cS = MG + 150, cMx = W - MG - 170, cV = W - MG - 16, fS = `400 21px ${BA}`;
    secao('Exercícios do treino', 'séries válidas de cada dia (kg × repetições)', 110 + 2 * rh);
    ordem.forEach((nm, k) => {
      const linhas = r.sessH.map(h => { const e = h.ex.find(x => x.name === nm); if (!e) return null; const ss = e.sets.filter(s => !AQUEC.includes(s.m)); if (!ss.length) return null; return { t: h.start, ss, mx: Math.max(...ss.map(s => num(s.kg))), v: Math.round(ss.reduce((a, s) => a + num(s.kg) * num(s.reps), 0)) }; }).filter(Boolean);
      if (!linhas.length) return;
      cabeNa(64 + rh); y += k ? 18 : 6;
      const d0 = linhas[0].mx, d1 = linhas[linhas.length - 1].mx, dif = d1 - d0;
      txt(corta(U(nm), `500 27px ${OS}`, CW - 360), MG, y + 30, `500 27px ${OS}`, C.tinta);
      if (linhas.length > 1) txt(dif === 0 ? `carga máx. mantida em ${fmt(d1)} kg` : `carga máx. ${fmt(d0)} → ${fmt(d1)} kg (${dif > 0 ? '+' : ''}${fmt(dif)})`, W - MG, y + 29, `600 21px ${BA}`, dif > 0 ? C.sobe : dif < 0 ? C.desce : C.mut, 'right');
      y += 42;
      txt('DATA', cD, y + 20, `600 17px ${BA}`, C.mut); txt('SÉRIES', cS, y + 20, `600 17px ${BA}`, C.mut); txt('CARGA MÁX.', cMx, y + 20, `600 17px ${BA}`, C.mut, 'right'); txt('VOLUME', cV, y + 20, `600 17px ${BA}`, C.mut, 'right');
      y += 30;
      const vmx = Math.max(...linhas.map(l => l.v));
      linhas.forEach((l, i) => {
        cabeNa(rh);
        if (i % 2 === 0) caixa(MG, y, CW, rh - 4, 10, C.fundo);
        const d = new Date(l.t);
        txt(`${DSEM[d.getDay()]} ${p2(d.getDate())}/${p2(d.getMonth() + 1)}`, cD, y + 29, `600 21px ${BA}`, C.tinta);
        txt(corta(l.ss.map(s => `${fmt(num(s.kg))}×${num(s.reps)}`).join('  ·  '), fS, cMx - 150 - cS), cS, y + 29, fS, C.sec);
        txt(`${fmt(l.mx)} kg`, cMx, y + 29, `600 21px ${BA}`, C.tinta, 'right');
        if (linhas.length > 1 && l.v === vmx) { g.fillStyle = C.acc; g.fillRect(cV - 132, y + 10, 6, rh - 24); }
        txt(`${fmt(l.v)} kg`, cV, y + 29, `${linhas.length > 1 && l.v === vmx ? 600 : 400} 21px ${BA}`, C.tinta, 'right');
        y += rh;
      });
    });
    y += 10;
  }

  /* cardio */
  if (r.cardio.length) {
    const rh = 52; secao('Cardio', `${r.cardio.length} ${r.cardio.length === 1 ? 'sessão' : 'sessões'} · ${r.cardioMin} min`, Math.min(r.cardio.length, 3) * rh);
    r.cardio.forEach((l, i) => {
      cabeNa(rh);
      if (i % 2 === 0) caixa(MG, y, CW, rh, 10, C.fundo);
      const d = new Date(Date.parse(l.feito_em)), det = [l.distancia_km ? `${fmt(+l.distancia_km)} km` : '', l.fc_media ? `${l.fc_media} bpm` : '', l.rpe ? `esforço ${l.rpe}/10` : ''].filter(Boolean).join(' · ');
      txt(`${DSEM[d.getDay()]} ${p2(d.getDate())}/${p2(d.getMonth() + 1)}`, MG + 20, y + 34, `500 23px ${BA}`, C.tinta);
      txt(corta([l.nome, l.modalidade].filter(Boolean).join(' · '), `500 24px ${BA}`, 470), MG + 200, y + 34, `500 24px ${BA}`, C.tinta);
      txt(det, W - MG - 150, y + 34, `400 22px ${BA}`, C.sec, 'right');
      txt(`${+l.minutos || 0} min`, W - MG - 20, y + 34, `600 23px ${BA}`, C.tinta, 'right');
      y += rh;
    });
    y += 6;
  }

  /* comentário do treinador */
  if (obs && obs.trim()) {
    manter = true; const L = quebra(obs.trim(), `400 27px ${BA}`, CW - 80), lh = 40; manter = false;
    secao('Comentário do treinador', '', Math.min(L.length * lh + 100, BASE - 200)); secAtual = null;
    let i = 0;
    while (i < L.length) {
      const cab = Math.max(1, Math.floor((BASE - y - 100) / lh)), parte = L.slice(i, i + cab), h = parte.length * lh + 50;
      caixa(MG, y, CW, h, 16, C.fundo); g.fillStyle = C.acc; g.fillRect(MG, y, 8, h);
      manter = true; parte.forEach((l, j) => txt(l, MG + 40, y + 50 + j * lh, `400 27px ${BA}`, C.tinta)); manter = false;
      y += h + 10; i += parte.length; if (i < L.length) { novaPagina(); }
    }
    txt(`— ${treinador}`, W - MG, y + 30, `500 24px ${BA}`, C.sec, 'right'); y += 40;
  }

  /* rodapé em todas as páginas */
  paginas.forEach((c, i) => {
    g = c.getContext('2d');
    g.fillStyle = C.linha; g.fillRect(MG, H - 96, CW, 2);
    txt('@workoutmantovani', MG, H - 54, `500 24px ${OS}`, C.tinta);
    g.font = `500 24px ${OS}`; const w = g.measureText(MA('@workoutmantovani')).width;
    txt(`·  Assessoria ${treinador}`, MG + w + 14, H - 54, `400 22px ${BA}`, C.mut);
    txt(`Página ${i + 1} de ${paginas.length}`, W - MG, H - 54, `400 22px ${BA}`, C.mut, 'right');
  });

  const jpgs = [];
  for (const c of paginas) {
    const b = await new Promise(res => c.toBlob(res, 'image/jpeg', 0.9));
    jpgs.push({ w: W, h: H, bytes: new Uint8Array(await b.arrayBuffer()) });
  }
  return { blob: montarPdf(jpgs, `${titulo} - ${aluno.nome || ''} - ${P.txt}`), paginas: paginas.length };
}

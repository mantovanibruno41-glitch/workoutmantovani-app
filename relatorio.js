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
  /* cargas: recordes e evolução numa tabela só (cada exercício aparece uma vez) */
  r.cargas = Object.entries(freq).map(([k, o]) => { const a = antes(k), ref = a != null ? a : o.c > 1 ? primeira(k) : null; return { n: o.n, kg: o.kg, reps: o.reps, ref, d: ref != null ? o.kg - ref : null, rec: !!pr[k], c: o.c }; })
    .sort((a, b) => (b.rec - a.rec) || ((b.d || 0) / Math.max(1, b.ref || 1) - (a.d || 0) / Math.max(1, a.ref || 1)) || b.c - a.c);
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
  r.cardio = cd; r.cardioMin = cd.reduce((a, l) => a + num(l.minutos), 0); r.cardioKm = cd.reduce((a, l) => a + (num(l.distancia_km) || 0), 0); r.cardioAnt = (cardio || []).filter(l => dentro(Date.parse(l.feito_em), Pa)).length;
  return r;
}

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

/* ---------- PDF: uma imagem JPEG por página A4 ----------
   Direção visual ("Caderno de evolução", ver RELATORIO-DESIGN.md):
   papel branco, tinta quase preta, cinza-névoa para o que é secundário e o amarelo da marca só para destacar o que importa.
   Cada bloco é medido antes de desenhar e nunca é partido entre páginas; cada número aparece uma vez só. */
export async function gerarPdf({ aluno, P, r, obs, treinador, fmt, U, num, AQUEC = [], treino = null, logoSrc = 'logo.png' }) {
  const W = 1240, H = 1754, MG = 104, CW = W - 2 * MG, BASE = H - 140;
  const C = { tinta: '#141415', graf: '#3a3a3f', sec: '#55555c', mut: '#8e8e96', nev: '#c9c9cf', linha: '#e6e6ea', fundo: '#f5f5f3', acc: '#ffde00', ouro: '#b89a00', sobe: '#167a4a', desce: '#b3261e' };
  const OS = 'Oswald, Impact, sans-serif', BA = 'Barlow, system-ui, sans-serif';
  try { await Promise.all(['500 60px Oswald', '300 60px Oswald', '600 30px Barlow', '400 30px Barlow', '500 30px Barlow'].map(f => document.fonts.load(f))); } catch (e) { }
  const logo = await new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = logoSrc; });
  const hm = ms => { const m = Math.round(ms / 6e4); return m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${p2(m % 60)}`; };
  const pct = (a, b) => b ? Math.round((a - b) / b * 100) : null;
  const ton = v => v >= 10000 ? `${fmt(Math.round(v / 100) / 10)} t` : `${fmt(Math.round(v))} kg`;
  /* eixo vertical dos gráficos: linhas em números redondos (0, 10 t, 20 t…) com o valor à esquerda */
  const rotEixo = v => v === 0 ? '0' : v >= 1000 ? `${fmt(+(v / 1000).toFixed(1))} t` : `${fmt(v)} kg`;
  const nice = (mx, n = 4) => { mx = Math.max(1, mx); const raw = mx / n, mag = Math.pow(10, Math.floor(Math.log10(raw))), st = [1, 2, 2.5, 5, 10].map(k => k * mag).find(k => k >= raw); const hi = Math.ceil(mx / st) * st, t = []; for (let v = 0; v <= hi + st / 2; v += st) t.push(+v.toFixed(6)); return { hi, t }; };
  const eixoLw = (mx, fs, n) => Math.max(...nice(mx, n).t.map(v => larg(rotEixo(v), `500 ${fs}px ${BA}`))) + 14;
  const eixo = (x0, top, w, ch, mx, fs = 17, n = 4) => { const E = nice(mx, n), lw = eixoLw(mx, fs, n); E.t.forEach(v => { const yy = top + ch - v / E.hi * ch; g.fillStyle = v ? '#ececef' : C.linha; g.fillRect(x0 + lw, yy - (v ? 1 : 0), w - lw, v ? 1.5 : 2); txt(rotEixo(v), x0 + lw - 10, yy + fs * .35, `500 ${fs}px ${BA}`, C.mut, 'right'); }); return { hi: E.hi, lw }; };
  const tipoTxt = P.tipo === 'semana' ? 'Relatório semanal' : P.tipo === 'mes' ? 'Relatório mensal' : 'Relatório do período';
  const compara = P.tipo === 'semana' ? 'semana anterior' : P.tipo === 'mes' ? 'mês anterior' : 'período anterior';
  const paginas = []; let g, y;

  /* todo o texto em maiúsculas, menos o comentário do treinador */
  let manter = false; const MA = t => manter ? String(t) : String(t).toLocaleUpperCase('pt-BR');
  const txt = (t, x, yy, font, cor, al = 'left') => { t = MA(t); g.font = font; g.fillStyle = cor; g.textAlign = al; g.fillText(t, x, yy); return g.measureText(t).width; };
  const larg = (t, font) => { g.font = font; return g.measureText(MA(t)).width; };
  const cabe = (t, font, max, min = 16) => { t = MA(t); let s = parseInt(font.match(/(\d+)px/)[1]); const f = n => font.replace(/\d+px/, n + 'px'); g.font = f(s); while (g.measureText(t).width > max && s > min) { s -= 2; g.font = f(s); } return f(s); };
  const corta = (t, font, max) => { t = MA(t); g.font = font; if (g.measureText(t).width <= max) return t; let s = t; while (s.length > 1 && g.measureText(s + '…').width > max) s = s.slice(0, -1); return s.trimEnd() + '…'; };
  const caixa = (x, yy, w, h, rad, cor) => { g.beginPath(); g.roundRect(x, yy, w, h, rad); g.fillStyle = cor; g.fill(); };
  const regua = (yy, cor = C.linha, h = 2) => { g.fillStyle = cor; g.fillRect(MG, yy, CW, h); };
  const quebra = (t, font, max) => { t = MA(t); g.font = font; const out = []; String(t).split(/\n/).forEach(par => { let l = ''; par.split(/\s+/).forEach(w => { const z = l ? l + ' ' + w : w; if (g.measureText(z).width > max && l) { out.push(l); l = w; } else l = z; }); out.push(l); }); return out; };
  const seta = (v, x, yy, al = 'left', tam = 20) => { if (v == null) return 0; const t = v === 0 ? '= igual' : `${v > 0 ? '▲ +' : '▼ '}${v}%`; return txt(t, x, yy, `600 ${tam}px ${BA}`, v > 0 ? C.sobe : v < 0 ? C.desce : C.mut, al); };

  function novaPagina() {
    const c = document.createElement('canvas'); c.width = W; c.height = H; g = c.getContext('2d'); paginas.push(c);
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
    if (paginas.length === 1) {
      g.fillStyle = C.tinta; g.fillRect(0, 0, W, 300); g.fillStyle = C.acc; g.fillRect(0, 300, W, 8);
      if (logo) { const lh = 132, lw = lh * logo.width / logo.height; g.drawImage(logo, MG - 6, 84, lw, lh); }
      txt(treino ? `${treino} · ${tipoTxt}` : tipoTxt, W - MG, 120, `600 22px ${BA}`, C.acc, 'right');
      txt(P.txt, W - MG, 182, cabe(P.txt, `300 54px ${OS}`, 600), '#f2f2f2', 'right');
      txt(r.parcial ? `Em andamento · dados até ${dmy(r.ate)}` : `Gerado em ${dmy(Date.now())}`, W - MG, 226, `400 21px ${BA}`, '#9d9da4', 'right');
      y = 392;
      txt('Aluno', MG, y - 22, `600 19px ${BA}`, C.mut);
      const nm = U(aluno.nome || 'Aluno'); txt(nm, MG, y + 52, cabe(nm, `500 70px ${OS}`, CW - 360), C.tinta);
      txt('Treinador', W - MG, y - 22, `600 19px ${BA}`, C.mut, 'right'); txt(treinador, W - MG, y + 22, `500 28px ${BA}`, C.tinta, 'right');
      y += 52; if (aluno.objetivo) { y += 44; txt(corta(aluno.objetivo, `400 25px ${BA}`, CW), MG, y, `400 25px ${BA}`, C.sec); }
      y += 58;
    } else {
      g.fillStyle = C.tinta; g.fillRect(0, 0, W, 104); g.fillStyle = C.acc; g.fillRect(0, 104, W, 5);
      if (logo) { const lh = 64, lw = lh * logo.width / logo.height; g.drawImage(logo, MG - 4, 20, lw, lh); }
      const cab2 = `${U(aluno.nome || '')} · ${treino ? treino + ' · ' : ''}${P.txt}`; txt(cab2, W - MG, 64, cabe(cab2, `500 26px ${OS}`, 700), '#ededed', 'right');
      y = 178;
    }
  }
  /* bloco inteiro: se não cabe no que sobra da página, começa na próxima */
  const bloco = (h, desenha) => { if (y + h > BASE && y > 200) novaPagina(); desenha(); };
  const titulo = (t, sub) => {
    y += 24;
    g.fillStyle = C.acc; g.fillRect(MG, y - 28, 8, 34);
    txt(t, MG + 24, y, `500 34px ${OS}`, C.tinta);
    if (sub) txt(sub, W - MG, y - 2, `400 20px ${BA}`, C.mut, 'right');
    y += 30;
  };
  const legenda = itens => { let x = MG; itens.forEach(([desenha, rot]) => { desenha(x, y); x += 44 + txt(rot, x + 42, y + 17, `500 19px ${BA}`, C.sec) + 34; }); y += 38; };
  const amostra = (cor, cap) => (x, yy) => { caixa(x, yy + 2, 30, 18, 4, cor); if (cap) { g.fillStyle = C.acc; g.fillRect(x, yy + 2, 30, 5); } };

  novaPagina();

  /* ---- indicadores: quatro números, cada um com uma linha de contexto ---- */
  {
    const fq = Math.round(r.n / r.alvo * 100), dv = pct(r.vol, r.volAnt);
    const K = [
      ['Treinos', String(r.n), `de ${r.alvo} previstos${r.parcial ? ' até hoje' : ''}`, fq >= 100 ? C.sobe : C.sec],
      ['Volume', ton(r.vol), null, null, dv],
      ['Tempo treinando', r.tempo ? hm(r.tempo) : '—', r.media ? `${hm(r.media)} por treino` : 'sem registro', C.sec],
      ['Recordes', String(r.prs.length), r.prs.length ? 'cargas novas' : 'nenhuma carga nova', r.prs.length ? C.sobe : C.mut]
    ];
    const kw = CW / 4, kh = 168;
    regua(y, C.tinta, 3);
    K.forEach(([l, v, sub, cor, dvv], i) => {
      const x = MG + i * kw + (i ? 28 : 0);
      if (i) { g.fillStyle = C.linha; g.fillRect(MG + i * kw, y + 26, 2, kh - 46); }
      txt(l, x, y + 48, `600 19px ${BA}`, C.mut);
      txt(v, x, y + 118, cabe(v, `400 64px ${OS}`, kw - 40, 30), C.tinta);
      if (dvv !== undefined) seta(dvv, x, y + 152, 'left', 19) || txt(`sem dados do ${compara}`, x, y + 152, `400 18px ${BA}`, C.mut);
      else txt(sub, x, y + 152, cabe(sub, `500 19px ${BA}`, kw - 40, 14), cor);
    });
    if (dv != null) { const x0 = MG + kw + 28 + larg(dv === 0 ? '= igual' : `${dv > 0 ? '▲ +' : '▼ '}${dv}%`, `600 19px ${BA}`) + 10, t = P.tipo === 'semana' ? 'vs semana ant.' : P.tipo === 'mes' ? 'vs mês ant.' : 'vs período ant.'; txt(t, x0, y + 152, cabe(t, `400 17px ${BA}`, MG + 2 * kw - 24 - x0, 12), C.mut); }
    y += kh + 4; regua(y);
    if (r.parcial) { txt(`Período em andamento: as comparações usam os mesmos dias ${P.tipo === 'semana' ? 'da semana anterior' : P.tipo === 'mes' ? 'do mês anterior' : 'do período anterior'}.`, MG, y + 34, `400 18px ${BA}`, C.mut); y += 34; }
    y += 70;
  }

  if (!r.n && !r.cardio.length) {
    bloco(200, () => { caixa(MG, y, CW, 160, 18, C.fundo); txt('Nenhum treino registrado neste período.', W / 2, y + 74, `500 30px ${BA}`, C.tinta, 'center'); txt('Quando o aluno registrar treinos, eles aparecem aqui.', W / 2, y + 114, `400 22px ${BA}`, C.mut, 'center'); y += 200; });
  }

  /* ---- séries por grupo muscular (feitas de previstas, kg do grupo) ---- */
  if (r.grupos.length) {
    const G = r.grupos.slice(0, 12), livre = BASE - y - 150, rh = Math.max(32, Math.min(48, Math.floor(livre / (G.length + 1)))), fz = rh >= 42 ? 23 : rh >= 36 ? 21 : 19;
    bloco(110 + G.length * rh + 60, () => {
      titulo('Séries por grupo muscular', 'feitas de previstas · kg');
      txt('sem aquecimento e reconhecimento', W - MG, y + 17, `400 18px ${BA}`, C.mut, 'right');
      legenda([[(x, yy) => { caixa(x, yy + 3, 30, 16, 8, C.nev); caixa(x, yy + 3, 19, 16, 8, C.tinta); }, 'feitas'], [(x, yy) => caixa(x, yy + 3, 30, 16, 8, C.nev), 'previstas'], [(x, yy) => caixa(x, yy + 3, 30, 16, 8, C.acc), 'meta batida']]);
      const nW = 210, cKg = W - MG, cSer = cKg - 160, lx = MG + nW + 12, bwM = cSer - 132 - lx, mx = Math.max(1, ...G.map(([, o]) => Math.max(o.s, o.a || 0)));
      G.forEach(([gr, o]) => {
        const meio = y + rh / 2, bh = Math.min(16, rh - 16), bateu = o.a && o.s >= o.a;
        txt(corta(gr, `500 ${fz}px ${BA}`, nW), MG, meio + fz * .36, `500 ${fz}px ${BA}`, C.tinta);
        if (o.a) caixa(lx, meio - bh / 2, Math.max(bh, o.a / mx * bwM), bh, bh / 2, C.linha);
        if (o.s) caixa(lx, meio - bh / 2, Math.max(bh, o.s / mx * bwM), bh, bh / 2, bateu ? C.acc : C.tinta);
        const w1 = txt(String(o.s), cSer - (o.a ? larg(` de ${o.a}`, `400 ${fz}px ${BA}`) : 0), meio + fz * .36, `600 ${fz}px ${BA}`, bateu ? C.sobe : C.tinta, 'right');
        if (o.a) txt(` de ${o.a}`, cSer, meio + fz * .36, `400 ${fz}px ${BA}`, C.mut, 'right'); void w1;
        txt(`${fmt(Math.round(o.v))} kg`, cKg, meio + fz * .36, `400 ${fz}px ${BA}`, C.sec, 'right');
        y += rh;
      });
      regua(y + 6, C.tinta, 2);
      const ok = G.filter(([, o]) => o.a && o.s >= o.a).length, comMeta = G.filter(([, o]) => o.a).length;
      txt(comMeta ? `Meta batida em ${ok} de ${comMeta} grupos` : 'Séries feitas', MG, y + 44, `600 22px ${BA}`, C.tinta);
      txt(r.serA ? `${r.serG} de ${r.serA} séries` : `${r.serG} séries`, cKg, y + 44, `600 22px ${BA}`, C.tinta, 'right');
      y += 110;
    });
  }

  /* ---- volume: dia a dia na semana; nos períodos longos, um quadro por treino (A, B, C…) ---- */
  if (r.n && r.diario) {
    const ch = 300, n = r.barras.length, mxD = Math.max(1, ...r.barras.map(b => b.v)), lwD = eixoLw(mxD, 17), slot = (CW - lwD) / n, bw = Math.min(100, slot * .5), fN = `500 18px ${BA}`, lhN = 22;
    const nomes = r.barras.map(b => b.treinos.flatMap(t => quebra(t, fN, slot - 12)).slice(0, 3)), nL = Math.max(1, ...nomes.map(x => x.length));
    bloco(130 + ch + 70 + nL * lhN, () => {
      titulo('Volume por dia', 'kg levantados · carga × repetições');
      legenda([[amostra(C.tinta, true), 'dia de maior volume'], [amostra(C.nev), 'demais dias com treino']]);
      const top = y + 34, mx = mxD, E = eixo(MG, top, CW, ch, mxD, 17);
      r.barras.forEach((b, i) => {
        const cx = MG + E.lw + slot * i + slot / 2, h = b.v ? Math.max(8, b.v / E.hi * ch) : 0, top1 = b.v === mx;
        if (h) { g.beginPath(); g.roundRect(cx - bw / 2, top + ch - h, bw, h, [8, 8, 0, 0]); g.fillStyle = top1 ? C.tinta : C.nev; g.fill(); if (top1) { g.fillStyle = C.acc; g.fillRect(cx - bw / 2, top + ch - h, bw, 8); } txt(fmt(b.v), cx, top + ch - h - 12, `600 20px ${BA}`, C.tinta, 'center'); }
        txt(`${b.rot} ${b.sub}`, cx, top + ch + 36, `600 20px ${BA}`, b.futuro ? C.nev : C.tinta, 'center');
        if (nomes[i].length) nomes[i].forEach((l, k) => txt(l, cx, top + ch + 64 + k * lhN, fN, C.sec, 'center'));
        else if (!b.futuro) txt('descanso', cx, top + ch + 64, `400 18px ${BA}`, C.nev, 'center');
      });
      y = top + ch + 64 + nL * lhN + 50;
    });
  } else if (r.n) {
    const F = r.porFicha, cols = Math.min(3, F.length), lin = Math.ceil(F.length / cols), gap = 26, cw = (CW - gap * (cols - 1)) / cols, chh = 200, cardH = 58 + chh + 40 + 70;
    const mxAll = Math.max(1, ...F.flatMap(f => f.itens.map(s => s.vol)));
    bloco(110 + lin * (cardH + gap), () => {
      titulo('Volume por treino', 'cada barra é um dia em que o treino foi feito');
      legenda([[amostra(C.tinta, true), 'maior volume de cada treino'], [amostra(C.nev), 'demais dias']]);
      y += 6;
      F.forEach((f, i) => {
        const x = MG + (i % cols) * (cw + gap), yy = y + Math.floor(i / cols) * (cardH + gap);
        caixa(x, yy, cw, cardH, 16, C.fundo);
        txt(corta(f.nome, `500 26px ${OS}`, cw - 140), x + 24, yy + 44, `500 26px ${OS}`, C.tinta);
        txt(`${f.itens.length} ${f.itens.length === 1 ? 'vez' : 'vezes'}`, x + cw - 24, yy + 43, `500 18px ${BA}`, C.mut, 'right');
        const n = f.itens.length, gmx = Math.max(...f.itens.map(s => s.vol)), base = yy + 58 + chh, E = eixo(x + 20, yy + 70, cw - 40, chh - 12, gmx, 15, 3), ix = x + 20 + E.lw, iw = cw - 40 - E.lw, gb = n > 10 ? 4 : 8, bw = Math.min(46, (iw - gb * (n - 1)) / n);
        const off = (iw - (bw * n + gb * (n - 1))) / 2;
        f.itens.forEach((s, k) => {
          const h = Math.max(6, s.vol / E.hi * (chh - 12)), bx = ix + off + k * (bw + gb), top1 = n > 1 && s.vol === gmx;
          g.beginPath(); g.roundRect(bx, base - h, bw, h, [Math.min(6, bw / 2), Math.min(6, bw / 2), 0, 0]); g.fillStyle = top1 ? C.tinta : C.nev; g.fill();
          if (top1) { g.fillStyle = C.acc; g.fillRect(bx, base - h, bw, 6); }
        });
        const d0 = new Date(f.itens[0].start), d1 = new Date(f.itens[n - 1].start);
        txt(`${p2(d0.getDate())}/${p2(d0.getMonth() + 1)}`, ix, base + 26, `500 16px ${BA}`, C.mut);
        if (n > 1) txt(`${p2(d1.getDate())}/${p2(d1.getMonth() + 1)}`, ix + iw, base + 26, `500 16px ${BA}`, C.mut, 'right');
        const sm = f.itens.find(s => s.vol === gmx), dm1 = new Date(sm.start);
        txt('Total', x + 24, yy + cardH - 26, `600 17px ${BA}`, C.mut);
        txt(ton(f.itens.reduce((t, s) => t + s.vol, 0)), x + 24 + larg('Total', `600 17px ${BA}`) + 10, yy + cardH - 24, `500 30px ${OS}`, C.tinta);
        txt(`pico ${p2(dm1.getDate())}/${p2(dm1.getMonth() + 1)}`, x + cw - 24, yy + cardH - 26, `500 17px ${BA}`, C.sec, 'right');
      });
      y += lin * (cardH + gap) + 30;
    });
  }

  /* ---- comparativo mês a mês: um gráfico de volume e, havendo mais de uma ficha, o volume de cada treino ---- */
  if (r.meses && r.meses.length > 1) {
    const M = r.meses, nM = M.length, ch = 230;
    const fichas = [...new Set(M.flatMap(m => Object.keys(m.ficha)))].sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true }));
    const CORES = [C.tinta, '#7d7d85', C.nev, '#9c8400', '#4a4a50', '#e5d98f'];
    const grafico = (series, comRotulos) => {
      const top = y + 40, mx = Math.max(1, ...series.flatMap(s => s.vals)), E = eixo(MG, top, CW, ch, mx, 17), X0 = MG + E.lw, slot = (CW - E.lw) / nM, gap = 10, nS = series.length, bw = Math.min(nS > 1 ? 70 : 120, (slot * .66 - gap * (nS - 1)) / nS);
      M.forEach((m, i) => {
        const gx = X0 + slot * i + (slot - (bw * nS + gap * (nS - 1))) / 2;
        series.forEach((s, k) => {
          const v = s.vals[i], h = v ? Math.max(6, v / E.hi * ch) : 0, x = gx + k * (bw + gap), best = s.destaque && v === Math.max(...s.vals);
          if (h) { g.beginPath(); g.roundRect(x, top + ch - h, bw, h, [8, 8, 0, 0]); g.fillStyle = s.destaque ? (best ? C.tinta : C.nev) : s.cor; g.fill(); if (best) { g.fillStyle = C.acc; g.fillRect(x, top + ch - h, bw, 8); } }
          txt(v ? ton(v) : '—', x + bw / 2, top + ch - h - 12, `600 ${nS > 2 ? 16 : 20}px ${BA}`, C.tinta, 'center');
        });
        txt(m.rot + (m.parcial ? '*' : ''), X0 + slot * i + slot / 2, top + ch + 36, `600 21px ${BA}`, C.tinta, 'center');
        if (comRotulos) {
          const a = i ? M[i - 1].vol : null, p = a ? Math.round((m.vol - a) / a * 100) : null;
          const t1 = `${m.n} ${m.n === 1 ? 'treino' : 'treinos'}`;
          txt(t1, X0 + slot * i + slot / 2, top + ch + 64, `400 18px ${BA}`, C.sec, 'center');
          if (p != null) seta(p, X0 + slot * i + slot / 2, top + ch + 90, 'center', 18);
        }
      });
      y = top + ch + (comRotulos ? 120 : 64);
    };
    bloco(120 + ch + 130, () => {
      titulo('Evolução mês a mês', nM === 3 && P.tipo === 'mes' ? 'o mês do relatório e os dois anteriores' : 'cada mês do período');
      legenda([[amostra(C.tinta, true), 'mês de maior volume'], [amostra(C.nev), 'demais meses'], [() => 0, '% de volume vs mês anterior']]);
      grafico([{ vals: M.map(m => m.vol), destaque: true }], true); y += 20;
      if (M.some(m => m.parcial)) { txt('* mês em andamento', MG, y - 14, `400 17px ${BA}`, C.mut); }
    });
    if (fichas.length > 1) bloco(100 + ch + 80, () => {
      titulo('Volume de cada treino por mês', 'kg levantados');
      legenda(fichas.map((f, k) => [amostra(CORES[k % CORES.length]), f]));
      grafico(fichas.map((f, k) => ({ cor: CORES[k % CORES.length], vals: M.map(m => m.ficha[f] || 0) })), false);
      y += 20;
    });
  }

  /* ---- cargas: recordes e evolução numa tabela só ---- */
  if (r.cargas.length) {
    const L = r.cargas.slice(0, 12), rh = 52;
    bloco(130 + L.length * rh + 50, () => {
      titulo('Cargas', 'maior carga do período comparada com a referência');
      const cE = MG + 40, cR = W - MG - 400, cA = W - MG - 190, cV = W - MG;
      txt('Exercício', cE, y + 26, `600 17px ${BA}`, C.mut); txt('Referência', cR, y + 26, `600 17px ${BA}`, C.mut, 'right'); txt('No período', cA, y + 26, `600 17px ${BA}`, C.mut, 'right'); txt('Variação', cV, y + 26, `600 17px ${BA}`, C.mut, 'right');
      y += 40;
      L.forEach((o, i) => {
        regua(y);
        if (o.rec) { g.fillStyle = C.acc; g.beginPath(); g.moveTo(MG + 4, y + 36); g.lineTo(MG + 26, y + 36); g.lineTo(MG + 15, y + 16); g.closePath(); g.fill(); }
        txt(corta(U(o.n), `500 25px ${OS}`, cR - cE - 150), cE, y + 36, `500 25px ${OS}`, C.tinta);
        txt(o.ref != null ? `${fmt(o.ref)} kg` : '—', cR, y + 36, `400 22px ${BA}`, C.sec, 'right');
        txt(`${fmt(o.kg)} kg × ${o.reps}`, cA, y + 36, `600 22px ${BA}`, C.tinta, 'right');
        txt(o.d == null ? 'primeira vez' : o.d === 0 ? 'mantida' : `${o.d > 0 ? '+' : ''}${fmt(o.d)} kg`, cV, y + 36, `600 22px ${BA}`, o.d > 0 ? C.sobe : o.d < 0 ? C.desce : C.mut, 'right');
        y += rh;
      });
      regua(y);
      y += 14;
      legenda([[(x, yy) => { g.fillStyle = C.acc; g.beginPath(); g.moveTo(x + 4, yy + 20); g.lineTo(x + 26, yy + 20); g.lineTo(x + 15, yy + 2); g.closePath(); g.fill(); }, 'recorde'], [() => 0, 'referência = melhor carga antes do período ou no 1º treino dele']]);
      y += 40;
    });
  }

  /* ---- relatório de um treino: séries de cada exercício, dia a dia ---- */
  if (treino && r.sessH.length) {
    const ordem = []; r.sessH.forEach(h => h.ex.forEach(e => { if (!ordem.includes(e.name) && e.sets.some(s => !AQUEC.includes(s.m))) ordem.push(e.name); }));
    const rh = 44, cD = MG + 16, cS = MG + 150, cMx = W - MG - 170, cV = W - MG - 16, fS = `400 20px ${BA}`;
    let primeiro = true;
    ordem.forEach(nm => {
      const linhas = r.sessH.map(h => { const e = h.ex.find(x => x.name === nm); if (!e) return null; const ss = e.sets.filter(s => !AQUEC.includes(s.m)); if (!ss.length) return null; return { t: h.start, ss, mx: Math.max(...ss.map(s => num(s.kg))), v: Math.round(ss.reduce((a, s) => a + num(s.kg) * num(s.reps), 0)) }; }).filter(Boolean);
      if (!linhas.length) return;
      const alt = (primeiro ? 70 : 0) + 76 + linhas.length * rh + 30;
      bloco(alt, () => {
        if (primeiro) { titulo('Exercícios do treino', 'séries válidas de cada dia · kg × repetições'); y += 12; primeiro = false; }
        const d0 = linhas[0].mx, d1 = linhas[linhas.length - 1].mx, dif = d1 - d0;
        txt(corta(U(nm), `500 26px ${OS}`, CW - 380), MG, y + 30, `500 26px ${OS}`, C.tinta);
        if (linhas.length > 1) txt(dif === 0 ? `carga mantida em ${fmt(d1)} kg` : `${fmt(d0)} → ${fmt(d1)} kg (${dif > 0 ? '+' : ''}${fmt(dif)})`, W - MG, y + 29, `600 20px ${BA}`, dif > 0 ? C.sobe : dif < 0 ? C.desce : C.mut, 'right');
        y += 46;
        const vmx = Math.max(...linhas.map(l => l.v));
        linhas.forEach((l, i) => {
          if (i % 2 === 0) caixa(MG, y, CW, rh - 4, 10, C.fundo);
          const d = new Date(l.t), top1 = linhas.length > 1 && l.v === vmx;
          txt(`${DSEM[d.getDay()]} ${p2(d.getDate())}/${p2(d.getMonth() + 1)}`, cD, y + 28, `600 20px ${BA}`, C.tinta);
          txt(corta(l.ss.map(s => `${fmt(num(s.kg))}×${num(s.reps)}`).join('   '), fS, cMx - 150 - cS), cS, y + 28, fS, C.sec);
          txt(`${fmt(l.mx)} kg`, cMx, y + 28, `600 20px ${BA}`, C.tinta, 'right');
          if (top1) { g.fillStyle = C.acc; g.fillRect(cV - 128, y + 10, 5, rh - 24); }
          txt(`${fmt(l.v)} kg`, cV, y + 28, `${top1 ? 600 : 400} 20px ${BA}`, C.tinta, 'right');
          y += rh;
        });
        y += 30;
      });
    });
  }

  /* ---- cardio: um resumo numa linha ---- */
  if (r.cardio.length) {
    bloco(150, () => {
      titulo('Cardio', '');
      const it = [[String(r.cardio.length), r.cardio.length === 1 ? 'sessão' : 'sessões'], [String(r.cardioMin), 'minutos'], ...(r.cardioKm ? [[fmt(Math.round(r.cardioKm * 10) / 10), 'km']] : [])];
      const mods = [...new Set(r.cardio.map(l => l.nome).filter(Boolean))].slice(0, 3).join(', ');
      let x = MG;
      it.forEach(([v, l]) => { const w1 = txt(v, x, y + 52, `400 52px ${OS}`, C.tinta); txt(l, x + w1 + 10, y + 50, `500 20px ${BA}`, C.mut); x += w1 + 10 + larg(l, `500 20px ${BA}`) + 60; });
      if (mods) txt(corta(mods, `500 20px ${BA}`, W - MG - x), W - MG, y + 50, `500 20px ${BA}`, C.sec, 'right');
      y += 110;
    });
  }

  /* ---- comentário do treinador ---- */
  if (obs && obs.trim()) {
    manter = true; const L = quebra(obs.trim(), `400 27px ${BA}`, CW - 96), lh = 42; manter = false;
    bloco(80 + L.length * lh + 110, () => {
      titulo('Comentário do treinador', '');
      const h = L.length * lh + 56;
      caixa(MG, y, CW, h, 16, C.fundo); g.fillStyle = C.acc; g.fillRect(MG, y, 8, h);
      manter = true; L.forEach((l, j) => txt(l, MG + 48, y + 54 + j * lh, `400 27px ${BA}`, C.tinta)); manter = false;
      y += h + 14; txt(`— ${treinador}`, W - MG, y + 26, `500 23px ${BA}`, C.sec, 'right'); y += 50;
    });
  }

  /* ---- rodapé ---- */
  paginas.forEach((c, i) => {
    g = c.getContext('2d');
    g.fillStyle = C.linha; g.fillRect(MG, H - 100, CW, 2);
    txt('@workoutmantovani', MG, H - 56, `500 23px ${OS}`, C.tinta);
    txt(`Assessoria ${treinador}`, MG + larg('@workoutmantovani', `500 23px ${OS}`) + 20, H - 56, `400 20px ${BA}`, C.mut);
    txt(`${i + 1} / ${paginas.length}`, W - MG, H - 56, `500 20px ${BA}`, C.mut, 'right');
  });

  const jpgs = [];
  for (const c of paginas) {
    const b = await new Promise(res => c.toBlob(res, 'image/jpeg', 0.9));
    jpgs.push({ w: W, h: H, bytes: new Uint8Array(await b.arrayBuffer()) });
  }
  return { blob: montarPdf(jpgs, `${treino ? treino + ' - ' : ''}${tipoTxt} - ${aluno.nome || ''} - ${P.txt}`), paginas: paginas.length };
}

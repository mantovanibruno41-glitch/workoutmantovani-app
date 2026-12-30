// Mantovani Team · App de treino (aluno + treinador)
import { makeFace } from './face.js';
import { I } from './icones.js';
import { SUPABASE_URL, SUPABASE_ANON_KEY, NOME_TREINADOR } from './config.js';
import { GL } from './exercicios.js';
import { BMP } from './corpo.js';
import { makeExtras } from './extras.js';
import { makeMedidas } from './medidas.js';
import { makeChat } from './chat.js';
import { makeCardio } from './cardio.js';
import { periodos, periodoLivre, calcular, gerarPdf, sugerirRecado } from './relatorio.js';

/* ================= utilidades ================= */
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rid = () => Math.random().toString(36).slice(2, 10);
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }));
const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(n) ? n : 0; };
const fmt = n => (Math.round(n * 10) / 10).toLocaleString('pt-BR');
const clock = ms => { const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
const dur = ms => { const m = Math.max(1, Math.round(ms / 60000)); return m < 60 ? m + ' min' : Math.floor(m / 60) + 'h' + String(m % 60).padStart(2, '0'); };
const day0 = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const ago = t => { const d = Math.round((day0(Date.now()) - day0(t)) / 864e5); return d <= 0 ? 'hoje' : d === 1 ? 'ontem' : 'há ' + d + ' dias'; };
const dshort = t => new Date(t).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' });
const UP = n => String(n || '').toLocaleUpperCase('pt-BR');
/* nome para exibir: palavras digitadas em CAIXA ALTA (4+ letras) viram minúsculas e a frase começa com maiúscula; siglas curtas (MTS, W) ficam */
const U = UP; /* nomes de exercícios em letras maiúsculas */
const gk = n => String(n || '').trim().toLowerCase();
const norm = n => ' ' + String(n || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
const CHECK = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
const okUrl = u => typeof u === 'string' && /^https:\/\/[^\s"'<>]+$/.test(u);
const isVid = u => /\.(mp4|webm|mov)(\?|$)/i.test(u || '');
const genPass = () => { const a = 'abcdefghjkmnpqrstuvwxyz', d = '23456789'; let s = ''; for (let i = 0; i < 4; i++) s += a[Math.random() * a.length | 0]; for (let i = 0; i < 4; i++) s += d[Math.random() * d.length | 0]; return s; };
const weekStart = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };
const APP_URL = () => location.origin + location.pathname.replace(/index\.html$/, '');

const libCache = {};
function libGif(name) { const n = norm(name); if (n in libCache) return libCache[n]; let best = null, bl = 0; for (const [f, , al] of GL) for (const a of al) if (a.length > bl && n.includes(' ' + a)) { best = f; bl = a.length; } return (libCache[n] = best); }
/* biblioteca do treinador (tabela exercicios_lib): exercícios próprios e ajustes nos da biblioteca padrão */
let LIBX = [];
/* pelo nome exato: primeiro os exercícios próprios; depois os da biblioteca padrão que o treinador renomeou (ex.: "Glúteo na polia" → "Coice na polia") */
const libPorNome = name => { const n = norm(name); return LIBX.find(x => !x.base && norm(x.nome) === n) || LIBX.find(x => x.base && !x.excluido && norm(x.nome) === n) || null; };
const libBase = f => f ? LIBX.find(x => x.base === f) || null : null;
function libEntrada(name) { const c = libPorNome(name); if (c) return c; const f = libGif(name); return libBase(f) || (f ? { base: f } : null); }
/* a biblioteca é o modelo: se o exercício tem vídeo/GIF na biblioteca, ele vale em todas as fichas (mesmo as antigas) */
const baseExata = name => { const k = norm(name); const g = GL.find(([f, pt, al]) => norm(pt) === k || al.some(a => norm(a) === k)); return g ? g[0] : null; };
function gifSrc(ex) {
  if (!ex) return null; const c = libPorNome(ex.name); if (c && okUrl(c.midia)) return c.midia;
  const fb = (c && c.base) || baseExata(ex.name), ob = fb && libBase(fb); if (ob && okUrl(ob.midia)) return ob.midia;
  if (okUrl(ex.gif)) return ex.gif;
  const f = (c && c.base) || libGif(ex.name), o = libBase(f); if (o && okUrl(o.midia)) return o.midia; return f ? 'gifs/' + f + '.gif' : null;
}
/* troca o vídeo antigo pelo novo nas fichas de todos os alunos */
async function propagaMidia(velho, novo, nome) {
  if (ME.role !== 'treinador' || (!velho && !nome)) return 0; const k = nome ? gk(nome) : null; let n = 0;
  try {
    const rows = (await ok(sb.from('planos').select('aluno_id,dados'))) || [];
    for (const r of rows) {
      let mud = false; for (const p of (r.dados && r.dados.planos) || []) for (const e of p.ex || []) {
        if (!e.gif || e.gif === novo) continue; if ((velho && e.gif === velho) || (k && gk(e.name) === k)) { e.gif = novo || ''; mud = true; n++; }
      }
      if (mud) { await ok(sb.from('planos').update({ dados: r.dados, atualizado_em: new Date().toISOString() }).eq('aluno_id', r.aluno_id)); if (T.cur && T.cur.aluno && T.cur.aluno.id === r.aluno_id && !(ui.saving === 'Salvando…')) { T.cur.dados = r.dados; } }
    }
  } catch (e) { }
  return n;
}
/* vídeo novo enviado pela ficha vira o modelo da biblioteca para esse exercício */
async function libMidiaDe(name, url) {
  const own = libPorNome(name); let velho = null;
  try {
    if (own) { velho = own.midia; if (velho === url) return; const r = await ok(sb.from('exercicios_lib').update({ midia: url, atualizado_em: new Date().toISOString() }).eq('id', own.id).select().single()); LIBX = LIBX.filter(x => x.id !== r.id).concat([r]); }
    else { const f = baseExata(name); if (!f) return; const ob = libBase(f); velho = ob && ob.midia; if (velho === url) return;
      const r = ob ? await ok(sb.from('exercicios_lib').update({ midia: url, atualizado_em: new Date().toISOString() }).eq('id', ob.id).select().single()) : await ok(sb.from('exercicios_lib').insert({ base: f, nome: UP((GL.find(g => g[0] === f) || [])[1] || name), midia: url, oculto: false, atualizado_em: new Date().toISOString() }).select().single());
      LIBX = LIBX.filter(x => x.id !== r.id).concat([r]); }
    Object.keys(libCache).forEach(k => delete libCache[k]);
    await propagaMidia(velho, url, name);
  } catch (e) { }
}
async function loadLib() { try { LIBX = (await ok(sb.from('exercicios_lib').select('*'))) || []; } catch (e) { } }
/* exercício novo num treino entra sozinho no banco de exercícios do treinador, com o GIF que tiver */
const libPend = new Set(); let libSincT = 0;
/* já está no banco padrão com esse nome exato (nome ou apelido), ou num ajuste do treinador */
const libExato = k => GL.some(([f, pt, al]) => norm(pt) === k || al.some(a => norm(a) === k)) || LIBX.some(x => x.base && norm(x.nome) === k);
const agendaSinc = (ms = 1500) => { clearTimeout(libSincT); libSincT = setTimeout(sincLib, ms); };
/* o vídeo já é de outro exercício da biblioteca (sobrou na ficha depois de trocar o nome) */
const midiaDeOutro = (url, k) => LIBX.some(x => !x.excluido && x.midia === url && norm(x.nome) !== k);
const nomeIncompleto = k => { const t = k.trim(); return GL.some(([, pt, al]) => [pt, ...al].some(a => { const n = norm(a).trim(); return n.length > t.length && n.startsWith(t); })) || LIBX.some(x => { const n = norm(x.nome).trim(); return n.length > t.length && n.startsWith(t); }); };
/* ainda digitando o nome de um exercício ou com a lista de sugestões aberta */
const digitando = () => { const a = document.activeElement; return !!(a && a.dataset && a.dataset.pe === 'name') || [...document.querySelectorAll('.sug')].some(x => !x.hidden); };
async function sincLib() {
  if (ME.role !== 'treinador' || !T.cur || T.cur.loading) return;
  const novos = [];
  for (const p of T.cur.dados.planos || []) for (const e of p.ex || []) {
    const nm = String(e.name || '').trim(), k = norm(nm), meu = nm && libPorNome(nm);
    if (meu && !okUrl(meu.midia) && okUrl(e.gif) && !midiaDeOutro(e.gif, k) && !libPend.has('m:' + meu.id)) { libPend.add('m:' + meu.id); ok(sb.from('exercicios_lib').update({ midia: e.gif, atualizado_em: new Date().toISOString() }).eq('id', meu.id)).then(() => { meu.midia = e.gif; }).catch(() => libPend.delete('m:' + meu.id)); }
    if (nm.length < 4 || libPend.has(k) || meu || libExato(k) || AQUEC.some(a => k.includes(a))) continue;
    if (LIBX.some(x => (x.apelidos || '').split(',').some(a => a.trim() && norm(a) === k))) continue;
    if (digitando()) { agendaSinc(2500); return; }
    /* nome incompleto (começo de outro já conhecido), ex.: "Rema" enquanto digita "Remada…" */
    if (nomeIncompleto(k)) continue;
    libPend.add(k); const g = grupoDe(nm, e.g || '');
    novos.push({ nome: UP(nm), grupo: g !== 'Outros' ? g : null, grupo2: e.g2 && GRUPOS.includes(e.g2) && e.g2 !== g ? e.g2 : null, midia: okUrl(e.gif) && !midiaDeOutro(e.gif, k) ? e.gif : null, oculto: false, atualizado_em: new Date().toISOString() });
  }
  if (!novos.length) return;
  try {
    const r = await ok(sb.from('exercicios_lib').insert(novos).select()); LIBX = LIBX.concat(r || []); Object.keys(libCache).forEach(k => delete libCache[k]);
    toast(novos.length === 1 ? `“${novos[0].nome}” entrou no seu banco de exercícios` : `${novos.length} exercícios novos entraram no seu banco`);
    if (ui.view === 'biblio') render();
  } catch (e) { novos.forEach(n => libPend.delete(norm(n.nome))); }
}

const METHODS_BASE = [['normal', 'Normal', 'Série convencional'], ['aquec', 'Aquecimento', 'Série leve de preparação'], ['reconh', 'Reconhecimento', 'Teste da carga antes das válidas'], ['drop', 'Drop-set', 'Reduza a carga e siga sem descanso'], ['rest', 'Rest-pause', 'Pausa de 10–20s e mais reps'], ['biset', 'Bi-set', 'Emende com o próximo exercício'], ['cluster', 'Cluster', 'Mini pausas dentro da série'], ['falha', 'Até a falha', 'Reps até a falha concêntrica'], ['negativa', 'Negativa', 'Excêntrica lenta, 3–5s'], ['isometria', 'Isometria', 'Pausa segurando na contração'], ['parcial', 'Parciais', 'Reps parciais no fim da série'], ['outro', 'Outro', 'Escreva o método no detalhe']];
/* métodos criados pelo treinador (tabela metodos_lib): entram na lista antes de "Outro" */
let MX = [], METHODS = METHODS_BASE.slice();
const mxBase = id => MX.find(x => x.base === id);
function aplicaMetodos() { const ed = m => { const o = mxBase(m[0]); return o ? [m[0], o.nome || m[1], o.descricao != null ? o.descricao : m[2]] : m; }; const outro = METHODS_BASE.find(m => m[0] === 'outro'); METHODS = METHODS_BASE.filter(m => m[0] !== 'outro').map(ed).concat(MX.filter(x => !x.base).sort((a, b) => a.nome.localeCompare(b.nome, 'pt')).map(x => ['c_' + x.id, x.nome, x.descricao || '']), [ed(outro)]); }
async function loadMetodos() { try { MX = (await ok(sb.from('metodos_lib').select('*'))) || []; } catch (e) { } aplicaMetodos(); }
const mNome = s => METHODS.some(m => m[0] === s.m) ? mName(s.m) : (s.mn || mName(s.m));
const mName = id => (METHODS.find(m => m[0] === id) || [0, String(id || '').startsWith('c_') ? 'Método' : ''])[1];

/* ---------- volume semanal por grupo muscular ---------- */
const GMAP={"supino-inclinado-barra": "Peito", "supino-declinado-halter": "Peito", "supino-pegada-neutra": "Peito", "supino-inclinado-neutro": "Peito", "crucifixo-declinado": "Peito", "pullover": "Peito", "flexao-pes-elevados": "Peito", "desenvolvimento-maquina": "Ombros", "desenvolvimento-smith": "Ombros", "elevacao-frontal-anilha": "Ombros", "elevacao-frontal-polia": "Ombros", "elevacao-lateral-unilateral": "Ombros", "crucifixo-invertido-maquina": "Ombros", "crucifixo-invertido-polia": "Ombros", "remada-alta-polia": "Ombros", "encolhimento-halter": "Trapézio", "triceps-supinado": "Tríceps", "triceps-barra-v": "Tríceps", "triceps-testa-halter": "Tríceps", "triceps-frances-unilateral": "Tríceps", "rosca-inversa": "Antebraço", "rosca-barra-w": "Bíceps", "rosca-martelo-corda": "Bíceps", "rosca-spider": "Bíceps", "rosca-scott-martelo": "Bíceps", "rosca-punho": "Antebraço", "barra-fixa-supinada": "Costas", "remada-invertida": "Costas", "remada-curvada-halteres": "Costas", "good-morning": "Posteriores", "agachamento-frontal": "Quadríceps", "agachamento-halteres": "Quadríceps", "agachamento-peso-corporal": "Quadríceps", "avanco-caminhando": "Quadríceps", "afundo-halteres": "Quadríceps", "agachamento-split": "Quadríceps", "subida-banco": "Quadríceps", "flexora-em-pe": "Posteriores", "terra-sumo": "Posteriores", "gluteo-quatro-apoios": "Glúteos", "aducao-polia": "Adutores", "panturrilha-smith": "Panturrilha", "panturrilha-halter": "Panturrilha", "abdominal-obliquo": "Abdômen", "abdominal-infra": "Abdômen", "giro-russo": "Abdômen", "abdominal-bicicleta": "Abdômen", "roda-abdominal": "Abdômen", "elevacao-pernas-barra": "Abdômen", "escalador": "Abdômen", "abdominal-canivete": "Abdômen", "prancha-lateral": "Abdômen", "caminhada-fazendeiro": "Antebraço", "kettlebell-swing": "Glúteos", "pular-corda": "Outros", "salto-caixa": "Quadríceps", "agachamento-salto": "Quadríceps", "supino-inclinado-halter": "Peito", "supino-declinado": "Peito", "supino-halter": "Peito", "supino-fechado": "Tríceps", "supino-maquina": "Peito", "supino-reto": "Peito", "crucifixo-inclinado": "Peito", "crossover": "Peito", "crucifixo-maquina": "Peito", "crucifixo": "Peito", "flexao": "Peito", "paralelas": "Peito", "arnold": "Ombros", "desenvolvimento-barra": "Ombros", "desenvolvimento": "Ombros", "elevacao-frontal": "Ombros", "elevacao-lateral": "Ombros", "crucifixo-invertido": "Ombros", "face-pull": "Ombros", "remada-alta": "Ombros", "encolhimento": "Trapézio", "triceps-corda": "Tríceps", "triceps-frances": "Tríceps", "triceps-testa": "Tríceps", "triceps-coice": "Tríceps", "triceps-banco": "Tríceps", "triceps-polia": "Tríceps", "puxada-supinada": "Costas", "puxada-triangulo": "Costas", "pulldown": "Costas", "puxada": "Costas", "barra-fixa": "Costas", "remada-unilateral": "Costas", "remada-baixa": "Costas", "remada-cavalinho": "Costas", "remada-curvada": "Costas", "levantamento-terra": "Lombar", "hiperextensao": "Lombar", "rosca-martelo": "Bíceps", "rosca-scott": "Bíceps", "rosca-concentrada": "Bíceps", "rosca-inclinada": "Bíceps", "rosca-alternada": "Bíceps", "rosca-polia": "Bíceps", "rosca-direta": "Bíceps", "agachamento-hack": "Quadríceps", "agachamento-bulgaro": "Quadríceps", "agachamento-goblet": "Quadríceps", "agachamento-sumo": "Quadríceps", "agachamento-smith": "Quadríceps", "agachamento": "Quadríceps", "leg-press": "Quadríceps", "afundo": "Quadríceps", "cadeira-extensora": "Quadríceps", "mesa-flexora": "Posteriores", "cadeira-flexora": "Posteriores", "stiff": "Posteriores", "rdl": "Posteriores", "elevacao-pelvica": "Glúteos", "ponte-gluteo": "Glúteos", "gluteo-cabo": "Glúteos", "cadeira-abdutora": "Abdutores", "cadeira-adutora": "Adutores", "panturrilha-sentado": "Panturrilha", "panturrilha-leg": "Panturrilha", "panturrilha": "Panturrilha", "abdominal-polia": "Abdômen", "elevacao-pernas": "Abdômen", "prancha": "Abdômen", "abdominal": "Abdômen", "supino-articulado": "Peito", "supino-inclinado-smith": "Peito", "supino-inclinado-articulado": "Peito", "crucifixo-polia-baixa": "Peito", "elevacao-lateral-polia": "Ombros", "remada-articulada": "Costas", "remada-supinada": "Costas", "triceps-unilateral": "Tríceps"};
const GRUPOS=['Peito','Costas','Ombros','Trapézio','Bíceps','Tríceps','Antebraço','Quadríceps','Posteriores','Glúteos','Adutores','Abdutores','Panturrilha','Abdômen','Lombar','Outros'];
const GKW=[['peit','Peito'],['supino','Peito'],['crucifixo','Peito'],['costa','Costas'],['dorsal','Costas'],['remada','Costas'],['puxada','Costas'],['ombro','Ombros'],['deltoid','Ombros'],['desenvolvimento','Ombros'],['trapezio','Trapézio'],['tricep','Tríceps'],['bicep','Bíceps'],['rosca','Bíceps'],['antebraco','Antebraço'],['punho','Antebraço'],['quadricep','Quadríceps'],['agachamento','Quadríceps'],['extensora','Quadríceps'],['posterior','Posteriores'],['flexora','Posteriores'],['stiff','Posteriores'],['banco romano','Posteriores'],['extensao de quadril','Posteriores'],['good morning','Posteriores'],['levantamento terra','Posteriores'],['glute','Glúteos'],['pelvica','Glúteos'],['abdut','Abdutores'],['adut','Adutores'],['pantur','Panturrilha'],['gemeo','Panturrilha'],['abdom','Abdômen'],['prancha','Abdômen'],['lombar','Lombar']];
function grupoDe(name,g){if(g&&GRUPOS.includes(g))return g;const c=libEntrada(name);if(c&&c.grupo&&GRUPOS.includes(c.grupo))return c.grupo;const f=(c&&c.base)||libGif(name);if(f&&GMAP[f])return GMAP[f];const n=norm(name);for(const[k,v]of GKW)if(n.includes(k))return v;return 'Outros'}
const AQUEC=['aquec','reconh'];
/* grupos de um exercício: os da biblioteca valem (o mesmo exercício conta igual em todas as fichas e no histórico); sem cadastro na biblioteca, vale o que está na ficha */
function gruposLib(name){const le=libEntrada(name);if(!le||!le.grupo||!GRUPOS.includes(le.grupo))return null;const b=le.grupo2&&GRUPOS.includes(le.grupo2)&&le.grupo2!==le.grupo?le.grupo2:null;return b?[le.grupo,b]:[le.grupo]}
function gruposDe(e){const L=gruposLib(e.name);if(L)return L;const a=grupoDe(e.name,e.g),b=e.g2&&GRUPOS.includes(e.g2)&&e.g2!==a?e.g2:null;return b?[a,b]:[a]}
const g2Opts=(cur,excl)=>`<option value=""${!cur?' selected':''}>Nenhum</option>`+GRUPOS.filter(g=>g!=='Outros').map(g=>`<option${g===cur?' selected':''}>${g}</option>`).join('');
// grupos de um exercício já feito: o que foi ajustado na edição da sessão vale; senão, segue o que está na ficha atual
function gruposSessao(e,pm){if(e.gEdit)return gruposDe({name:'',g:e.g,g2:e.g2});const p=pm&&pm.get(gk(e.name));if(!p)return gruposDe(e);return gruposDe({name:e.name,g:p.g||'',g2:p.g2||''})}
function volGrupos(hist,plans){const ws=weekStart(),m={},pm=new Map();(plans||[]).forEach(p=>(p.ex||[]).forEach(x=>{if(x.name)pm.set(gk(x.name),x)}));hist.filter(h=>h.start>=ws).forEach(h=>h.ex.forEach(e=>{const sets=e.sets.filter(s=>!AQUEC.includes(s.m));if(!sets.length)return;gruposSessao(e,pm).forEach(g=>{const o=m[g]=m[g]||{s:0,r:0,v:0};sets.forEach(s=>{o.s++;o.r+=num(s.reps);o.v+=num(s.kg)*num(s.reps)})})}));return Object.entries(m).sort((a,b)=>b[1].s-a[1].s||b[1].v-a[1].v)}
// meta da semana = séries prescritas × vezes que cada treino entra na semana.
// Base: quantas vezes o treino cabe inteiro na frequência (5 treinos/4 fichas → 1x cada); se o aluno repetir o treino na semana, a meta acompanha.
function metaGrupos(plans,meta,hist){const m={};const P=(plans||[]).filter(p=>p.ex&&p.ex.length);if(!P.length)return m;const f=(meta||4)/P.length,base=f>=1?Math.floor(f):f,ws=weekStart(),H=(hist||[]).filter(h=>h.start>=ws);P.forEach(p=>{const feitas=H.filter(h=>(h.planId&&h.planId===p.id)||(!h.planId&&h.name===p.name)).length,vz=Math.max(base,feitas);p.ex.forEach(e=>{if(!String(e.name||'').trim())return;const n=spOf(e).filter(x=>!AQUEC.includes(x.m)).length;if(!n)return;gruposDe(e).forEach(g=>{m[g]=(m[g]||0)+n*vz})})});Object.keys(m).forEach(k=>m[k]=Math.round(m[k]));return m}
function metaData(hist,plans,meta){
 const done=Object.fromEntries(volGrupos(hist,plans)),alvo=metaGrupos(plans,meta,hist);
 const gs=[...new Set([...Object.keys(alvo),...Object.keys(done)])].sort((a,b)=>{const ra=alvo[a]?Math.min(1,((done[a]||{}).s||0)/alvo[a]):-1,rb=alvo[b]?Math.min(1,((done[b]||{}).s||0)/alvo[b]):-1;return rb-ra||(alvo[b]||0)-(alvo[a]||0)});
 const tA=Object.values(alvo).reduce((a,b)=>a+b,0),tD=Object.keys(alvo).reduce((a,g)=>a+Math.min(alvo[g],(done[g]||{s:0}).s),0),pct=tA?Math.min(100,Math.round(tD/tA*100)):0;
 const okN=gs.filter(g=>alvo[g]&&(done[g]||{s:0}).s>=alvo[g]).length,nA=gs.filter(g=>alvo[g]).length;
 return{done,alvo,gs,tA,tD,pct,okN,nA};
}
function ring(pct,big,cap){const r=44,c=2*Math.PI*r,o=c*(1-Math.min(100,pct)/100);return `<div class="ring" role="img" aria-label="${esc(big)} ${esc(cap)}"><svg viewBox="0 0 96 96"><circle cx="48" cy="48" r="${r}" fill="none" stroke="rgba(237,237,237,.08)" stroke-width="4"/><circle cx="48" cy="48" r="${r}" fill="none" stroke="#ffde00" stroke-width="4" stroke-linecap="round" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${o.toFixed(2)}" style="--c:${c.toFixed(2)}"/></svg><div><b data-conta>${esc(big)}</b><span>${esc(cap)}</span></div></div>`}
function volCard(hist,plans,meta,quem){
 const{done,alvo,gs,tA,tD,okN,nA}=metaData(hist,plans,meta);
 const head=`<div class="sec"><h2>Meta de séries</h2>${gs.length?`<span class="muted sm" style="margin:0">${okN} de ${nA} grupos</span>`:''}</div>`;
 if(!gs.length)return head+`<div class="card"><p class="muted" style="margin:0">Quando os treinos forem publicados, a meta de séries por grupo muscular aparece aqui.</p></div>`;
 const tg=`<div class="seg vg-sw" role="group" aria-label="Visualização">${[['lista','Lista'],['mapa','Mapa do corpo']].map(([k,l])=>`<button class="${ui.vgm===k?'on':''}" data-act="vgModo" data-v="${k}" aria-pressed="${ui.vgm===k}">${l}</button>`).join('')}</div>`;
 if(quem&&quem.carrega)bmCarregaAnam();
 if(ui.vgm==='mapa'){return head+tg+`<div class="card vg-map">${mapaCorpo(done,alvo,quem)}</div><p class="note">Toque numa região para ver as séries da semana. A cor fica mais forte conforme o grupo se aproxima da meta.</p>`;}
 return head+tg+`<div class="card vg">${gs.map(g=>{const o=done[g]||{s:0,r:0,v:0},a=alvo[g]||0,ok=a&&o.s>=a,w=a?Math.min(100,o.s/a*100):0;return `<div class="vg-r${ok?' hit':''}${a?'':' extra'}"><div class="nm">${musculoSvg(g,quem)}<span>${esc(g)}</span></div><div class="vl">${o.s}${a?`<small> / ${a}</small>`:'<small> fora da ficha</small>'}</div><div class="bar"><i style="width:${w}%"></i></div></div>`}).join('')}</div>
 <p class="note">A meta soma as séries prescritas em cada treino da semana. Se um treino for repetido, ele conta de novo. Aquecimento e reconhecimento ficam de fora. A semana começa na segunda.</p>`}
const grupoOpts=(name,cur)=>`<option value=""${!cur?' selected':''}>${esc(grupoDe(name,''))} (auto)</option>`+GRUPOS.map(g=>`<option${g===cur?' selected':''}>${g}</option>`).join('');

const calmo = matchMedia('(prefers-reduced-motion: reduce)');
function toast(msg) { document.querySelectorAll('.toast').forEach(o => o.remove()); const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.classList.add('out'), 3000); setTimeout(() => t.remove(), 3260); }
/* folha: entra deslizando de baixo, sai do mesmo jeito; arrastar para baixo fecha */
let sheetT = 0;
function sheet(h) { clearTimeout(sheetT); const s = $('#sheet'), p = s.querySelector('.panel'); s.classList.remove('closing'); p.style.transform = ''; $('#sheetC').innerHTML = h; if (s.hidden) { s.hidden = false; p.scrollTop = 0; } }
function closeSheet() {
  const s = $('#sheet'); if (s.hidden || s.classList.contains('closing')) return;
  const fim = () => { s.hidden = true; s.classList.remove('closing'); s.querySelector('.panel').style.transform = ''; $('#sheetC').innerHTML = ''; };
  if (calmo.matches) return fim();
  s.classList.add('closing'); sheetT = setTimeout(fim, 220);
}
/* leitor de tela e teclado: com a folha aberta, o fundo fica inerte; ao fechar, o foco volta de onde saiu */
(function focoDaFolha() {
  const s = $('#sheet'), p = s.querySelector('.panel'); let de = null, aberta = !s.hidden; p.tabIndex = -1;
  const nome = () => { const h = p.querySelector('h1,h2,h3'); if (h) p.setAttribute('aria-label', h.textContent.trim()); else p.removeAttribute('aria-label'); };
  document.addEventListener('focusin', e => { if (s.hidden && e.target !== document.body) de = e.target; });
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button'); if (s.hidden && b) de = b; }, true);
  new MutationObserver(() => {
    if (!s.hidden) nome();
    if (aberta === !s.hidden) return; aberta = !s.hidden;
    ['#tela', '#main', '#tabs', '#side', '#rest'].forEach(q => { const x = $(q); if (x) x.inert = aberta; });
    if (aberta) { if (!s.contains(document.activeElement)) soltaTeclado(); if (!s.contains(document.activeElement)) p.focus({ preventScroll: true }); }
    else if (de && de.isConnected && !de.matches(CAMPO_TEXTO) && (document.activeElement === document.body || s.contains(document.activeElement))) de.focus({ preventScroll: true });
  }).observe(s, { attributes: true, attributeFilter: ['hidden'], childList: true, subtree: true });
})();
(function arrastaFolha() {
  const s = $('#sheet'), p = s.querySelector('.panel'), sc = s.querySelector('.scrim'); let g = null;
  p.addEventListener('touchstart', e => { if (e.touches.length !== 1 || e.target.closest('input,textarea,select,.sug,.pk-l')) { g = null; return; } g = { y: e.touches[0].clientY, t: Date.now(), dy: 0, on: false }; }, { passive: true });
  p.addEventListener('touchmove', e => {
    if (!g) return; const dy = e.touches[0].clientY - g.y;
    if (!g.on) { if (dy > 6 && p.scrollTop <= 0) { g.on = true; g.y += dy; p.style.transition = 'none'; } else if (Math.abs(dy) > 6) { g = null; return; } else return; }
    e.preventDefault(); g.dy = Math.max(0, e.touches[0].clientY - g.y); p.style.transform = `translateY(${g.dy}px)`; sc.style.opacity = String(Math.max(.3, 1 - g.dy / 480));
  }, { passive: false });
  const solta = () => { if (!g) return; const d = g; g = null; if (!d.on) return; const v = d.dy / Math.max(1, Date.now() - d.t); p.style.transition = ''; sc.style.opacity = ''; if (d.dy > 110 || v > .7) closeSheet(); else p.style.transform = ''; };
  p.addEventListener('touchend', solta); p.addEventListener('touchcancel', solta);
})();
/* números que mudam a cada segundo: cada dígito com largura fixa (a Oswald não tem algarismos tabulares) */
const pl = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const tnum = s => esc(s).replace(/\d/g, d => `<i class="dg">${d}</i>`);
function setTn(el, s) { if (el.classList.contains('tn')) el.innerHTML = tnum(s); else el.textContent = s; }
const errMsg = e => { const m = (e && (e.message || e.error_description)) || String(e); if (/invalid login/i.test(m)) return 'E-mail ou senha incorretos.'; if (/row-level security|violates row|permission denied|JWT/i.test(m)) return 'sem permissão para esta conta. Saia e entre de novo com o login de treinador.'; if (/already registered|already been registered/i.test(m)) return 'Esse e-mail já tem uma conta.'; if (/fetch|network/i.test(m)) return 'Sem conexão com a internet.'; if (/password.*(6|short)/i.test(m)) return 'A senha precisa ter pelo menos 6 caracteres.'; return m; };

/* ================= Supabase ================= */
/* cópia da abertura, para repetir quando o app volta do segundo plano */
const abMolde = document.getElementById('abertura')?.cloneNode(true);
/* antes de baixar a biblioteca do Supabase: quem já está logado vê o contorno da tela em vez da abertura */
{ const sk = esqueleto(), m = document.getElementById('main'); if (sk && m && m.querySelector('.splash')) m.innerHTML = sk; }
const configured = !/COLE_AQUI/.test(SUPABASE_URL + SUPABASE_ANON_KEY);
let sb = null, createClientFn = null;
if (configured) {
  try {
    ({ createClient: createClientFn } = await import(window.SUPA_LIB || 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/+esm'));
    sb = createClientFn(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true, experimental: { passkey: true } } });
  } catch (e) { sb = null; }
}
const byName = (a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'pt', { numeric: true, sensitivity: 'base' });
const ok = async p => { const { data, error } = await p; if (error) throw error; return data; };

/* ================= estado ================= */
const ME = { user: null, role: null, aluno: null, treinador: null };
let S = { plans: [], goal: 4, notes: {}, history: [], active: null };     // aluno
const T = { alunos: [], res: {}, cur: null };                              // treinador
const ui = { view: 'loading', hm: 'prog', exSel: null, pts: [], open: {}, atab: 'treinos', aid: null, pid: null, saving: '', cmp: {}, nova: null, anamDraft: {}, anamEdit: false, anamVer: null, ftab: 'fotos', md: null };
try { ui.foco = !!localStorage.getItem('mt:foco'); localStorage.removeItem('mt:vgm'); } catch (e) { }
ui.vgm = 'lista'; /* Meta de séries abre sempre na Lista; o mapa vale só enquanto a tela está aberta */
const CD = makeCardio({ esc, num, fmt, sb, ok, toast, sheet, closeSheet, ui, uuid, S: () => S, T: () => T, aluno: () => ME.aluno, savePlanos: () => savePlanos(), render: () => render(), keepRender: () => keepRender() });
const CH = makeChat({ esc, sb, ok, toast, sheet, closeSheet, uuid, ui, uid: () => ME.user && ME.user.id, role: () => ME.role, aluno: () => ME.aluno, nomeAluno: id => ((T.alunos.find(a => a.id === id) || {}).nome) || (ME.aluno && ME.aluno.id === id ? ME.aluno.nome : ''), render: () => render(), rerenderChat: () => { if (['chat', 'duvidas'].includes(ui.view)) render(); else keepRender(); }, openAluno: id => openAluno(id) });
const X = makeExtras({ esc, num, fmt, sb, ok, toast, sheet, closeSheet, keepRender: () => keepRender(), render: () => render(), uuid, ui, S: () => S, aluno: () => ME.aluno, evoSeg: a => evoSeg(a), fotoSeg: () => fotoSeg() });
const M = makeMedidas({ esc, num, fmt, sb, ok, toast, sheet, closeSheet, keepRender: () => keepRender(), render: () => render(), ui, cur: () => T.cur, loadAnam: id => X.loadAnam(id) });
const FC = makeFace({ sb, url: SUPABASE_URL, key: SUPABASE_ANON_KEY, esc, sheet, closeSheet, toast, errMsg, enter: u => enter(u), ui, me: () => ME });
let rest = null, ac = null, pending = [];
let notasPend = {}; /* anotações de exercício ainda não confirmadas pelo servidor: { exercício: nota | null } */
const enviando = new Set(); /* treinos finalizados que ainda estão a caminho do servidor */

const LK = () => 'mt:' + (ME.user ? ME.user.id : 'x') + (ME.presencial && ME.aluno ? ':p:' + ME.aluno.id : '');
function readLocal() { try { return JSON.parse(localStorage.getItem(LK())) || {}; } catch (e) { return {}; } }
function writeLocal() { try { localStorage.setItem(LK(), JSON.stringify({ active: S.active, notes: S.notes, pending, np: notasPend })); } catch (e) { } }

/* ================= sessão / papéis ================= */
async function boot() {
  if (!configured) { ui.view = 'config'; return render(); }
  if (!navigator.onLine && useSnap()) return;
  if (!sb) { if (useSnap()) return; ui.view = 'login'; ui.err = 'Sem conexão com a internet. Confira o sinal e abra o app de novo.'; return render(); }
  try {
    const { data } = await sb.auth.getSession();
    if (!data.session) { if (!navigator.onLine && useSnap()) return; ui.view = 'login'; try { ui.temTreinador = await ok(sb.rpc('tem_treinador')); } catch (e) { } return render(); }
    await enter(data.session.user); ui.offline = false; abrirDeLink(); try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) { }
  } catch (e) { if (useSnap()) return; ui.view = 'login'; ui.err = errMsg(e); render(); }
}
/* ---------- sem internet: última cópia dos treinos guardada no aparelho ---------- */
function saveSnap() { try { if (ME.role !== 'aluno' || ME.presencial) return; localStorage.setItem('mt:snap', JSON.stringify({ user: { id: ME.user.id, email: ME.user.email }, aluno: ME.aluno, plans: S.plans, goal: S.goal, cardio: S.cardio, lib: LIBX, mx: MX, history: S.history.slice(0, 80), notes: S.notes, ts: Date.now() })); } catch (e) { } }
function useSnap() {
  try {
    const s = JSON.parse(localStorage.getItem('mt:snap') || 'null'); if (!s || !s.aluno || !s.user) return false;
    ME.user = s.user; ME.role = 'aluno'; ME.aluno = s.aluno; const local = readLocal();
    LIBX = s.lib || []; MX = s.mx || []; aplicaMetodos(); S.plans = s.plans || []; S.goal = s.goal || 4; S.cardio = s.cardio || null; S.cardioLogs = []; notasPend = { ...(local.np || {}) }; S.notes = aplicaNotas(local.notes || s.notes || {}); S.active = local.active || null;
    pending = Array.isArray(local.pending) ? local.pending : [];
    const ids = new Set((s.history || []).map(h => h.id));
    S.history = pending.filter(p => !ids.has(p.id)).map(rowToHist).concat(s.history || []).sort((x, y) => y.start - x.start);
    S.anam = null; S.fotos = undefined; ui.offline = true; ui.view = 'home'; render(); return true;
  } catch (e) { return false; }
}
function guardarGifs() {
  try { if (!('caches' in window)) return; const urls = [...new Set(S.plans.flatMap(p => p.ex.map(e => gifSrc(e))).filter(u => u && !/^https?:/.test(u)))];
    caches.open('mt-media').then(c => Promise.all(urls.map(u => c.match(u).then(h => h || c.add(u).catch(() => { }))))); } catch (e) { }
}
function abrirDeLink(h) {
  h = h || location.hash; if (!h) return;
  if (h.startsWith('#hist')) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { } if (ME.role === 'aluno') A.tab({ v: 'hist' }); return; }
  if (h.startsWith('#treino')) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { } if (ME.role === 'aluno') A.tab({ v: 'workout' }); return; }
  if (h.startsWith('#sessao')) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { } const id = h.split(':')[1]; if (ME.role === 'treinador' && id && T.alunos.some(a => a.id === id)) openAluno(id, 'hist'); return; }
  if (!h.startsWith('#duvidas')) return;
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { }
  if (ME.role === 'aluno') A.tab({ v: 'duvidas' });
  else if (ME.role === 'treinador') { const id = h.split(':')[1]; if (id && T.alunos.some(a => a.id === id)) CH.actions.chatAbrir({ id }); else CH.actions.abrirInbox(); }
}
try {
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost') && !window.SUPA_LIB) {
    const tinhaSW = !!navigator.serviceWorker.controller; let recarregou = false;
    /* versão nova publicada: recarrega uma vez para já usar o código novo (o treino em andamento fica salvo) */
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!tinhaSW || recarregou) return;
      const vai = () => { if (document.body.classList.contains('kb') || !$('#sheet').hidden || rest) return setTimeout(vai, 2000); recarregou = true; location.reload(); };
      vai();
    });
    navigator.serviceWorker.register('sw.js').then(r => { document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') r.update().catch(() => { }); }); }).catch(() => { });
    navigator.serviceWorker.addEventListener('message', ev => { if (ev.data && ev.data.abrir) abrirDeLink(new URL(ev.data.abrir).hash); });
  }
} catch (e) { }
async function enter(user) {
  ME.user = user; ME.role = null; ME.aluno = null; ME.treinador = null;
  await Promise.all([loadLib(), loadMetodos()]);
  const tr = await ok(sb.from('treinadores').select('user_id,nome').eq('user_id', user.id).maybeSingle());
  if (tr) { try { localStorage.setItem('mt:papel', 'treinador'); } catch (e) { } ME.role = 'treinador'; ME.treinador = tr; await loadAlunos(); ui.view = 'alunos'; CH.start(); return render(); }
  const al = await ok(sb.from('alunos').select('*').eq('user_id', user.id).maybeSingle());
  if (al) { try { localStorage.setItem('mt:papel', 'aluno'); } catch (e) { }
    ME.role = 'aluno'; ME.aluno = al;
    if (!al.ativo) { ui.view = 'pausado'; return render(); }
    if (al.trocar_senha) { ui.view = 'senha'; return render(); }
    await loadAluno(); ui.view = 'home'; CH.start(); ouvePlano(); return render();
  }
  const temTr = await ok(sb.rpc('tem_treinador'));
  ui.view = temTr ? 'semacesso' : 'virar'; render();
}

/* ================= sincronização entre aparelhos =================
   Ficha (planos) e treinos registrados (sessoes) chegam em tempo real e são conferidos ao voltar
   para o app. Vale para o aluno (o que o treinador mudou) e para o treinador (o que mudou em outro
   aparelho ou o que o aluno registrou). Metas da semana, volume e gráficos são recalculados. */
let syncCh = null, planoJson = '', sessJson = '', syncT = 0, syncAid = null, escritaLocal = 0;
const planoChave = d => JSON.stringify([((d && d.planos) || []).slice().sort(byName), (d && d.meta) || 4, (d && d.cardio) || null]);
const sessChave = rows => JSON.stringify((rows || []).map(r => [r.id, r.nome, r.inicio, r.fim, r.exercicios]));
function aplicaQuandoLivre(fn) { if (document.body.classList.contains('kb') || !$('#sheet').hidden) return setTimeout(() => aplicaQuandoLivre(fn), 1500); fn(); }
async function recarrega() {
  if (!navigator.onLine || window.SUPA_LIB && !window.__syncDemo) return;
  if (ME.role === 'aluno' && ME.aluno) {
    try {
      const [pl, ses] = await Promise.all([
        ok(sb.from('planos').select('dados').eq('aluno_id', ME.aluno.id).maybeSingle()),
        ok(sb.from('sessoes').select('*').eq('aluno_id', ME.aluno.id).order('inicio', { ascending: false }).limit(300))
      ]);
      const d = (pl && pl.dados) || {}, jp = planoChave(d), js = sessChave(ses);
      if (!planoJson) planoJson = planoChave({ planos: S.plans, meta: S.goal, cardio: S.cardio });
      const mudouP = jp !== planoJson, mudouS = sessJson && js !== sessJson; planoJson = jp; sessJson = js;
      if (!mudouP && !mudouS) return;
      if (mudouP) { S.plans = (d.planos || []).slice().sort(byName); S.goal = d.meta || 4; S.cardio = d.cardio || null; }
      if (mudouS) { const ids = new Set(ses.map(r => r.id)); S.history = pending.filter(p => !ids.has(p.id)).map(rowToHist).concat(ses.map(rowToHist)).sort((x, y) => y.start - x.start); }
      saveSnap();
      const meu = !mudouP && Date.now() - escritaLocal < 15000; /* mudança feita neste aparelho: atualiza sem aviso */
      aplicaQuandoLivre(() => { keepRender(); if (!meu) toast(mudouP ? 'Seu treinador atualizou seu treino.' : 'Seu treinador ajustou um treino registrado.'); });
    } catch (e) { }
    return;
  }
  if (ME.role === 'treinador' && T.cur && !T.cur.loading) {
    const c = T.cur, id = c.aluno.id;
    try {
      const [pl, ses] = await Promise.all([
        ok(sb.from('planos').select('dados').eq('aluno_id', id).maybeSingle()),
        ok(sb.from('sessoes').select('*').eq('aluno_id', id).order('inicio', { ascending: false }).limit(300))
      ]);
      if (T.cur !== c) return;
      const js = sessChave(ses), mudouS = js !== c.sessJson; c.sessJson = js;
      /* a ficha só é trocada se não houver edição sua esperando para salvar */
      const livre = !plT || ui.saving !== 'Salvando…', jp = planoChave(pl && pl.dados), mudouP = livre && pl && pl.dados && jp !== planoChave(c.dados);
      if (mudouS) c.hist = (ses || []).map(rowToHist);
      if (mudouP) { c.dados = pl.dados; if (!Array.isArray(c.dados.planos)) c.dados.planos = []; c.dados.planos.sort(byName); }
      if (mudouS || mudouP) aplicaQuandoLivre(() => { if (T.cur === c) keepRender(); });
    } catch (e) { }
  }
}
function ouveSync() {
  if (window.SUPA_LIB) return;
  const aid = ME.role === 'aluno' ? ME.aluno && ME.aluno.id : T.cur && T.cur.aluno.id;
  if (!aid || aid === syncAid) return; syncAid = aid;
  try { if (syncCh) sb.removeChannel(syncCh); } catch (e) { }
  const bate = () => { clearTimeout(syncT); syncT = setTimeout(recarrega, 700); };
  syncCh = sb.channel('sync-' + aid)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'planos', filter: 'aluno_id=eq.' + aid }, bate)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'sessoes', filter: 'aluno_id=eq.' + aid }, bate)
    .subscribe();
}
const ouvePlano = () => ouveSync();
function paraSync() {
  clearTimeout(syncT); try { if (syncCh) sb.removeChannel(syncCh); } catch (e) { }
  syncCh = null; syncAid = null; planoJson = ''; sessJson = '';
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') recarrega(); });

/* ================= aluno: dados ================= */
const rowToHist = r => ({ id: r.id, planId: r.plano_id, name: r.nome, start: Date.parse(r.inicio), end: Date.parse(r.fim), ex: r.exercicios || [], prs: r.recordes || 0, rpe: r.rpe || null, sono: r.sono || null });
async function loadAluno() {
  const a = ME.aluno, local = readLocal();
  const [pl, est, ses] = await Promise.all([
    ok(sb.from('planos').select('dados').eq('aluno_id', a.id).maybeSingle()),
    ok(sb.from('aluno_estado').select('notas,ativo,prefs').eq('aluno_id', a.id).maybeSingle()),
    ok(sb.from('sessoes').select('*').eq('aluno_id', a.id).order('inicio', { ascending: false }).limit(300))
  ]);
  planoJson = planoChave((pl && pl.dados) || {}); sessJson = sessChave(ses);
  S.plans = ((pl && pl.dados && pl.dados.planos) || []).slice().sort(byName); S.goal = (pl && pl.dados && pl.dados.meta) || 4; S.cardio = (pl && pl.dados && pl.dados.cardio) || null; S.cardioLogs = undefined; if (S.cardio) CD.loadLogs(a.id).then(l => { S.cardioLogs = l; if (['home', 'cardio'].includes(ui.view)) keepRender(); }).catch(() => { S.cardioLogs = []; });
  notasPend = { ...(local.np || {}) };
  /* antes desta versão o modo presencial guardava as notas só neste aparelho: recupera o que o servidor não tem */
  if (ME.presencial && local.notes && !local.np) for (const [k, n] of Object.entries(local.notes)) {
    const srv = (est && est.notas && est.notas[k]) || {}, novo = { ...srv };
    ['ajuste', 'obs'].forEach(f => { if (n && n[f] && !srv[f]) novo[f] = n[f]; });
    if (Object.keys(novo).length > Object.keys(srv).length) notasPend[k] = novo;
  }
  S.notes = aplicaNotas((est && est.notas) || local.notes || {}); S.prefs = (est && est.prefs) || {};
  const la = local.active, ra = ME.presencial ? null : est && est.ativo;
  S.active = la && ra ? ((la.ts || 0) >= (ra.ts || 0) ? la : ra) : (la || ra || null);
  pending = Array.isArray(local.pending) ? local.pending : [];
  if (S.active && pending.concat(ses).some(r => Date.parse(r.inicio) === S.active.start)) S.active = null;
  const ids = new Set(ses.map(r => r.id));
  S.history = pending.filter(p => !ids.has(p.id)).map(rowToHist).concat(ses.map(rowToHist)).sort((x, y) => y.start - x.start);
  flushPending();
  if (Object.keys(notasPend).length) saveEstado();
  try { S.anam = await X.loadAnam(a.id); } catch (e) { S.anam = null; }
  S.fotos = undefined; saveSnap(); guardarGifs();
}
let estT = null, estBusy = false, estAgain = false;
/* Treino esquecido aberto: mais de 45 min sem mexer em nada não conta como tempo de treino. */
const PAUSA = 45 * 60e3;
const duracao = (a, agora = Date.now()) => { const ult = a.ts || a.start; return Math.max(0, (agora - ult > PAUSA ? ult : agora) - a.start - (a.ocioso || 0)); };
function marcaAtividade() {
  const a = S.active; if (!a) return;
  const agora = Date.now(), parado = agora - (a.ts || a.start); a.ts = agora;
  if (parado <= PAUSA) return;
  if (a.ex.reduce((n, e) => n + e.sets.filter(x => x.done).length, 0) <= 1) { a.start = agora; a.ocioso = 0; } // aberto antes e só começado agora
  else a.ocioso = (a.ocioso || 0) + parado;
}
function saveEstado() { marcaAtividade(); writeLocal(); clearTimeout(estT); estT = setTimeout(pushEstado, 900); }
function aplicaNotas(base) {
  const r = { ...base };
  for (const [k, n] of Object.entries(notasPend)) if (n) r[k] = n; else delete r[k];
  return r;
}
function tiraNotas(chave, env) {
  const tira = np => { for (const k in env) if (JSON.stringify(np[k]) === JSON.stringify(env[k])) delete np[k]; };
  if (chave === LK()) { tira(notasPend); return writeLocal(); }
  try { const l = JSON.parse(localStorage.getItem(chave)) || {}; if (l.np) { tira(l.np); localStorage.setItem(chave, JSON.stringify(l)); } } catch (e) { }
}
async function pushEstado() {
  if (!ME.aluno) return; if (estBusy) { estAgain = true; return; } estBusy = true;
  /* no treino presencial só as anotações vão para o aluno; o treino em andamento fica no aparelho do treinador */
  const aid = ME.aluno.id, chave = LK(), pres = ME.presencial, env = JSON.parse(JSON.stringify(notasPend)), ativo = S.active || null;
  if (Object.keys(env).length) { try { await ok(sb.rpc('salvar_notas_aluno', { p_aluno: aid, p_notas: env })); tiraNotas(chave, env); } catch (e) { } }
  if (!pres) { try { await ok(sb.from('aluno_estado').upsert({ aluno_id: aid, ativo, atualizado_em: new Date().toISOString() })); } catch (e) { } }
  estBusy = false; if (estAgain) { estAgain = false; pushEstado(); }
}
async function flushPending() {
  const fila = pending.filter(p => !enviando.has(p.id)); if (!fila.length) return;
  const chave = LK(); let falhou = 0;
  /* treino que já chegou ao banco não é regravado: preserva ajustes feitos depois pelo treinador */
  for (const p of fila) {
    enviando.add(p.id);
    try { escritaLocal = Date.now(); await ok(sb.from('sessoes').upsert(p, { onConflict: 'id', ignoreDuplicates: true })); tiraPendente(chave, p.id); } catch (e) { falhou++; }
    enviando.delete(p.id);
  }
  if (!falhou) toast('Treinos pendentes enviados ao treinador.');
}
window.addEventListener('online', () => { if (ui.offline) { if (!sb) { location.reload(); return; } ui.offline = false; boot(); return; } if (ME.role === 'aluno') { flushPending(); pushEstado(); } });

/* ================= treinador: dados ================= */
async function loadAlunos() {
  const [rows, res] = await Promise.all([ok(sb.from('alunos').select('*').order('nome')), ok(sb.rpc('resumo_alunos'))]);
  T.alunos = rows || []; T.res = Object.fromEntries((res || []).map(r => [r.aluno_id, r]));
}
async function openAluno(id, tab) {
  const a = T.alunos.find(x => x.id === id); if (!a) return;
  ui.aid = id; ui.vgm = 'lista'; ui.atab = tab || 'treinos'; ui.pid = null; ui.view = 'aluno'; ui.hm = 'prog'; ui.exSel = null;
  T.cur = { aluno: a, dados: { planos: [], meta: 4 }, hist: [], notas: {}, loading: true }; render();
  try {
    const [pl, ses, est] = await Promise.all([
      ok(sb.from('planos').select('dados').eq('aluno_id', id).maybeSingle()),
      ok(sb.from('sessoes').select('*').eq('aluno_id', id).order('inicio', { ascending: false }).limit(300)),
      ok(sb.from('aluno_estado').select('notas,ativo').eq('aluno_id', id).maybeSingle())
    ]);
    T.cur.dados = (pl && pl.dados) || { planos: [], meta: 4 }; if (!Array.isArray(T.cur.dados.planos)) T.cur.dados.planos = []; T.cur.dados.planos.sort(byName);
    T.cur.hist = (ses || []).map(rowToHist); T.cur.sessJson = sessChave(ses); T.cur.notas = (est && est.notas) || {}; T.cur.ativo = est && est.ativo;
  } catch (e) { toast(errMsg(e)); }
  T.cur.loading = false; render(); agendaSinc(2500); ouveSync();
}
let plT = null, plBusy = false, plAgain = false;
function savePlanos() { ui.saving = 'Salvando…'; setSaveSt(); clearTimeout(plT); plT = setTimeout(pushPlanos, 800); }
async function pushPlanos() {
  if (!T.cur) return; if (plBusy) { plAgain = true; return; } plBusy = true;
  (T.cur.dados.planos || []).forEach(p => (p.ex || []).forEach(e => { if (e.name) e.name = UP(e.name); }));
  try { await ok(sb.from('planos').upsert({ aluno_id: T.cur.aluno.id, dados: T.cur.dados, atualizado_em: new Date().toISOString() })); ui.saving = 'Salvo ✓'; }
  catch (e) { ui.saving = 'Erro ao salvar — ' + errMsg(e); }
  plBusy = false; setSaveSt(); if (plAgain) { plAgain = false; pushPlanos(); }
}
function setSaveSt() { const el = $('#saveSt'); if (el) el.textContent = ui.saving; }

const MODELO = () => ({ meta: 4, planos: [
  { id: 'a', name: 'Treino A', focus: 'Peito, ombro e tríceps', ex: [['Supino reto com barra', 4, '8-10', 0, 90], ['Supino inclinado com halteres', 3, '10-12', 0, 90], ['Crucifixo na máquina', 3, '12-15', 0, 60], ['Desenvolvimento com halteres', 3, '10-12', 0, 90], ['Elevação lateral', 3, '12-15', 0, 60], ['Tríceps na polia', 3, '12-15', 0, 60]] },
  { id: 'b', name: 'Treino B', focus: 'Costas e bíceps', ex: [['Puxada frontal', 4, '8-10', 0, 90], ['Remada curvada', 4, '8-10', 0, 90], ['Remada baixa', 3, '10-12', 0, 75], ['Pulldown com corda', 3, '12-15', 0, 60], ['Rosca direta', 3, '10-12', 0, 60], ['Rosca martelo', 3, '10-12', 0, 60]] },
  { id: 'c', name: 'Treino C', focus: 'Pernas e glúteos', ex: [['Agachamento livre', 4, '6-8', 0, 120], ['Leg press 45°', 4, '10-12', 0, 90], ['Cadeira extensora', 3, '12-15', 0, 60], ['Mesa flexora', 3, '10-12', 0, 60], ['Stiff com halteres', 3, '10-12', 0, 90], ['Panturrilha em pé', 4, '12-15', 0, 45]] }
].map(p => ({ ...p, ex: p.ex.map(([name, sets, reps, kg, rest]) => ({ id: rid(), name, sets, reps, kg, rest, ori: '', m: 'normal', md: '', mAll: false })) })) });

async function criarAluno(f) {
  const senha = genPass();
  const tmp = createClientFn(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'mt-tmp-' + rid() } });
  const { data, error } = await tmp.auth.signUp({ email: f.email, password: senha, options: { data: { nome: f.nome } } });
  if (error) throw error;
  if (!data.user || (data.user.identities && data.user.identities.length === 0)) throw new Error('Esse e-mail já tem uma conta.');
  const semConfirmar = !!data.session;
  const row = await ok(sb.from('alunos').insert({ treinador_id: ME.user.id, user_id: data.user.id, nome: f.nome, email: f.email, objetivo: f.objetivo, telefone: f.telefone, sexo: f.sexo || null }).select().single());
  let dados = { meta: 4, planos: [] };
  if (f.modelo === 'abc') dados = MODELO();
  else if (f.modelo && f.modelo.startsWith('copy:')) { const src = await ok(sb.from('planos').select('dados').eq('aluno_id', f.modelo.slice(5)).maybeSingle()); if (src && src.dados) dados = JSON.parse(JSON.stringify(src.dados)); }
  await ok(sb.from('planos').upsert({ aluno_id: row.id, dados }));
  return { row, senha, semConfirmar };
}
function conviteTxt(a, senha, novo) {
  return `Olá, ${a.nome.split(' ')[0]}! ${novo ? 'Seu acesso ao app de treino da Mantovani Team está pronto' : 'Gerei uma nova senha para o app de treino'}.\n\nAcesse: ${APP_URL()}\nE-mail: ${a.email}\nSenha provisória: ${senha}\n\nComo instalar (faça isso antes de entrar):\niPhone: abra o link no Safari → Compartilhar → "Adicionar à Tela de Início". Depois abra pelo ícone e entre.\nAndroid: abra o link no Chrome → menu ⋮ → "Instalar app". Depois abra pelo ícone e entre.\n\nNo primeiro acesso você cria a sua própria senha. Depois disso o app fica conectado e não pede login de novo.\n\n${NOME_TREINADOR}`;
}
function waLink(a, txt) { const d = String(a.telefone || '').replace(/\D/g, ''); const ph = d ? (d.length <= 11 ? '55' + d : d) : ''; return 'https://wa.me/' + ph + '?text=' + encodeURIComponent(txt); }
function conviteSheet(a, senha, novo, aviso) {
  const txt = conviteTxt(a, senha, novo); ui.lastMsg = txt; ui.mailTo = a; ui.mailPass = senha; ui.mailNovo = !!novo;
  sheet(`<div class="eyebrow">${novo ? 'Aluno cadastrado' : 'Nova senha gerada'}</div><h2 style="margin-top:8px">${esc(a.nome)}</h2>${aviso ? `<p class="err">${esc(aviso)}</p>` : ''}<div class="msgbox">${esc(txt)}</div>
  <div class="stack"><a class="btn ok" style="display:grid;place-items:center;text-decoration:none" href="${esc(waLink(a, txt))}" target="_blank" rel="noopener">Enviar no WhatsApp</a>${a.email ? `<button class="btn ghost" data-act="mailSenha">Enviar por e-mail</button>` : ''}<button class="btn ghost" data-act="copyMsg">Copiar mensagem</button><button class="btn ghost" data-act="close">Fechar</button></div>`);
}

/* ================= cálculos ================= */
/* volume (carga × repetições) sempre em kg inteiros, sem casa decimal */
/* volume e séries contam só as séries válidas: aquecimento e reconhecimento ficam de fora */
const valida = s => !AQUEC.includes(s.m);
const vol = h => Math.round(h.ex.reduce((a, e) => a + e.sets.reduce((b, s) => b + (valida(s) ? num(s.kg) * num(s.reps) : 0), 0), 0));
const nSets = h => h.ex.reduce((a, e) => a + e.sets.filter(valida).length, 0);
function prevFor(name, hist) { const n = gk(name); for (const h of hist) { const e = h.ex.find(x => gk(x.name) === n); if (e && e.sets.length) return e.sets; } return null; }
const durPlano = p => Math.max(10, Math.round(p.ex.reduce((a, e) => a + spOf(e).reduce((b, x) => b + dscSerie(e, x) + 45, 0), 0) / 60 / 5) * 5);
/* descanso depois da série: o dela, se tiver, ou o do exercício */
const dscSerie = (e, x) => num(x && x.rest) || num(e.rest) || 60;
const dscTexto = (e, sets) => { const v = sets.map(x => dscSerie(e, x)), a = Math.min(...v), b = Math.max(...v); return a === b ? a + 's' : `${a} a ${b}s`; };
/* ---------- capa do treino ----------
   A foto segue o primeiro músculo do foco escrito na ficha ("Ombro, peito e tríceps" = ombros). Sem músculo no foco
   ("Superiores I"), segue os músculos que mais recebem séries. */
const FOCO_TEMA = [[/^(peit|tricep)/, 'peito'], [/^(ombr|delt)/, 'ombros'], [/^(cost|dors|bicep)/, 'costas'], [/^(glut|abdut)/, 'gluteos'], [/^(poster|isquio)/, 'posteriores'], [/^(quadr|pern|pantur|adut)/, 'pernas']];
const CAPAS = { peito: 'capa-peito-1.webp', costas: 'capa-costas-1.webp', ombros: 'capa-ombros-1.webp', pernas: 'capa-pernas-1.webp', gluteos: 'capa-gluteos-1.webp', posteriores: 'capa-posteriores-1.webp' }; /* tema: arquivo em img/ (trocou a foto, troque o nome: o celular guarda a imagem pelo nome) */
const TEMA = { 'Peito': 'peito', 'Tríceps': 'peito', 'Ombros': 'ombros', 'Costas': 'costas', 'Bíceps': 'costas', 'Trapézio': 'costas', 'Lombar': 'costas', 'Antebraço': 'costas', 'Quadríceps': 'pernas', 'Panturrilha': 'pernas', 'Adutores': 'pernas', 'Glúteos': 'gluteos', 'Posteriores': 'posteriores', 'Abdutores': 'gluteos' };
const PRINCIPAL = new Set(['Peito', 'Costas', 'Ombros', 'Quadríceps', 'Glúteos', 'Posteriores']);
function pesoGrupos(p) { const q = {}; p.ex.forEach(e => gruposDe(e).forEach((g, i) => { if (g !== 'Outros') q[g] = (q[g] || 0) + num(e.sets) * (i ? .5 : 1); })); return q; }
function temaPlano(p) {
  const f1 = norm(String(p.focus || '')).trim(), ft = FOCO_TEMA.find(x => x[0].test(f1)); if (ft) return ft[1];
  const q = pesoGrupos(p), t = {}; let tot = 0; Object.entries(q).forEach(([g, n]) => { const k = TEMA[g]; if (k) { t[k] = (t[k] || 0) + n * (PRINCIPAL.has(g) ? 1 : .6); tot += n; } });
  if (tot && (q.Peito || 0) >= tot * .18 && (q.Costas || 0) >= tot * .18) return 'ombros'; /* superiores completo */
  return (Object.entries(t).sort((a, b) => b[1] - a[1])[0] || [''])[0];
}
function capaFoto(p) {
  const t = temaPlano(p); if (CAPAS[t]) return 'img/' + CAPAS[t];
  const e = p.ex.find(x => TEMA[gruposDe(x)[0]] === t && gifSrc(x) && !isVid(gifSrc(x))) || p.ex.find(x => gifSrc(x) && !isVid(gifSrc(x))); return e ? gifSrc(e) : '';
}
/* miniatura da capa na lista de treinos (mesma foto, recorte fechado: arquivo -m); treino sem foto continua com a letra */
function capaMini(p) { const f = CAPAS[temaPlano(p)]; return f ? `<img class="ic ic-f" src="img/${f.replace('.webp', '-m.webp')}" alt="" width="64" height="64">` : `<div class="ic" aria-hidden="true">${esc(initial(p.name))}</div>`; }
/* "Peito, ombro e tríceps" vira etiquetas; um foco como "Superiores I" fica em cima do nome e as etiquetas saem dos exercícios */
function capaTexto(p) {
  const f = String(p.focus || '').trim(), partes = f.split(/\s*,\s*|\s+e\s+/i).map(x => x.trim()).filter(Boolean), M = x => x[0].toLocaleUpperCase('pt-BR') + x.slice(1);
  if (partes.length > 1) return { olho: '', chips: partes.map(M).slice(0, 5) };
  return { olho: f, chips: Object.entries(pesoGrupos(p)).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]) };
}
function nextPlan() { if (!S.plans.length) return null; const last = S.history[0]; const i = last ? S.plans.findIndex(p => p.id === last.planId) : -1; return S.plans[(i + 1) % S.plans.length]; }
function prog(a) { let d = 0, t = 0; a.ex.forEach(e => { if (e.pulado) return; e.sets.forEach(s => { t++; if (s.done) d++; }); }); return { d, t }; }
const totalSets = p => p.ex.reduce((a, e) => a + num(e.sets), 0);
const initial = n => (String(n || '?').replace(/^treino\s*/i, '') || n || '?').charAt(0).toUpperCase();

/* ================= telas de acesso ================= */
const logoHead = () => `<header class="top"><img class="logo" src="logo.png" alt="Bruno Mantovani"></header>`;
function vConfig() { return `<div class="auth"><img class="logo" src="logo.png" alt=""><h1>Falta configurar</h1><p class="lead">Abra o arquivo <b>config.js</b> e cole a Project URL e a chave anon do seu Supabase. O guia de instalação mostra onde encontrar.</p></div>`; }
function vLogin() {
  return `<form class="auth" id="fLogin"><img class="logo" src="logo.png" alt="Bruno Mantovani"><h1>Entrar</h1><p class="lead">Use o e-mail e a senha que seu treinador enviou.</p>
  ${FC.login()}
  <label class="f">E-mail<input id="lEmail" type="email" autocomplete="username" inputmode="email" required></label>
  <label class="f">Senha<input id="lPass" type="password" autocomplete="current-password" required></label>
  <p class="err" id="lErr">${esc(ui.err || '')}</p><button class="btn pri wide" type="submit">Entrar</button>
  ${/iphone|ipad|ipod/i.test(navigator.userAgent) && !(navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches)) ? '<p class="note" style="text-align:center;margin:0">No iPhone, adicione o app à Tela de Início (Compartilhar → Adicionar à Tela de Início) e entre por lá. Assim você entra uma vez só e o app fica conectado.</p>' : ''}
  <button class="link mute" type="button" data-act="forgot">Esqueci minha senha</button>
  ${ui.temTreinador ? '' : '<button class="link mute" type="button" data-act="goSetup" style="font-size:13px">Primeiro acesso do treinador</button>'}</form>`;
}
function vSetup() {
  return `<form class="auth" id="fSetup"><img class="logo" src="logo.png" alt=""><h1>Conta do treinador</h1><p class="lead">Só funciona uma vez: a primeira conta criada aqui vira o treinador do app.</p>
  <label class="f">Seu nome<input id="sNome" value="${esc(NOME_TREINADOR)}" required></label>
  <label class="f">E-mail<input id="sEmail" type="email" autocomplete="username" required></label>
  <label class="f">Senha (mín. 6)<input id="sPass" type="password" autocomplete="new-password" minlength="6" required></label>
  <p class="err" id="sErr"></p><button class="btn pri wide" type="submit">Criar conta de treinador</button><button class="link mute" type="button" data-act="goLogin">Voltar</button></form>`;
}
function vSenha() {
  return `<form class="auth" id="fSenha"><img class="logo" src="logo.png" alt=""><h1>Crie sua senha</h1><p class="lead">Olá, ${esc((ME.aluno && ME.aluno.nome || '').split(' ')[0])}. Troque a senha provisória por uma só sua.</p>
  <label class="f">Nova senha (mín. 6)<input id="nPass" type="password" autocomplete="new-password" minlength="6" required></label>
  <label class="f">Repita a senha<input id="nPass2" type="password" autocomplete="new-password" minlength="6" required></label>
  <p class="err" id="nErr"></p><button class="btn pri wide" type="submit">Salvar e entrar</button></form>`;
}
const vMsg = (t, p) => `<div class="auth"><img class="logo" src="logo.png" alt=""><h1>${t}</h1><p class="lead">${p}</p><button class="btn ghost wide" data-act="logout">Sair</button></div>`;
function vVirar() {
  return `<div class="auth"><img class="logo" src="logo.png" alt=""><h1>Ativar treinador</h1><p class="lead">Ainda não existe treinador neste app. Quer que esta conta (${esc(ME.user.email)}) seja a do treinador?</p><p class="err" id="vErr"></p><button class="btn pri wide" data-act="virar">Sim, sou o treinador</button><button class="btn ghost wide" data-act="logout">Sair</button></div>`;
}

/* ================= aluno: telas ================= */
/* meta do mês: conta a partir do primeiro treino do aluno; meta = meta semanal × dias contados ÷ 7 */
function constancia() {
  const metaS = Math.max(1, num(S.goal) || 1), hoje = day0(Date.now()), agora = new Date();
  const ini = new Date(agora.getFullYear(), agora.getMonth(), 1).getTime(), fimM = new Date(agora.getFullYear(), agora.getMonth() + 1, 0).getTime();
  const nomeMes = agora.toLocaleDateString('pt-BR', { month: 'long' });
  if (!S.history.length) return `<section class="card cst" aria-label="Meta do mês"><div class="lb">Meta de ${esc(nomeMes)}</div><p class="muted sm" style="margin-top:8px">A contagem começa no seu primeiro treino. Finalize um treino e a meta do mês aparece aqui.</p></section>`;
  const prim = day0(Math.min(...S.history.map(x => x.start)));
  const conta = Math.max(ini, prim), nd = Math.round((fimM - conta) / 864e5) + 1;
  const meta = Math.max(1, Math.round(metaS * nd / 7));
  const dias = new Set(S.history.map(x => day0(x.start)));
  const feitos = S.history.filter(x => day0(x.start) >= conta && day0(x.start) <= fimM).length;
  const pct = Math.min(100, Math.round(feitos / meta * 100));
  /* grade do mês, semana começando na segunda */
  const off = (new Date(ini).getDay() + 6) % 7; let cel = [];
  for (let k = 0; k < off; k++) cel.push('<i class="vz"></i>');
  const d = new Date(ini);
  while (d.getTime() <= fimM) { const t = d.getTime(), on = dias.has(t), antes = t < prim; cel.push(`<i class="${on ? 'on' : ''}${antes ? ' fora' : ''}${t === hoje ? ' hj' : ''}${t > hoje ? ' fut' : ''}">${d.getDate()}</i>`); d.setDate(d.getDate() + 1); }
  /* fechado: só a semana de hoje; um toque abre o mês inteiro */
  if (!ui.cstMes) { const ih = off + new Date(hoje).getDate() - 1, r0 = ih - (ih % 7); cel = cel.slice(r0, r0 + 7); }
  /* semanas seguidas na meta, só desde o primeiro treino (a primeira semana conta proporcional) */
  let seq = 0; const ws = weekStart();
  for (let k = 0; k < 104; k++) { const a = new Date(ws); a.setDate(a.getDate() - 7 * k); const b = new Date(a); b.setDate(b.getDate() + 7); if (b.getTime() <= prim) break; const dd = Math.round((b.getTime() - Math.max(a.getTime(), prim)) / 864e5); const alvo = Math.max(1, Math.round(metaS * dd / 7)); const c = S.history.filter(x => x.start >= a.getTime() && x.start < b.getTime()).length; if (c >= alvo) seq++; else if (k > 0) break; }
  const dBR = t => new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
  const rod = prim > ini ? `Contando desde ${dBR(prim)}, seu primeiro treino` : `Meta de ${metaS} treino${metaS > 1 ? 's' : ''} por semana`;
  return `<section class="card cst" aria-label="Meta do mês">
    <div class="cst-h"><div><div class="lb">Meta de ${esc(nomeMes)}</div><div class="cst-big">${feitos}<small>de ${meta} treinos</small></div><div class="sub">${esc(rod)}</div></div><div class="cst-pct">${pct}%</div></div>
    <div class="bar cst-bar"><i style="width:${pct}%"></i></div>
    <div class="cst-dw" aria-hidden="true">${['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map(x => `<span>${x}</span>`).join('')}</div>
    <div class="cst-g" role="img" aria-label="${feitos} treinos de ${meta} em ${esc(nomeMes)}">${cel.join('')}</div>
    <div class="cst-m"><span>${seq ? `<b>${seq}</b> semana${seq > 1 ? 's' : ''} seguida${seq > 1 ? 's' : ''} na meta` : 'Cumpra a meta da semana para começar uma sequência'}</span><button class="link mute cst-tg" data-act="cstMes" aria-expanded="${!!ui.cstMes}">${ui.cstMes ? 'Recolher' : 'Ver o mês'}</button></div>
  </section>`;
}
function vHome() {
  const date = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  const h = new Date().getHours(), g = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
  const ws = weekStart(), wk = S.history.filter(x => x.start >= ws), wv = wk.reduce((a, x) => a + vol(x), 0), wsets = wk.reduce((a, x) => a + nSets(x), 0), last = S.history[0];
  const md = metaData(S.history, S.plans, S.goal);
  /* anel: porcentagem das séries da semana já feitas (meta da semana) */
  const ws0 = weekStart(), feitosW = S.history.filter(x => x.start >= ws0).length;
  const rg = md.tA ? ring(md.pct, md.pct + '%', 'da semana') : '';
  const cap = md.tA ? `<div class="ring-cap"><span>Séries <b>${md.tD} de ${md.tA}</b></span><span>Treinos <b>${feitosW} de ${S.goal || 4}</b></span></div>` : '';
  let hero;
  if (S.active) { const { d, t } = prog(S.active); hero = `<section class="hero${rg ? '' : ' solo'}"><div><div class="eyebrow ponto">Treino em andamento</div><h2>${esc(S.active.name)}</h2><p>${d} de ${t} séries · <span data-clock>${clock(duracao(S.active))}</span></p><button class="btn pri" data-act="tab" data-v="workout">Continuar treino</button></div>${rg}${cap}</section>`; }
  else { const np = nextPlan(); hero = np ? `<section class="hero${rg ? '' : ' solo'}"><div><div class="eyebrow ponto">Próximo treino</div><h2>${esc(np.name)}</h2><p>${esc(np.focus || '')}${np.focus ? ' · ' : ''}${np.ex.length} ${np.ex.length === 1 ? 'exercício' : 'exercícios'} · cerca de ${durPlano(np)} min</p><button class="btn pri" data-act="start" data-id="${esc(np.id)}">Iniciar treino</button></div>${rg}${cap}</section>`
    : `<section class="hero solo"><div><div class="eyebrow">Aguardando treino</div><h2>Ficha em montagem</h2><p>Seu treinador está montando seu treino. Assim que ele publicar, aparece aqui.</p><button class="btn ghost" data-act="reload">Atualizar</button></div></section>`; }
  const ini = String(ME.aluno.nome || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toLocaleUpperCase('pt-BR') || '·';
  return `<header class="hello2"><div class="h2-top"><img class="h2-logo" src="logo.png" alt="Bruno Mantovani"><button class="h2-pf" data-act="tab" data-v="perfil"><span class="h2-av" aria-hidden="true">${esc(ini)}</span>Meu perfil<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button></div><div class="h2-date">${esc(UP(date))}</div><h1 class="h2-hi">${g}, ${esc(UP((ME.aluno.nome || '').split(' ')[0]))}</h1></header>${ui.offline ? `<p class="net">Sem internet: mostrando seus treinos salvos no aparelho. O que você registrar é enviado quando a conexão voltar.</p>` : ''}${pending.length ? `<p class="net">${pending.length} treino(s) aguardando internet para enviar ao treinador</p>` : ''}${hero}
  <section class="card stats s3" aria-label="Resumo da semana">
   <div class="stat"><div class="lb">Último treino</div><div class="big">${last ? esc(U(ago(last.start))) : '—'}</div><div class="sub">${last ? esc(last.name) + ' · ' + dur(last.end - last.start) : 'Nenhum ainda'}</div></div>
   <div class="stat"><div class="lb">Volume</div><div class="big" data-conta>${fmt(wv)}<small>kg</small></div><div class="sub">nesta semana</div></div>
   ${(() => { const rw = S.history.filter(h => h.start >= weekStart()).reduce((n, h) => n + (h.prs || 0), 0); return `<div class="stat"><div class="lb">Recordes</div><div class="big" data-conta>${rw}</div><div class="sub">${rw ? 'cargas novas' : 'nesta semana'}</div></div>`; })()}
  </section>
  ${constancia()}
  ${S.anam && !S.anam.length ? `<div class="card cta-an"><div><h3>Anamnese pendente</h3><p class="muted sm">Seu treinador usa essas informações para ajustar o treino com segurança.</p></div><button class="btn pri small" data-act="tab" data-v="anamnese">Preencher</button></div>` : ''}
  ${CD.painelHome(S)}
  ${volCard(S.history, S.plans, S.goal, { id: ME.aluno && ME.aluno.id, sexo: ME.aluno && ME.aluno.sexo, anam: S.anam, medidas: S.medidas })}
  ${S.plans.length ? `<div class="sec"><h2>Seus treinos</h2></div>${planList()}` : ''}`;
}
function planList() {
  const np = !S.active && nextPlan();
  return `<div class="list">${S.plans.map(p => `<div class="card plan pcard${np && np.id === p.id ? ' now' : ''}" data-act="verPlano" data-id="${esc(p.id)}">${capaMini(p)}<div class="tx">${np && np.id === p.id ? '<div class="eyebrow">Hoje</div>' : ''}<h3 class="dsp" aria-level="2"><button class="pc-t" data-act="verPlano" data-id="${esc(p.id)}">${esc(p.name)}</button></h3><div class="muted sm">${p.focus ? `<span class="pc-f">${esc(p.focus)}</span>` : ''}${p.ex.length}&nbsp;${p.ex.length === 1 ? 'exercício' : 'exercícios'} · ${totalSets(p)}&nbsp;séries</div></div><button class="go" data-act="start" data-id="${esc(p.id)}" aria-label="Iniciar ${esc(p.name)}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5l11 7-11 7z"/></svg></button></div>`).join('')}</div>`;
}
/* melhor carga já registrada de cada exercício (para comemorar recorde na hora) */
let BEST = {}, bestK = '';
function melhores() { const k = S.history.length + ':' + (S.history[0] && S.history[0].id); if (k === bestK) return BEST; const m = {}; S.history.forEach(h => h.ex.forEach(e => { const n = gk(e.name); e.sets.forEach(x => { const v = num(x.kg); if (!(n in m) || v > m[n]) m[n] = v; }); })); BEST = m; bestK = k; return m; }
function fitaRecorde(nome, kg, d) {
  document.querySelectorAll('.prfita').forEach(o => o.remove());
  const f = document.createElement('div'); f.className = 'prfita'; f.setAttribute('role', 'status');
  f.innerHTML = `<b><svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M12 4 21 19H3z"/></svg>Novo recorde</b><span>${esc(nome)} · ${fmt(kg)} kg <em>+${fmt(d)} kg</em></span>`;
  document.body.appendChild(f); setTimeout(() => f.classList.add('out'), 3200); setTimeout(() => f.remove(), 3500);
}
function vWorkout() {
  const a = S.active;
  if (!a) return `<header class="ttl"><img class="mark" src="mark.png" alt="Mantovani Team"><h1>Treinar</h1></header>${S.plans.length ? `<p class="muted" style="margin:-8px 0 20px">Escolha o treino de hoje</p>${planList()}` : `<div class="card empty">Seu treinador ainda não publicou seus treinos.</div>`}`;
  const { d, t } = prog(a); CUR = proximaSerie(a); const v = a.ex.reduce((x, e) => x + e.sets.filter(s => s.done && !AQUEC.includes(s.m)).reduce((y, s) => y + num(s.kg) * num(s.reps), 0), 0);
  const pc = (t ? d / t * 100 : 0).toFixed(1), ck = clock(duracao(a));
  return `<div class="wk-mini" aria-hidden="true"><div class="wk-mi"><b>${esc(a.name)}</b><span class="wk-mc">${d}/${t}</span><span class="clock tn" data-clock>${tnum(ck)}</span></div><div class="bar"><i data-k="wkm" style="width:${pc}%"></i></div></div>
  <header class="wk-head"><div><div class="date">Em andamento</div><h1 class="h1s">${esc(a.name)}</h1></div><div class="clock tn" data-clock>${tnum(ck)}</div></header>
  <div class="wk-tools"><button class="wk-foco${ui.foco ? ' on' : ''}" data-act="focoTg" aria-pressed="${!!ui.foco}"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><path d="M4 9V5h4M20 9V5h-4M4 15v4h4M20 15v4h-4"/></svg>Modo foco</button><span class="wk-wl" id="wkWl" hidden>Tela sempre acesa</span></div>
  <div class="bar wk-bar"><i data-k="wk" style="width:${pc}%"></i></div><p class="wk-cap"><span>${d} de ${t} séries</span><span>${fmt(Math.round(v))} kg</span></p>
  ${cartaoDescanso()}
  ${ui.foco ? focoView(a) : a.ex.map(exCard).join('')}
  ${ME.presencial ? `<button class="pr-add" data-act="pkOpen" data-mode="presAdd" data-i="0">${I("mais", 18)}Adicionar exercício</button>` : ''}
  <div class="row2"><button class="btn danger" data-act="cancel">Descartar</button><button class="btn ok" data-act="finish">Finalizar treino</button></div>`;
}
function notesBox(e) {
  const k = gk(e.name), n = S.notes[k] || {}, open = ui.open['w:' + k];
  const pv = [n.ajuste, n.obs].filter(x => x && x.trim())[0] || '';
  /* orientação do treinador sempre à vista; as anotações do aluno ficam numa linha discreta e abrem ao tocar */
  return `${e.ori ? `<div class="ori ori-tr"><b>Orientações do treinador</b>${esc(e.ori)}</div>` : ''}<details class="notes${pv ? '' : ' vazia'}" data-nk="${esc('w:' + k)}"${open ? ' open' : ''}><summary><span>${pv ? 'Notas' : 'Adicionar nota'}</span><span class="pv">${esc(pv)}</span><span class="chev">${I("ir", 18)}</span></summary><div class="nbody">
  <label>Ajuste do aparelho<textarea data-note="${esc(e.name)}" data-nf="ajuste" rows="2" placeholder="Ex.: banco no furo 4, encosto a 45°">${esc(n.ajuste || '')}</textarea></label>
  <label>Observações<textarea data-note="${esc(e.name)}" data-nf="obs" rows="2" placeholder="Ex.: senti o ombro, subir carga na próxima">${esc(n.obs || '')}</textarea></label></div></details>`;
}
/* proporção de cada GIF/vídeo (largura/altura), guardada para a moldura já nascer no formato certo */
const GAR = (() => { try { return new Map(Object.entries(JSON.parse(localStorage.getItem('mt:gar') || '{}'))); } catch (e) { return new Map(); } })();
function guardaAR(src, w, h) { if (!w || !h) return; const v = w + '/' + h; if (GAR.get(src) === v) return; GAR.set(src, v); try { localStorage.setItem('mt:gar', JSON.stringify(Object.fromEntries([...GAR].slice(-400)))); } catch (e) { } }
/* exercícios com a execução recolhida (cada aparelho lembra a escolha) */
const GMIN = (() => { try { return new Set(JSON.parse(localStorage.getItem('mt:gmin') || '[]')); } catch (e) { return new Set(); } })();
function gifBlock(ex) {
  const src = gifSrc(ex); if (!src) return ''; const k = gk(ex.name), min = GMIN.has(k), ic = d => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  return `<div class="gif${min ? ' min' : ''}" data-src="${esc(src)}" style="--ar:${GAR.get(src) || '3/2'}"><div class="gif-m" data-act="gifZoom" data-src="${esc(src)}" data-nome="${esc(U(ex.name))}" data-gr="${esc(gruposDe(ex).join('|'))}">${isVid(src) ? `<video src="${esc(src)}" autoplay loop muted playsinline preload="auto" aria-label="Execução de ${esc(ex.name)}"></video>` : `<img src="${esc(src)}" alt="Execução de ${esc(ex.name)}" loading="lazy">`}</div><div class="gif-b"><button class="gif-z" data-act="gifZoom" data-src="${esc(src)}" aria-label="Ampliar execução de ${esc(ex.name)}">${ic('<path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/>')}</button><button class="gif-t" data-act="gifMin" data-k="${esc(k)}" aria-expanded="${!min}" aria-label="Mostrar ou recolher a execução de ${esc(ex.name)}"><span>Ver execução</span>${ic('<path d="m6 15 6-6 6 6"/>')}</button></div></div>`;
}
/* rolagem no celular: quem rola é #tela, não a página. Menu, cronômetro e topo ficam fora da área que rola.
   Com a página rolando, o iPhone soltava o que é position:fixed depois do teclado e o menu subia para o meio da tela.
   scrollTo, scrollBy e scrollY continuam valendo no app inteiro: aqui passam a falar com #tela. */
const rolaTela = (() => {
  const t = document.getElementById('tela'); if (!t || !matchMedia('(pointer: coarse)').matches) return null;
  const janela = window.scrollTo.bind(window); document.documentElement.classList.add('rola');
  window.scrollTo = (...a) => t.scrollTo(...a); window.scrollBy = (...a) => t.scrollBy(...a); Object.defineProperty(window, 'scrollY', { configurable: true, get: () => t.scrollTop });
  return { t, janela };
})();
let CUR = null;
/* Próxima série ("exercício:série") a partir do que o aluno está fazendo, não da ordem da ficha. Usada no descanso, no realce e na notificação.
   Exercício atual: o que está aberto no modo foco ou o último em que marcou série ou mexeu em reps/kg (e.uEm). Terminou? Segue para o próximo pendente e, no fim, volta aos que ficaram para trás. */
/* bi-set (2) e tri-set (3): exercícios seguidos, uma série de cada, e só então o descanso (o do último exercício).
   Vale marcar o método só no primeiro ou em todos. O Tri-set é reconhecido pelo nome: o Bruno renomeou o método "Outro".
   "Outro" com texto livre no detalhe, sem vizinho igual, é orientação avulsa e não agrupa. */
function tamSet(s) { if (!s.m || s.m === 'normal') return 0; const n = norm(mNome(s)); return /\btri ?set\b/.test(n) ? 3 : s.m === 'biset' || /\bbi ?set\b/.test(n) ? 2 : 0; }
function blocos(X) {
  const outro = i => !!X[i] && X[i].sets.some(s => s.m === 'outro'), conta = (i, s) => s.m === 'outro' && String(s.md || '').trim() && !outro(i - 1) && !outro(i + 1) ? 0 : tamSet(s);
  const tipo = i => X[i] ? Math.max(0, ...X[i].sets.map(s => conta(i, s))) : 0, B = [];
  for (let i = 0; i < X.length;) {
    let n = tipo(i); if (!n) { i++; continue; }
    /* três seguidos como "bi-set", com o do meio quase sem descanso: na prática é um tri-set */
    if (n === 2 && tipo(i + 1) === 2 && tipo(i + 2) === 2 && (num(X[i + 1].rest) <= 30 || i + 3 >= X.length)) n = 3;
    const g = []; for (let j = i; j < Math.min(i + n, X.length); j++) if (!X[j].pulado) g.push(j);
    if (g.length > 1) {
      /* voltas: as séries marcadas; no par sem marcação, as válidas (sem aquecimento), a partir da mesma posição */
      const marc = g.map(j => X[j].sets.map((x, k) => conta(j, x) ? k : -1).filter(k => k >= 0)), v = Math.max(...marc.map(m => m.length)), R = {}, val = j => X[j].sets.map((x, q) => AQUEC.includes(x.m) ? -1 : q).filter(q => q >= 0), k0 = marc.findIndex(m => m.length), de = k0 < 0 ? 0 : Math.max(0, val(g[k0]).indexOf(marc[k0][0]));
      g.forEach((j, k) => { R[j] = marc[k].length ? marc[k] : val(j).slice(de, de + v); });
      const b = { g, R, nome: n === 3 ? 'Tri-set' : 'Bi-set', ult: g[g.length - 1] }; g.forEach(j => { B[j] = b; });
    }
    i += n;
  }
  return B;
}
/* situação da volta depois da série si do exercício ei: quem falta fazer antes de descansar */
function volta(X, ei, si) { const b = blocos(X)[ei], v = b ? b.R[ei].indexOf(si) : -1; if (v < 0) return null; return { b, v, falta: b.g.find(j => { const q = b.R[j][v]; return q != null && !X[j].sets[q].done; }) }; }
const textoBloco = (b, i, X) => i === b.ult ? '' : `${b.nome}: emende com ${U(X[b.g[b.g.indexOf(i) + 1]].name)}`;
function proximaSerie(a) {
  if (!a) return null;
  const X = a.ex, pend = i => X[i] && !X[i].pulado ? X[i].sets.findIndex(x => !x.done) : -1, vai = i => i + ':' + pend(i);
  let u = -1; X.forEach((e, i) => { if (e.uEm && (u < 0 || e.uEm > X[u].uEm)) u = i; });
  if (ui.foco && ui.focoI != null && ui.focoI !== u && pend(ui.focoI) >= 0) return vai(ui.focoI);
  if (u >= 0 && X[u].uS != null && X[u].sets[X[u].uS] && X[u].sets[X[u].uS].done) { /* bi-set e tri-set: completa a volta e depois começa a próxima */
    const w = volta(X, u, X[u].uS);
    if (w && w.falta != null) return w.falta + ':' + w.b.R[w.falta][w.v];
    if (w) { let m = null; w.b.g.forEach(j => w.b.R[j].forEach((q, v) => { if (!X[j].sets[q].done && (!m || v < m.v)) m = { v, k: j + ':' + q }; })); if (m) return m.k; }
  }
  for (let k = 0; k < X.length; k++) { const i = (Math.max(u, 0) + k) % X.length; if (pend(i) >= 0) return vai(i); }
  return null;
}
/* modo foco: depois de concluir a série, abre o exercício da próxima (fim do exercício, bi-set e tri-set) */
function focoSegue(ei) { setTimeout(() => { const px = S.active && proximaSerie(S.active), i = px ? +px.split(':')[0] : ei; if (!ui.foco || i === ei || ui.focoI !== ei) return; ui.focoI = i; keepRender(); scrollTo({ top: 0, behavior: calmo.matches ? 'auto' : 'smooth' }); }, 900); }
/* marca o exercício em que o aluno está; si = série concluída agora (vazio quando só mexeu nos campos) */
function usaEx(e, si) { e.uEm = Date.now(); if (si == null) delete e.uS; else e.uS = si; }
/* dupla progressão: no último treino o aluno fez o topo da faixa em todas as séries válidas → sugere subir a carga */
const topoFaixa = meta => { const m = String(meta || '').match(/(\d+)\s*[-–a]\s*(\d+)/); if (m) return +m[2]; const n = parseInt(meta, 10); return n > 0 ? n : 0; };
function sugCarga(e, prev) {
  if (!prev || !prev.length) return null; const val = e.sets.map((x, i) => i).filter(i => !AQUEC.includes(e.sets[i].m));
  if (!val.length) return null; let base = 0;
  for (const i of val) { const p = prev[i], t = topoFaixa(e.sets[i].meta); if (!p || AQUEC.includes(p.m) || !t || num(p.reps) < t || !num(p.kg)) return null; base = Math.max(base, num(p.kg)); }
  const inc = base >= 20 ? 2.5 : 1; const pend = val.filter(i => !e.sets[i].done); if (!pend.length) return null;
  if (pend.every(i => num(e.sets[i].kg) > num((prev[i] || {}).kg))) return null;
  return { inc, kg: base + inc };
}
function exCard(e, ei) {
  if (e.pulado) return `<section class="card ex pulado"><div class="ex-h" style="margin-bottom:0"><span class="exnum">${String(ei + 1).padStart(2, '0')}</span><div style="flex:1"><h3 aria-level="2">${esc(U(e.name))}</h3><p class="muted sm">Pulado neste treino</p></div><button class="btn ghost small" data-act="exVoltar" data-ei="${ei}">Desfazer</button></div></section>`;
  const prev = prevFor(e.name, S.history), all = e.sets.length && e.sets.every(s => s.done), bk = melhores()[gk(e.name)], bl = blocos(S.active.ex)[ei];
  return `<section class="card ex${all ? ' complete' : ''}" data-exi="${ei}"><div class="ex-h"><span class="exnum">${String(ei + 1).padStart(2, '0')}</span><div style="flex:1"><h3 aria-level="2">${esc(U(e.name))}</h3><p class="muted sm">${e.sets.length} × ${esc(e.reps)} reps${bl && ei !== bl.ult ? '' : ` · descanso ${dscTexto(e, bl ? e.sets.slice(-1) : e.sets)}${bl ? ` no fim do ${bl.nome.toLowerCase()}` : ''}`}</p>${bl && ei !== bl.ult ? `<p class="ex-bl">${esc(textoBloco(bl, ei, S.active.ex))}</p>` : ''}</div>${ME.presencial ? `<button class="icon ex-mais" data-act="prMenu" data-ei="${ei}" aria-haspopup="dialog" aria-label="Opções de ${esc(U(e.name))}"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.75"/><circle cx="12" cy="12" r="1.75"/><circle cx="19" cy="12" r="1.75"/></svg></button>` : ''}</div>
  ${(() => { const sg = sugCarga(e, prev); return sg ? `<div class="sugc"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg><span>Você fez o máximo de repetições em todas as séries. Suba <b>+${fmt(sg.inc)} kg</b>.</span><button class="btn small" data-act="sugAplica" data-ei="${ei}" data-inc="${sg.inc}">Aplicar</button></div>` : ''; })()}
  ${gifBlock(e)}${notesBox(e)}
  <div class="sr hd${ME.presencial ? ' tr' : ''}"><span>Série</span><span>Anterior</span><span>Reps</span><span>kg</span>${ME.presencial ? '<span>Tempo (s)</span>' : ''}<span></span></div>
  ${e.sets.map((s, si) => { const p = prev && prev[si]; return `<div class="sr${ME.presencial ? ' tr' : ''}${s.done ? ' done' : ''}${s.done && bk != null && num(s.kg) > bk ? ' pr' : ''}${CUR === ei + ':' + si ? ' cur' : ''}">${s.m && s.m !== 'normal' ? `<button class="n hasm" data-act="mInfo" data-ei="${ei}" data-si="${si}" aria-label="Ver método da série ${si + 1}">${si + 1}</button>` : `<span class="n">${si + 1}</span>`}<span class="prev">${p ? num(p.reps) + '×' + fmt(num(p.kg)) : '—'}${s.meta ? `<small class="meta">meta ${esc(s.meta)}</small>` : ''}${s.m && s.m !== 'normal' ? `<b class="mt">${esc(s.m === 'outro' && s.md ? 'Outro' : mNome(s))}</b>` : ''}</span><input inputmode="numeric" value="${esc(s.reps)}" placeholder="0" data-f="reps" data-ei="${ei}" data-si="${si}" aria-label="Repetições da série ${si + 1}"><input inputmode="decimal" value="${esc(s.kg)}" data-f="kg" data-ei="${ei}" data-si="${si}" aria-label="Carga da série ${si + 1}">${ME.presencial ? `<input inputmode="numeric" value="${esc(s.rest != null ? s.rest : num(e.rest) || 60)}" data-f="rest" data-ei="${ei}" data-si="${si}" aria-label="Descanso após a série ${si + 1}, em segundos">` : ''}<button class="chk" data-act="chk" data-ei="${ei}" data-si="${si}" aria-label="Concluir série ${si + 1}">${CHECK}</button></div>${s.m && s.m !== 'normal' && s.md ? `<div class="mtag"><span>${esc(s.md)}</span></div>` : ''}`; }).join('')}
  ${ei === S.active.ex.findIndex(x => !x.pulado && x.sets.some(s => s.m && s.m !== 'normal')) ? '<p class="note mt-dica">Séries com ponto no número têm método. Toque no número para ver como fazer.</p>' : ''}
  ${ME.presencial ? `<div class="aj-q"><button class="link" data-act="ajMais" data-ei="${ei}">${I("mais", 18)}Série</button><button class="link mute" data-act="ajMenos" data-ei="${ei}"${e.sets.length > 1 && e.sets.some(x => !x.done) ? '' : ' disabled'}>${I("menos", 18)}Série</button></div>` : ''}
  ${all ? '' : `<div class="ex-pula">${ei < S.active.ex.length - 1 ? `<button class="link mute" data-act="exDepois" data-ei="${ei}">Fazer depois</button>` : '<span></span>'}<button class="link mute" data-act="exPular" data-ei="${ei}">Pular exercício</button></div>`}</section>`;
}
/* modo foco: um exercício por vez, navegação por botões ou deslizando */
function focoView(a) {
  const n = a.ex.length; ui.focoI = Math.max(0, Math.min(n - 1, ui.focoI == null ? Math.max(0, CUR ? +CUR.split(':')[0] : 0) : ui.focoI)); const i = ui.focoI;
  return `<div class="foco-nav"><button class="btn small ghost" data-act="focoIr" data-v="-1"${i === 0 ? ' disabled' : ''}>${I("voltar", 18)}Anterior</button><span class="foco-dots" aria-label="Exercício ${i + 1} de ${n}">${a.ex.map((e, k) => `<i class="${k === i ? 'on' : ''}${e.sets.length && e.sets.every(x => x.done) ? ' ok' : ''}"></i>`).join('')}</span><button class="btn small ghost" data-act="focoIr" data-v="1"${i === n - 1 ? ' disabled' : ''} >Próximo${I("ir", 18)}</button></div><div class="foco-wrap" id="focoW">${exCard(a.ex[i], i)}</div>`;
}
const CONQ = [
  ['t1', 'Primeiro treino', 'Concluiu o primeiro treino', H => H.length >= 1],
  ['t10', '10 treinos', 'Dez treinos concluídos', H => H.length >= 10],
  ['t25', '25 treinos', 'Vinte e cinco treinos concluídos', H => H.length >= 25],
  ['t50', '50 treinos', 'Cinquenta treinos concluídos', H => H.length >= 50],
  ['t100', '100 treinos', 'Cem treinos concluídos', H => H.length >= 100],
  ['r1', 'Primeiro recorde', 'Bateu a primeira carga máxima', H => H.some(h => h.prs > 0)],
  ['r25', '25 recordes', 'Vinte e cinco recordes de carga', H => H.reduce((n, h) => n + (h.prs || 0), 0) >= 25],
  ['r100', '100 recordes', 'Cem recordes de carga', H => H.reduce((n, h) => n + (h.prs || 0), 0) >= 100],
  ['s4', '4 semanas na meta', 'Quatro semanas seguidas na meta', (H, g) => seqMeta(H, g) >= 4],
  ['s10', '10 semanas na meta', 'Dez semanas seguidas na meta', (H, g) => seqMeta(H, g) >= 10],
  ['s26', '6 meses na meta', 'Vinte e seis semanas seguidas na meta', (H, g) => seqMeta(H, g) >= 26],
  ['v100', '100 toneladas', '100 mil kg levantados no total', H => H.reduce((n, h) => n + vol(h), 0) >= 1e5],
];
/* maior sequência de semanas (seg a dom) com a meta de treinos cumprida */
function seqMeta(H, g) { if (!H.length) return 0; g = g || 4; const w = {}; H.forEach(h => { const d = new Date(h.start); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); w[d.getTime()] = (w[d.getTime()] || 0) + 1; }); const ks = Object.keys(w).map(Number).sort((a, b) => a - b); let best = 0, cur = 0, ant = null; for (const k of ks) { const ok = w[k] >= g; if (ok && ant != null && Math.round((k - ant) / 6048e5) === 1 && cur) cur++; else cur = ok ? 1 : 0; if (!ok) cur = 0; best = Math.max(best, cur); ant = k; } return best; }
const conquistas = (H, g) => CONQ.filter(c => c[3](H, g)).map(c => c[0]);
const conqIc = (id, t = 24) => I({ t: 'treinos', r: 'recordes', s: 'semanas', v: 'toneladas' }[id[0]], t);
function vPerfil() {
  const a = ME.aluno;
  const an = S.anam && S.anam[0], anTx = an ? 'Respondida em ' + new Date(an.criado_em).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' }) : 'Ainda não preenchida';
  const ini = String(a.nome || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toLocaleUpperCase('pt-BR') || '·';
  /* semanas seguidas com pelo menos um treino */
  let seq = 0; const ws = weekStart(); for (let k = 0; k < 104; k++) { const ini2 = ws - k * 7 * 864e5, fim2 = ini2 + 7 * 864e5; if (S.history.some(x => x.start >= ini2 && x.start < fim2)) seq++; else if (k > 0) break; }
  const recs = S.history.reduce((n, h) => n + (num(h.prs || h.recordes) || 0), 0);
  const chev = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>';
  const item = (act, tit, sub, extra) => `<button class="pf-it" data-act="${act}"${extra || ''}><span><b>${tit}</b>${sub ? `<small>${sub}</small>` : ''}</span>${chev}</button>`;
  return `<button class="voltar" data-act="tab" data-v="home"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>Início</button>
  <header class="pf-id"><span class="pf-av">${esc(ini)}</span><span><h1>${esc(UP(a.nome || ''))}</h1><span class="muted sm">${esc(a.objetivo || a.email || '')}</span></span></header>
  <section class="card stats s3 kp" aria-label="Seus números"><div class="stat"><div class="big">${S.history.length}</div><div class="sub">Treinos</div></div><div class="stat"><div class="big">${seq}</div><div class="sub">Semanas seguidas</div></div><div class="stat"><div class="big">${recs}</div><div class="sub">Recordes</div></div></section>
  ${(() => { const ok = new Set(conquistas(S.history, S.goal)); return `<div class="sec"><h2>Conquistas</h2><span class="muted sm" style="margin:0">${ok.size} de ${CONQ.length}</span></div><div class="cq-g">${CONQ.map(c => `<button class="cq${ok.has(c[0]) ? ' on' : ''}" data-act="cqVer" data-id="${c[0]}" aria-label="${esc(c[1])}${ok.has(c[0]) ? '' : ' (bloqueada)'}">${conqIc(c[0])}<b>${esc(c[1])}</b></button>`).join('')}</div>`; })()}
  <div class="card pf-l">
   ${item('tab', 'Anamnese', esc(anTx), ' data-v="anamnese"')}
   <div class="pf-it st"><span><b>Seu treinador</b><small>${esc(NOME_TREINADOR)} · Mantovani Team</small></span></div>
   <label class="pf-it pf-sw"><span><b>Lembrete de treino</b><small>Aviso 1 h antes do horário em que você costuma treinar</small></span><input type="checkbox" data-pref="lembrete"${(S.prefs || {}).lembrete === false ? '' : ' checked'}></label>
   <label class="pf-it pf-sw"><span><b>Resumo da semana</b><small>Domingo às 19 h: treinos, recordes e volume</small></span><input type="checkbox" data-pref="resumo"${(S.prefs || {}).resumo === false ? '' : ' checked'}></label>
   ${item('reload', 'Atualizar treinos', 'Busca a versão mais recente da sua ficha')}
   ${FC.item(item)}
   ${item('chPass', 'Trocar senha', '')}
   <button class="pf-it sair" data-act="logout"><span><b>Sair</b></span></button>
  </div>`;
}

/* ================= histórico (aluno e treinador) ================= */
function edHSheet(keep) {
  const E = ui.edH, sc = keep && $('.panel') ? $('.panel').scrollTop : 0;
  sheet(`<h2>Editar treino</h2><p class="muted sm">Corrija nome, grupos, carga, repetições e método de cada série. Séries com 0 repetições são removidas ao salvar.</p><label class="f" style="margin-top:16px">Nome do treino<input value="${esc(E.nome || '')}" data-ehn="1" maxlength="60"></label>${E.ex.map((e, ei) => `<div class="eh-x"><div class="eh-n"><span><i class="exn">${ei + 1}</i>${esc(U(e.name))}</span><span class="eh-xa"><button class="icon eh-mv" data-act="edHMv" data-ei="${ei}" data-v="-1" aria-label="Subir ${esc(U(e.name))}"${ei === 0 ? ' disabled' : ''}>${I("subir", 18)}</button><button class="icon eh-mv" data-act="edHMv" data-ei="${ei}" data-v="1" aria-label="Descer ${esc(U(e.name))}"${ei === E.ex.length - 1 ? ' disabled' : ''}>${I("descer", 18)}</button><button class="link mute" data-act="pkOpen" data-mode="edh" data-i="${ei}">Substituir</button><button class="link mute" data-act="edHRmEx" data-ei="${ei}">Excluir</button></span></div><div class="g2f"><label class="f">Grupo muscular<select data-ehg="g" data-ei="${ei}">${GRUPOS.map(g => `<option${g === e.g ? ' selected' : ''}>${g}</option>`).join('')}</select></label><label class="f">2º grupo (opcional)<select data-ehg="g2" data-ei="${ei}">${g2Opts(e.g2)}</select></label></div><div class="eh-h"><span>Série</span><span>kg</span><span>Reps</span><span></span></div>${e.sets.map((s, si) => `<div class="eh-r"><b>${si + 1}</b><input inputmode="decimal" value="${esc(s.kg)}" data-eh="kg" data-ei="${ei}" data-si="${si}" aria-label="Carga série ${si + 1}"><input inputmode="numeric" value="${esc(s.reps)}" data-eh="reps" data-ei="${ei}" data-si="${si}" aria-label="Repetições série ${si + 1}"><button class="icon" data-act="edHDel" data-ei="${ei}" data-si="${si}" aria-label="Remover série">${I("fechar", 18)}</button><select class="eh-m${s.m && s.m !== 'normal' ? ' on' : ''}" data-eh="m" data-ei="${ei}" data-si="${si}" aria-label="Método da série ${si + 1}">${METHODS.map(m => `<option value="${esc(m[0])}"${m[0] === (s.m || 'normal') ? ' selected' : ''}>${esc(m[1])}</option>`).join('')}${s.m && !METHODS.some(m => m[0] === s.m) ? `<option value="${esc(s.m)}" selected>${esc(mNome(s))}</option>` : ''}</select></div>`).join('')}<button class="link mute" data-act="edHAdd" data-ei="${ei}">Adicionar série</button></div>`).join('')}<button class="btn ghost wide" style="margin-top:16px" data-act="pkOpen" data-mode="edhAdd" data-i="-1">Adicionar exercício</button><div class="stack"><button class="btn pri" data-act="edHSave">Salvar alterações</button><button class="btn ghost" data-act="close">Cancelar</button></div>`);
  if (sc) $('.panel').scrollTop = sc;
}
/* ---------- treino feito vira ficha (treinador, no histórico ou no fim do presencial) ----------
   Copia exercícios, ordem, séries, métodos e cargas do que foi feito. A meta de repetições e o descanso vêm do próprio treino (presencial novo),
   senão da ficha do aluno (o treino que será trocado e depois os outros); sem nenhum dos dois, entram as repetições feitas e 60 s. */
const podeFicha = () => ME.role === 'treinador' || !!ME.presencial;
const fxPlanos = () => ((ME.presencial ? S.plans : T.cur && T.cur.dados.planos) || []).slice().sort(byName);
function fxMonta(h, alvo, P) {
  const p = P.find(x => x.id === alvo), ordem = p ? [p, ...P.filter(x => x !== p)] : P;
  return h.ex.map(e => {
    let f = null; for (const q of ordem) { f = (q.ex || []).find(x => gk(x.name) === gk(e.name)); if (f) break; } const sp = f ? spOf(f) : [];
    return { name: UP(e.name), g: (f && f.g) || e.g || '', g2: (f && f.g2) || e.g2 || '', ori: (f && f.ori) || '', gif: (f && f.gif) || '',
      sets: e.sets.map((x, i) => { const a = sp[i] || (sp.length && !AQUEC.includes(x.m) ? sp[sp.length - 1] : null); return { reps: String(x.mt || (a && a.reps) || num(x.reps) || ''), kg: num(x.kg) ? String(num(x.kg)).replace('.', ',') : '', rest: String(num(x.dsc) || (f ? dscSerie(f, a) : 60)), m: x.m || 'normal', md: x.md || '', mn: x.mn }; }) };
  });
}
const descMaisUsado = seg => seg.reduce((m, v) => seg.filter(x => x === v).length > seg.filter(x => x === m).length ? v : m, seg[0]);
function fxSheet(keep) {
  const F = ui.fx, P = fxPlanos(), p = P.find(x => x.id === F.alvo), sc = keep && $('.panel') ? $('.panel').scrollTop : 0;
  sheet(`<h2>Usar como ficha</h2><p class="muted sm">Confira o ${esc(F.h.name)} de ${esc(dshort(F.h.start))} antes de salvar. Vale a partir do próximo treino; o histórico não muda.</p>
  <div class="fields" style="margin-top:16px"><label class="f">Na ficha<select data-fx="alvo">${P.map(x => `<option value="${esc(x.id)}"${x.id === F.alvo ? ' selected' : ''}>Substituir ${esc(x.name)}</option>`).join('')}<option value=""${p ? '' : ' selected'}>Criar um treino novo</option></select></label>
  <label class="f">Grupos musculares<input data-fx="foco" value="${esc(F.foco)}" maxlength="80" placeholder="Ex.: Pernas e glúteos"></label></div>
  ${F.ex.map((e, ei) => `<div class="eh-x"><div class="eh-n"><span><i class="exn">${ei + 1}</i>${esc(U(e.name))}</span></div><div class="eh-h fx-r"><span>Série</span><span>Reps (meta)</span><span>kg</span><span>Descanso (s)</span></div>${e.sets.map((x, si) => `<div class="eh-r fx-r"><b>${si + 1}</b>${[['reps', 'Meta de repetições', ''], ['kg', 'Carga', 'decimal'], ['rest', 'Descanso em segundos', 'numeric']].map(([k, l, im]) => `<input data-fx="${k}" data-ei="${ei}" data-si="${si}" value="${esc(x[k])}"${im ? ` inputmode="${im}"` : ''} aria-label="${l}, série ${si + 1} de ${esc(U(e.name))}">`).join('')}${x.m !== 'normal' ? `<small class="fx-m">${esc(mNome(x))}</small>` : ''}</div>`).join('')}</div>`).join('')}
  <div class="stack"><button class="btn pri" data-act="fxSalvar">${p ? `Substituir ${esc(p.name)}` : 'Criar treino'}</button><button class="link mute" data-act="close">Cancelar</button></div>`, keep);
  if (sc) $('.panel').scrollTop = sc;
}
/* lê a ficha atual no servidor, aplica a mudança e grava, para não desfazer o que mudou em outro aparelho */
async function fxGrava(muda, aid = ME.presencial ? ME.aluno.id : T.cur.aluno.id) {
  if (!ME.presencial) { clearTimeout(plT); if (ui.saving === 'Salvando…') await pushPlanos(); }
  const l = await ok(sb.from('planos').select('dados').eq('aluno_id', aid).maybeSingle()), dados = (l && l.dados) || { meta: 4, planos: [] }; dados.planos = dados.planos || []; muda(dados);
  escritaLocal = Date.now(); await ok(sb.from('planos').upsert({ aluno_id: aid, dados, atualizado_em: new Date().toISOString() }));
  if (T.cur && T.cur.aluno.id === aid) T.cur.dados = dados;
  if (ME.presencial && ME.aluno && ME.aluno.id === aid) { S.plans = dados.planos.slice().sort(byName); planoJson = planoChave(dados); saveSnap(); }
}
/* presencial: o Tempo (s) mudado na série vai sozinho para a ficha e vale no próximo treino. Só o descanso muda, série por série.
   s.re marca o que falta salvar: sem internet, tenta de novo na próxima mudança e ao concluir o treino. */
let tempoFila = Promise.resolve();
function salvaTempos(a = S.active) {
  if (!ME.presencial || !a || !a.planId) return; const aid = ME.aluno.id;
  tempoFila = tempoFila.then(async () => {
    const M2 = []; a.ex.forEach(e => e.sets.forEach((x, si) => { if (x.re) M2.push({ e, x, si, v: dscSerie(e, x) }); })); if (!M2.length) return;
    let n = 0;
    try {
      await fxGrava(dados => {
        const p = dados.planos.find(x => x.id === a.planId); if (!p) return;
        [...new Set(M2.map(m => m.e))].forEach(e => {
          const fx = (p.ex || []).find(x => gk(x.name) === gk(e.name)); if (!fx) return; const tinha = Array.isArray(fx.sp) && fx.sp.length, sp = spOf(fx), seg = sp.map(x => dscSerie(fx, x));
          M2.filter(m => m.e === e && m.si < seg.length).forEach(m => { seg[m.si] = m.v; n++; });
          fx.rest = descMaisUsado(seg); fx.sp = sp.map((x, i) => { const { rest: _, ...o } = x; return seg[i] === fx.rest ? o : { ...o, rest: String(seg[i]) }; }); if (!tinha) syncSp(fx);
        });
      }, aid);
      M2.forEach(m => { if (dscSerie(m.e, m.x) === m.v) delete m.x.re; }); if (S.active === a) saveEstado();
      if (n) toast('Tempo salvo para o próximo treino.');
    } catch (er) { toast('O tempo vale neste treino, mas não consegui salvar na ficha. Tento de novo ao concluir.'); }
  });
}
function calcPRs(H) { const best = {}; H.slice().sort((a, b) => a.start - b.start).forEach(h => { let n = 0, top = null; h.ex.forEach(e => { const k = gk(e.name), m = Math.max(0, ...e.sets.map(s => num(s.kg))); if (k in best && m > best[k]) { n++; const d = m - best[k]; if (!top || d / Math.max(1, best[k]) > top.r) top = { n: e.name, kg: m, r: d / Math.max(1, best[k]) }; } if (!(k in best) || m > best[k]) best[k] = m; }); h.prs = n; h.prTop = top; }); }
function fotoSeg() { const b = (v, l) => `<button class="${ui.ftab === v ? 'on' : ''}" aria-pressed="${ui.ftab === v}" data-act="ftab" data-v="${v}">${l}</button>`; return `<div class="seg" role="group" aria-label="Fotos ou medidas">${b('fotos', 'Fotos')}${b('medidas', 'Medidas')}</div>`; }
function vMedAluno() { return `<header class="ttl"><img class="mark" src="mark.png" alt="Mantovani Team"><h1>Evolução</h1></header>${evoSeg('medidas')}` + M.vAluno(S, ui); }
function evoSeg(at) { const b = (v, l, act) => `<button class="${at === v ? 'on' : ''}" aria-pressed="${at === v}" data-act="${act}" data-v="${v}">${l}</button>`; return `<div class="seg s4" role="group" aria-label="Evolução">${b('prog', 'Cargas', 'evo')}${b('list', 'Sessões', 'evo')}${b('fotos', 'Fotos', 'evo')}${b('medidas', 'Medidas', 'evo')}</div>`; }
/* um nome por exercício: maiúscula/minúscula ou espaço sobrando não criam um segundo */
const nomesUnicos = H => [...H.reduce((m, h) => { h.ex.forEach(e => { if (!m.has(gk(e.name))) m.set(gk(e.name), e.name); }); return m; }, new Map()).values()];
function histView(H, canDel, aluno) {
  calcPRs(H);
  const seg = aluno ? evoSeg(ui.hm) : `<div class="seg" role="group"><button class="${ui.hm === 'prog' ? 'on' : ''}" aria-pressed="${ui.hm === 'prog'}" data-act="hm" data-v="prog">Cargas</button><button class="${ui.hm === 'list' ? 'on' : ''}" aria-pressed="${ui.hm === 'list'}" data-act="hm" data-v="list">Sessões</button></div>`;
  if (!H.length) return seg + `<div class="card empty">Nenhum treino registrado ainda.</div>`;
  if (ui.hm === 'list') return seg + `<div class="list">${H.map(h => `<details class="card"><summary><div><h3 class="dsp" aria-level="2">${esc(h.name)}</h3>${h.prTop ? `<div class="chip pr1"><span>Recorde · ${esc(U(h.prTop.n))} ${fmt(h.prTop.kg)} kg</span>${h.prs > 1 ? `<small>+${h.prs - 1} ${h.prs - 1 === 1 ? 'recorde' : 'recordes'}</small>` : ''}</div>` : ''}<div class="muted sm">${esc(dshort(h.start))} · ${dur(h.end - h.start)} · ${fmt(vol(h))} kg</div>${h.rpe || h.sono ? `<div class="hx-rs">${h.rpe ? `<span class="hx-rpe${h.rpe >= 9 ? ' alto' : ''}">Esforço ${h.rpe}/10</span>` : ''}${h.sono ? `<span class="hx-sono ${h.sono}">Sono ${{ mal: 'ruim', ok: 'regular', bem: 'bom' }[h.sono]}</span>` : ''}</div>` : ''}</div><span class="chev">${I("ir", 18)}</span></summary><div class="sess-b">${h.ex.map((e, i) => `<div class="exr"><span><i class="exn">${i + 1}</i>${esc(U(e.name))}</span><span>${e.sets.map(s => fmt(num(s.kg)) + '×' + num(s.reps) + (s.m ? ' (' + esc(s.m === 'outro' && s.md ? s.md : mNome(s)) + ')' : '')).join(' · ')}</span></div>${e.aj || e.ob ? `<div class="exr-nota">${esc([e.aj && 'Ajuste: ' + e.aj, e.ob && 'Obs.: ' + e.ob].filter(Boolean).join('\n'))}</div>` : ''}`).join('')}${canDel ? `<div class="sess-a"><span class="sess-ab"><button class="btn ghost small" data-act="editHist" data-id="${esc(h.id)}">Editar treino</button><button class="btn ghost small" data-act="addExHist" data-id="${esc(h.id)}">${I("mais", 18)}Exercício</button>${podeFicha() ? `<button class="btn ghost small" data-act="fxAbrir" data-id="${esc(h.id)}">Usar como ficha</button>` : ''}</span><button class="link mute" data-act="delHist" data-id="${esc(h.id)}">Excluir registro</button></div>` : ''}</div></details>`).join('')}</div>`;
  const trs = []; H.forEach(h => { if (h.planId && !trs.some(t => t[0] === h.planId)) trs.push([h.planId, h.name]); }); trs.sort((a, b) => String(a[1]).localeCompare(String(b[1]), 'pt', { numeric: true }));
  if (ui.trSel && !trs.some(t => t[0] === ui.trSel)) ui.trSel = '';
  const HH = ui.trSel ? H.filter(h => h.planId === ui.trSel) : H;
  const names = nomesUnicos(HH);
  ui.exSel = names.find(n => gk(n) === gk(ui.exSel)) || names[0];
  if (ui.trSel) ui.pts2 = HH.slice(0, 12).reverse().map(h => ({ t: h.start, y: Math.round(vol(h)), lab: dd(h.start) }));
  else { const wm = {}; HH.forEach(h => { const d = new Date(h.start); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); const k = d.getTime(); wm[k] = (wm[k] || 0) + vol(h); }); ui.pts2 = Object.keys(wm).map(Number).sort((a, b) => a - b).slice(-10).map(k => ({ t: k, y: Math.round(wm[k]), lab: dd(k) })); }
  const rows = HH.slice().reverse().map(h => { const e = h.ex.find(x => gk(x.name) === gk(ui.exSel)); return e && e.sets.length ? { t: h.start, sets: e.sets } : null; }).filter(Boolean);
  ui.pts = rows.map(r => ({ t: r.t, y: Math.max(...r.sets.map(s => num(s.kg))) }));
  let best = 0, rm = 0; rows.forEach(r => r.sets.forEach(s => { best = Math.max(best, num(s.kg)); rm = Math.max(rm, num(s.kg) * (1 + num(s.reps) / 30)); }));
  return seg + `<div class="g2f ev-sel"><label class="f">Treino<select id="trSel"><option value="">Todos os treinos</option>${trs.map(t => `<option value="${esc(t[0])}"${t[0] === ui.trSel ? ' selected' : ''}>${esc(t[1])}</option>`).join('')}</select></label><label class="f">Exercício<select id="exSel" aria-label="Exercício">${names.map(n => `<option${n === ui.exSel ? ' selected' : ''}>${esc(U(n))}</option>`).join('')}</select></label></div>
  <div class="card"><div class="chart-h"><div><div class="t">Maior carga por sessão</div><h3 aria-level="2" style="margin-top:4px">${esc(U(ui.exSel || ''))}</h3></div><div class="v">${ui.pts.length ? fmt(ui.pts[ui.pts.length - 1].y) : '—'}<small>kg</small></div></div><div class="fig"><svg id="chart" role="img" aria-label="Gráfico de evolução de carga"></svg></div></div>
  <div class="card stats s3 kp"><div class="stat"><div class="lb">Recorde</div><div class="big">${fmt(best)}<small>kg</small></div></div><div class="stat"><div class="lb">1RM estimado</div><div class="big">${fmt(Math.round(rm))}<small>kg</small></div></div><div class="stat"><div class="lb">Sessões</div><div class="big">${rows.length}</div></div></div>
  <div class="card sess-b cg" style="padding-top:4px;margin-top:8px">${rows.slice().reverse().slice(0, 8).map(r => `<div class="exr"><span>${esc(dshort(r.t))}</span><span>${r.sets.map(s => fmt(num(s.kg)) + '×' + num(s.reps)).join(' · ')}</span></div>`).join('')}</div>
  <div class="card" style="margin-top:8px"><div class="chart-h"><div class="t">${ui.trSel ? 'Volume por sessão · ' + esc((trs.find(t => t[0] === ui.trSel) || [])[1] || '') : 'Volume por semana · todos os treinos'}</div><div class="t">kg × reps</div></div><div class="fig sm"><svg id="chart2" role="img" aria-label="Gráfico de volume"></svg></div></div>
  <p class="note">1RM estimado pela fórmula de Epley: carga × (1 + reps/30).</p>`;
}
const vHist = () => `<header class="ttl"><img class="mark" src="mark.png" alt="Mantovani Team"><h1>Evolução</h1></header>` + histView(S.history, true, true);

/* ================= treinador: telas ================= */
function vAlunos() {
  const q = gk(ui.q || ''); let list = T.alunos.filter(a => !q || gk(a.nome).includes(q) || gk(a.email).includes(q));
  const h0 = new Date(); h0.setHours(0, 0, 0, 0);
  const ult = a => { const r = T.res[a.id] || {}; return r.ultimo_treino ? Date.parse(r.ultimo_treino) : 0; };
  const ativos = T.alunos.filter(a => a.ativo), hoje = ativos.filter(a => ult(a) >= h0.getTime()).length, parados = ativos.filter(a => !ult(a) || Date.now() - ult(a) > 7 * 864e5).length;
  const ini = n => String(n || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toLocaleUpperCase('pt-BR') || '·';
  const alertas = a => { const r = T.res[a.id] || {}, out = []; if (!a.ativo) return out; const m = r.meta || 4;
    if (r.recordes_hoje > 0) out.push(['rec', `${r.recordes_hoje} ${r.recordes_hoje === 1 ? 'recorde' : 'recordes'} hoje`]);
    if (ult(a) && ((r.treinos_7d || 0) < m / 2 || ((r.treinos_7d_ant || 0) >= 2 && (r.treinos_7d || 0) < r.treinos_7d_ant - 1))) out.push(['queda', 'Frequência caiu']);
    if (r.ficha_em && Date.now() - Date.parse(r.ficha_em) > 42 * 864e5) out.push(['ficha', 'Ficha há ' + Math.floor((Date.now() - Date.parse(r.ficha_em)) / 6048e5) + ' semanas']);
    if (r.anamnese === false) out.push(['anam', 'Anamnese pendente']);
    if (r.rpe_7d >= 9) out.push(['rpe', 'Esforço alto na semana']);
    return out; };
  const AL = { rec: 'Recordes hoje', queda: 'Frequência caiu', ficha: 'Ficha antiga', anam: 'Anamnese pendente' };
  const cont = Object.fromEntries(Object.keys(AL).map(k => [k, T.alunos.filter(a => alertas(a).some(x => x[0] === k)).length]));
  const ic = d => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  return `<header class="al-top"><div class="ttl" style="margin:0"><img class="mark" src="mark.png" alt="Mantovani Team"><h1>Alunos</h1></div><div class="al-acts"><button class="al-ib" data-act="abrirInbox" aria-label="Dúvidas dos alunos">${ic('<path d="M4 5h16v11H9l-5 4z"/>')}<span class="bd2" data-badge="total" hidden></span></button><button class="al-ib" data-act="abrirBiblio" aria-label="Biblioteca de exercícios e métodos">${ic('<path d="M4 6h16M4 12h16M4 18h10"/>')}</button></div></header>
  <section class="card stats s3 kp" aria-label="Resumo dos alunos"><div class="stat"><div class="big">${ativos.length}</div><div class="sub">Alunos ativos</div></div><div class="stat"><div class="big">${hoje}</div><div class="sub">Treinaram hoje</div></div><div class="stat"><div class="big">${parados}</div><div class="sub">Sem treinar 7 dias</div></div></section>
  ${Object.values(cont).some(Boolean) ? `<div class="al-fx" role="group" aria-label="Filtrar por alerta">${Object.entries(AL).filter(([k]) => cont[k]).map(([k, l]) => `<button class="al-fb ${k}${ui.alf === k ? ' on' : ''}" data-act="alFiltro" data-v="${k}" aria-pressed="${ui.alf === k}">${l}<b>${cont[k]}</b></button>`).join('')}</div>` : ''}
  ${(() => { if (ui.alf) list = list.filter(a => alertas(a).some(x => x[0] === ui.alf)); return ''; })()}
  ${T.alunos.length > 5 ? `<label class="al-q"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4"/></svg><input id="qAl" placeholder="Buscar aluno" value="${esc(ui.q || '')}" aria-label="Buscar aluno"></label>` : ''}
  ${list.length ? `<div class="card al-l">${list.map(a => { const r = T.res[a.id] || {}; const lt = ult(a), hj = lt >= h0.getTime(), parado = a.ativo && (!lt || Date.now() - lt > 7 * 864e5);
    const st = !a.ativo ? 'Acesso pausado' : lt ? `${hj ? 'Treinou hoje' : 'Último treino ' + esc(ago(lt))} · ${r.treinos_7d || 0} na semana` : 'Ainda não treinou';
    return `<button class="al-i${a.ativo ? '' : ' pause'}" data-act="openAluno" data-id="${esc(a.id)}"><span class="al-av">${esc(ini(a.nome))}</span><span class="al-t"><b>${esc(a.nome)}</b><small${parado ? ' class="al-par"' : ''}>${hj ? '<i class="al-d"></i>' : ''}${st}</small>${(() => { const x = alertas(a); return x.length ? `<span class="al-tags">${x.map(([k, l]) => `<em class="al-tag ${k}">${esc(l)}</em>`).join('')}</span>` : ''; })()}</span><span class="bd2" data-badge="${esc(a.id)}" hidden></span><svg class="al-ch" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button>`; }).join('')}</div>` : `<div class="card empty">${T.alunos.length ? 'Nenhum aluno com esse nome.' : 'Nenhum aluno ainda. Toque em “Novo aluno” para cadastrar o primeiro.'}</div>`}
  <button class="btn ghost wide na-btn" style="margin-top:16px" data-act="novoAluno">${I("mais", 18)}Novo aluno</button>
  ${FC.link()}<button class="link mute al-sair" data-act="logout">Sair da conta</button>`;
}
function vAluno() {
  const c = T.cur, a = c.aluno;
  if (ui.pid) return vPlanEdit();
  const head = `<header class="top al-top"><button class="voltar" data-act="backAlunos">${I("voltar", 18)}Alunos</button><div class="hd-acts"><span class="muted sm" id="saveSt" style="margin:0">${esc(ui.saving)}</span><button class="btn pri small rel-btn" data-act="relAbrir"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg><span>Gerar relatório</span></button><button class="al-ib" data-act="chatAbrir" data-id="${esc(a.id)}" aria-label="Conversa com ${esc(a.nome)}"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg><span class="bd2" data-badge="${esc(a.id)}" hidden></span></button></div></header>
  <h1 class="h1s al-nome">${esc(a.nome)}</h1><p class="muted sm" style="margin:0 0 20px">${esc(a.objetivo || a.email)}</p>
  <button class="btn pri pres-cta" data-act="presIniciar" data-id="${esc(a.id)}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/></svg>Treinar presencial com ${esc(String(a.nome || '').split(' ')[0])}</button>
  <div class="seg s6 s7">${[['treinos', 'Treinos'], ['cardio', 'Cardio'], ['hist', 'Histórico'], ['fotos', 'Fotos'], ['medidas', 'Medidas'], ['anam', 'Anamnese'], ['dados', 'Dados']].map(([k, l]) => `<button class="${ui.atab === k ? 'on' : ''}" data-act="atab" data-v="${k}">${l}</button>`).join('')}</div>`;
  if (ui.atab === 'cardio') return head + CD.vTreinador(c);
  if (ui.atab === 'fotos') return head + X.vFotosTreinador(c, ui);
  if (ui.atab === 'medidas') return head + M.vTreinador(c, ui);
  if (ui.atab === 'anam') return head + X.vAnamTreinador(c, ui);
  if (c.loading) return head + `<div class="sk-wrap" aria-busy="true" aria-label="Carregando"><div class="sk sk-seg"></div><div class="sk sk-card"></div><div class="sk sk-card"></div><div class="sk sk-card sk-short"></div></div>`;
  if (ui.atab === 'hist') {
    const notas = Object.entries(c.notas || {}).filter(([, n]) => n && (n.ajuste || n.obs));
    const rp7 = c.hist.filter(h => h.rpe && h.start >= weekStart()), sn7 = c.hist.filter(h => h.sono && h.start >= weekStart());
    const esf = rp7.length || sn7.length ? `<div class="card stats s3 esf" style="margin-bottom:16px"><div class="stat"><div class="lb">Esforço médio</div><div class="big">${rp7.length ? (rp7.reduce((n, h) => n + h.rpe, 0) / rp7.length).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) : '—'}<small>/10</small></div></div><div class="stat"><div class="lb">Dormiu mal</div><div class="big">${sn7.filter(h => h.sono === 'mal').length}<small>de ${sn7.length}</small></div></div><div class="stat"><div class="lb">Treinos</div><div class="big">${c.hist.filter(h => h.start >= weekStart()).length}<small>na semana</small></div></div></div>` : '';
    const rel = '';
    return head + rel + esf + (c.ativo ? `<div class="card" style="margin-bottom:16px"><span class="dot on"></span>Treinando agora: <b>${esc(c.ativo.name || '')}</b></div>` : '') + volCard(c.hist, c.dados.planos, c.dados.meta, { id: c.aluno.id, sexo: c.aluno.sexo, anam: c.anam, medidas: c.medidas, carrega: !c.aluno.sexo && c.anam == null }) + '<div style="height:24px"></div>' + histView(c.hist, true) +
      (notas.length ? `<div class="sec" style="margin-top:24px"><h2>Notas dos exercícios</h2></div><div class="card sess-b notes-ro" style="padding-top:4px">${notas.map(([k, n]) => `<div class="exr"><span>${esc(U(k))}</span><span>${esc([n.ajuste && 'Ajuste: ' + n.ajuste, n.obs && 'Obs.: ' + n.obs].filter(Boolean).join('\n'))}</span></div>`).join('')}</div>` : '');
  }
  if (ui.atab === 'dados') return head + `<div class="fields"><label class="f">Nome<input data-af="nome" value="${esc(a.nome)}"></label><label class="f">Sexo<select data-af="sexo"><option value="">Não informado</option><option value="F"${a.sexo === 'F' ? ' selected' : ''}>Feminino</option><option value="M"${a.sexo === 'M' ? ' selected' : ''}>Masculino</option></select></label><label class="f">Objetivo<input data-af="objetivo" value="${esc(a.objetivo || '')}" placeholder="Ex.: hipertrofia, emagrecimento"></label><label class="f">WhatsApp (com DDD)<input data-af="telefone" inputmode="tel" value="${esc(a.telefone || '')}" placeholder="11 99999-9999"></label><label class="f">E-mail de login<input value="${esc(a.email)}" disabled></label></div>
  <button class="btn pri wide" data-act="saveAluno">Salvar dados</button>
  <div class="list" style="margin-top:24px"><button class="btn ghost wide" data-act="resetPass">Gerar nova senha e enviar</button><button class="btn ghost wide" data-act="toggleAtivo">${a.ativo ? 'Pausar acesso do aluno' : 'Reativar acesso do aluno'}</button><button class="btn danger wide" data-act="delAluno">Excluir aluno</button></div>`;
  const P = c.dados.planos;
  return head + `<div class="list plans-g">${P.map((p, i) => `<div class="card"><div class="plan">${capaMini(p)}<div class="tx"><h3 class="dsp" aria-level="2">${esc(p.name)}</h3><div class="muted sm">${p.focus ? `<span class="pc-f">${esc(p.focus)}</span>` : ''}${p.ex.length}&nbsp;${p.ex.length === 1 ? 'exercício' : 'exercícios'} · ${totalSets(p)}&nbsp;séries</div></div></div><p class="muted sm exls" style="margin:12px 0 16px">${p.ex.map((e, j) => `<span class="exl">${j + 1}. ${esc(U(e.name))}</span>`).join('') || 'Sem exercícios'}</p><div class="row2" style="margin:0;grid-template-columns:1fr 1fr"><button class="btn danger small" data-act="dupPlan" data-i="${i}">Duplicar</button><button class="btn ghost small" data-act="editPlan" data-id="${esc(p.id)}">Editar</button></div></div>`).join('') || `<div class="card empty">Nenhum treino ainda.</div>`}</div>
  <button class="btn ghost wide" style="margin-top:16px" data-act="newPlan">Novo treino</button>
  <div class="card" style="margin-top:16px"><div class="stepper"><div style="flex:1"><h3>Meta semanal</h3><div class="muted sm">treinos por semana</div></div><button class="icon" data-act="goal" data-v="-1" aria-label="Diminuir meta">${I("menos", 20)}</button><b>${c.dados.meta || 4}</b><button class="icon" data-act="goal" data-v="1" aria-label="Aumentar meta">${I("mais", 20)}</button></div></div>
  <div class="row2" style="margin-top:16px;grid-template-columns:1fr 1fr">${T.alunos.length > 1 ? `<button class="btn ghost" data-act="copyFrom">Copiar de outro aluno</button>` : ''}<button class="btn ghost" data-act="modelos"${T.alunos.length > 1 ? '' : ' style="grid-column:1/-1"'}>Fichas modelo</button></div>
  <p class="note">As alterações são salvas automaticamente e aparecem para o aluno na próxima vez que ele abrir o app.</p>`;
}
function spOf(ex) {
  if (Array.isArray(ex.sp) && ex.sp.length) return ex.sp;
  const n = Math.max(1, num(ex.sets) || 3);
  return Array.from({ length: n }, (_, i) => { const presc = ex.m && ex.m !== 'normal' && (ex.mAll || i === n - 1); return { reps: String(ex.reps || '10'), kg: ex.kg ? String(ex.kg) : '', m: presc ? ex.m : 'normal', md: presc ? (ex.md || '') : '' }; });
}
function syncSp(ex) { const sp = ex.sp; ex.sets = sp.length; const r = sp.map(x => String(x.reps || '').trim() || '?'); ex.reps = r.every(x => x === r[0]) ? r[0] : r.join('/'); const k = sp.map(x => num(x.kg)).filter(Boolean); ex.kg = k.length ? Math.max(...k) : ''; ex.m = 'normal'; ex.md = ''; ex.mAll = false; }
const methodOpts = cur => METHODS.map(m => `<option value="${m[0]}"${m[0] === (cur || 'normal') ? ' selected' : ''}>${esc(m[1])}</option>`).join('') + (ME.role === 'treinador' ? '<option value="__novo">+ Criar método…</option>' : '');
/* ---------- busca de exercícios (biblioteca + nomes já usados) ---------- */
function exLib() {
  const m = new Map(); GL.forEach(([f, pt, al]) => { const o = libBase(f); if (o && (o.oculto || o.excluido)) return; const n = (o && o.nome) || pt; m.set(norm(n), { n, f, img: gifSrc({ name: n }) || 'gifs/' + f + '.gif', al: al.map(norm).concat(o && o.apelidos ? o.apelidos.split(',').map(norm) : []) }); });
  LIBX.filter(x => !x.base && !x.oculto).forEach(x => m.set(norm(x.nome), { n: x.nome, f: null, img: okUrl(x.midia) ? x.midia : null, al: x.apelidos ? x.apelidos.split(',').map(norm) : [] }));
  const P = (T.cur && T.cur.dados && T.cur.dados.planos) || S.plans || [];
  P.forEach(p => (p.ex || []).forEach(e => { const k = norm(e.name); if (e.name && e.name.trim() && !m.has(k)) m.set(k, { n: e.name.trim(), f: libGif(e.name), img: gifSrc(e), al: [] }); }));
  return [...m.values()];
}
function buscaEx(q, lim) {
  const n = norm(q).trim(), L = exLib(); if (!n) return L.slice().sort((a, b) => a.n.localeCompare(b.n, 'pt')).slice(0, lim);
  const ws = n.split(' ');
  return L.map(x => { const k = norm(x.n).trim(); let sc = k.startsWith(n) ? 0 : (' ' + k).includes(' ' + n) ? 1 : ws.every(w => k.includes(w)) ? 2 : x.al.some(a => a.includes(n)) ? 3 : 9; return [sc, x]; })
    .filter(r => r[0] < 9).sort((a, b) => a[0] - b[0] || a[1].n.length - b[1].n.length).slice(0, lim).map(r => r[1]);
}
const hl = (txt, q) => { const n = norm(q).trim(); if (!n) return esc(txt); const k = norm(txt).slice(1, -1), i = k.indexOf(n); return i < 0 ? esc(txt) : esc(txt.slice(0, i)) + '<b>' + esc(txt.slice(i, i + n.length)) + '</b>' + esc(txt.slice(i + n.length)); };
function sugHTML(xi, q) {
  const R = buscaEx(q, 7).filter(x => norm(x.n) !== norm(q)); if (!R.length) return '';
  return R.map(x => `<button class="sug-i" data-act="pickSug" data-xi="${xi}" data-n="${esc(x.n)}">${x.img ? (isVid(x.img) ? `<video src="${esc(x.img)}" muted playsinline preload="metadata"></video>` : `<img src="${esc(x.img)}" alt="" loading="lazy">`) : '<span class="ph"></span>'}<span>${hl(U(x.n), q)}</span></button>`).join('');
}
function pkList() {
  const q = ui.pk ? ui.pk.q : '', R = buscaEx(q, 40);
  const livre = q.trim() && !R.some(x => norm(x.n) === norm(q)) ? `<button class="pk-i" data-act="pkPick" data-n="${esc(q.trim())}"><span class="ph">+</span><span><span>Usar “${esc(U(q.trim()))}”</span><small>Nome livre, sem GIF da biblioteca</small></span></button>` : '';
  return (R.length ? R.map(x => `<button class="pk-i" data-act="pkPick" data-n="${esc(x.n)}">${x.img ? (isVid(x.img) ? `<video src="${esc(x.img)}" muted playsinline preload="metadata"></video>` : `<img src="${esc(x.img)}" alt="" loading="lazy">`) : '<span class="ph"></span>'}<span><span>${hl(U(x.n), q)}</span><small>${esc(grupoDe(x.n, ''))}</small></span></button>`).join('') : '<p class="muted sm" style="padding:0 8px">Nenhum exercício da biblioteca com esse nome.</p>') + livre;
}
function pkSheet() {
  const P = ui.pk, add = P.mode === 'edhAdd' || P.mode === 'presAdd', atual = add ? '' : P.mode === 'plan' ? curPlan().ex[P.i].name : P.mode === 'pres' ? S.active.ex[P.i].name : ui.edH.ex[P.i].name;
  sheet(`<div class="pk-sh"><h2>${add ? 'Adicionar exercício' : 'Substituir exercício'}</h2><p class="muted sm">${add ? 'Escolha o exercício e depois preencha carga e repetições de cada série.' : `Trocando ${esc(U(atual || 'exercício'))}. ${P.mode === 'plan' ? 'Séries, cargas, métodos e descanso são mantidos.' : P.mode === 'pres' ? 'Séries, metas, métodos e descanso são mantidos.' : 'As séries registradas são mantidas.'}`}</p>${P.mode === 'pres' ? `<label class="aj-ck" style="margin:12px 0 0"><input type="checkbox" data-pkf="1"${P.ficha ? ' checked' : ''}> Trocar também na ficha (vale para os próximos treinos)</label>` : ''}<label class="f" style="margin-top:16px">Buscar exercício<input id="pkQ" autocomplete="off" placeholder="Ex.: supino, remada, agachamento" value="${esc(P.q)}"></label><div class="pk-l" id="pkL">${pkList()}</div><div class="stack"><button class="btn ghost" data-act="pkCancel">Cancelar</button></div></div>`);
}
function vPlanEdit() {
  const p = T.cur.dados.planos.find(x => x.id === ui.pid); if (!p) { ui.pid = null; return vAluno(); }
  return `<div class="ped"><h1 class="so-leitor">Editar ficha</h1><div class="savebar"><button class="voltar" data-act="donePlan">${I("voltar", 18)}${esc(T.cur.aluno.nome.split(' ')[0])}</button><span class="st" id="saveSt">${esc(ui.saving)}</span></div>
  <div class="fields"><label class="f">Nome do treino<input value="${esc(p.name)}" data-pp="name"></label><label class="f">Grupos musculares<input value="${esc(p.focus || '')}" data-pp="focus" placeholder="Ex.: peito e tríceps"></label></div>
  <div class="list">${p.ex.map((e, xi) => { const src = gifSrc(e);
    return `<div class="card exe"><div class="ac"><label class="f">Exercício ${xi + 1}<input class="ex-name" autocomplete="off" value="${esc(e.name)}" data-pe="name" data-xi="${xi}" placeholder="Digite para buscar"></label><div class="sug" id="sug${xi}" hidden></div></div>
    <div class="mini-gif">${src ? (isVid(src) ? `<video src="${esc(src)}" muted playsinline autoplay loop></video>` : `<img src="${esc(src)}" alt="">`) : `<div class="ph">sem GIF</div>`}<div class="acts"><label class="btn ghost small" style="display:grid;place-items:center;position:relative">${okUrl(e.gif) ? 'Trocar GIF ou vídeo' : 'Enviar GIF ou vídeo'}<input type="file" accept="image/gif,image/*,video/mp4,video/quicktime" data-up="${xi}" style="position:absolute;opacity:0;width:1px;height:1px"></label>${okUrl(e.gif) ? `<button class="btn ghost small" data-act="gifReset" data-xi="${xi}">Usar padrão</button>` : ''}</div></div>
    <div class="spt"><div class="sp-h"><span>Série</span><span>Reps</span><span>kg</span><span>Método</span></div>
    ${spOf(e).map((x, si) => `<div class="sp-r"><b>${si + 1}</b><input value="${esc(x.reps)}" data-ps="reps" data-xi="${xi}" data-si="${si}" aria-label="Reps da série ${si + 1}" placeholder="10"><input inputmode="decimal" value="${esc(x.kg || '')}" data-ps="kg" data-xi="${xi}" data-si="${si}" aria-label="Carga da série ${si + 1}" placeholder="kg"><select data-ps="m" data-xi="${xi}" data-si="${si}" aria-label="Método da série ${si + 1}">${methodOpts(x.m)}</select>${x.m && x.m !== 'normal' ? `<input class="sp-md" value="${esc(x.md || '')}" data-ps="md" data-xi="${xi}" data-si="${si}" placeholder="Detalhe do método (ex.: 2 drops de 20%)">` : ''}</div>`).join('')}
    <div class="ex-f"><button class="link" data-act="spAdd" data-xi="${xi}">Adicionar série</button>${spOf(e).length > 1 ? `<button class="link mute" data-act="spDel" data-xi="${xi}">Remover série</button>` : ''}</div></div>
    <label class="f">Descanso entre séries (segundos)<input inputmode="numeric" value="${esc(e.rest)}" data-pe="rest" data-xi="${xi}"></label>${spOf(e).some(x => num(x.rest)) ? `<p class="note" data-dsp="${xi}">Por série: ${spOf(e).map(x => dscSerie(e, x)).join(', ')} s. Mudar aqui vale para todas.</p>` : ''}
    ${(() => { const L = gruposLib(e.name), g1 = L ? L[0] : e.g, g2 = L ? (L[1] || '') : e.g2; return `<div class="g2f"><label class="f">Grupo muscular<select data-pe="g" data-xi="${xi}">${grupoOpts(e.name, g1)}</select></label><label class="f">2º grupo (opcional)<select data-pe="g2" data-xi="${xi}">${g2Opts(g2)}</select></label></div><p class="note g-nota">Ao trocar os grupos, o exercício passa a contar para eles no volume semanal de todos os alunos.</p>`; })()}
    <label class="f">Orientações para o aluno<textarea data-pe="ori" data-xi="${xi}" rows="2" placeholder="Ex.: escápulas encaixadas, descer em 3s">${esc(e.ori || '')}</textarea></label>
    <div class="exe-a"><button class="icon" data-act="mv" data-xi="${xi}" data-v="-1" aria-label="Subir">${I("subir", 18)}</button><button class="icon" data-act="mv" data-xi="${xi}" data-v="1" aria-label="Descer">${I("descer", 18)}</button><span style="flex:1"></span><button class="btn ghost small" data-act="pkOpen" data-mode="plan" data-i="${xi}">Substituir</button><button class="btn danger small" data-act="rmExAsk" data-xi="${xi}">Excluir</button></div></div>`; }).join('')}</div>
  <button class="btn ghost wide" style="margin-top:16px" data-act="planAddEx">Adicionar exercício</button>
  <div class="row2"><button class="btn danger" data-act="delPlan">Excluir</button><button class="btn pri" data-act="donePlan">Concluir</button></div></div>`;
}

/* ================= treinador: biblioteca de exercícios ================= */
function libItens() {
  const L = GL.map(([f, pt]) => { const o = libBase(f); const nome = (o && o.nome) || pt; return { key: 'b:' + f, base: f, row: o, nome, grupo: (o && o.grupo) || GMAP[f] || grupoDe(pt, ''), grupo2: (o && o.grupo2) || '', img: (o && okUrl(o.midia)) ? o.midia : 'gifs/' + f + '.gif', proprio: false, editado: !!o, oculto: !!(o && o.oculto) }; });
  LIBX.filter(x => !x.base).forEach(x => L.push({ key: 'c:' + x.id, base: null, row: x, nome: x.nome, grupo: x.grupo || grupoDe(x.nome, ''), grupo2: x.grupo2 || '', img: okUrl(x.midia) ? x.midia : (libGif(x.nome) ? 'gifs/' + libGif(x.nome) + '.gif' : null), proprio: true, editado: false, oculto: !!x.oculto }));
  return L.filter(x => !(x.row && x.row.excluido)).sort((a, b) => a.nome.localeCompare(b.nome, 'pt'));
}
const libExcluidos = () => LIBX.filter(x => x.base && x.excluido).map(x => ({ id: x.id, base: x.base, nome: x.nome || ((GL.find(g => g[0] === x.base) || [])[1]) || x.base })).sort((a, b) => a.nome.localeCompare(b.nome, 'pt'));
const midiaTag = (src, cls) => src ? (isVid(src) ? `<video class="${cls || ''}" src="${esc(src)}" muted playsinline loop autoplay preload="metadata"></video>` : `<img class="${cls || ''}" src="${esc(src)}" alt="" loading="lazy">`) : `<div class="${cls || ''} ph">sem mídia</div>`;
function vBiblio() {
  if (ui.bt === 'metodos') return vMetodos();
  const q = norm(ui.bq || '').trim(), g = ui.bg || '';
  const all = libItens(), L = all.filter(x => (!g || x.grupo === g || x.grupo2 === g) && (!q || norm(x.nome).includes(q)));
  const grupos = [...new Set(all.map(x => x.grupo))].sort((a, b) => a.localeCompare(b, 'pt'));
  return `<header class="top tr-top" style="justify-content:space-between"><button class="voltar" data-act="backAlunos">${I("voltar", 18)}Alunos</button><button class="btn pri small" data-act="libNovo">Novo exercício</button></header>
  <header class="ttl"><img class="mark" src="mark.png" alt="Mantovani Team"><h1>Exercícios</h1></header>
  ${bibSeg('ex')}<div class="lib-bar"><label class="f lib-q">Buscar<input id="bq" autocomplete="off" value="${esc(ui.bq || '')}" placeholder="Nome do exercício"></label><label class="f">Grupo<select id="bg"><option value="">Todos</option>${grupos.map(x => `<option${x === g ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select></label><button class="btn pri lib-novo" data-act="libNovo">Novo exercício</button></div>
  <p class="muted sm" style="margin:0 0 12px">${L.length} de ${all.length} exercícios · ${all.filter(x => x.proprio).length} criados por você</p>
  <div class="lib-g">${L.map(x => `<button class="card lib-i${x.oculto ? ' off' : ''}" data-act="libEdit" data-k="${esc(x.key)}">${midiaTag(x.img, 'lib-m')}<span class="lib-t"><b>${esc(U(x.nome))}</b><small>${esc(x.grupo)}${x.grupo2 ? ' + ' + esc(x.grupo2) : ''}</small>${x.proprio ? '<i class="lib-b">Seu</i>' : x.oculto ? '<i class="lib-b">Oculto</i>' : x.editado ? '<i class="lib-b">Editado</i>' : ''}</span></button>`).join('') || '<div class="card empty">Nenhum exercício encontrado.</div>'}</div>${libExcluidos().length ? `<button class="link mute" style="display:block;margin:20px auto 0" data-act="libExcluidos">Excluídos (${libExcluidos().length}) · Restaurar</button>` : ''}`;
}
const bibSeg = at => `<div class="seg" style="margin-bottom:16px">${[['ex', 'Exercícios'], ['metodos', 'Métodos']].map(([k, l]) => `<button class="${k === at ? 'on' : ''}" data-act="bibTab" data-v="${k}" aria-pressed="${k === at}">${l}</button>`).join('')}</div>`;
function vMetodos() {
  const pad = METHODS.filter(m => !String(m[0]).startsWith('c_')), meus = MX.filter(x => !x.base).sort((a, b) => a.nome.localeCompare(b.nome, 'pt'));
  const linha = (nome, desc, extra) => `<span class="mx-t"><b>${esc(nome)}</b>${desc ? `<small>${esc(desc)}</small>` : ''}</span>${extra || ''}`;
  return `<header class="top tr-top" style="justify-content:space-between"><button class="voltar" data-act="backAlunos">${I("voltar", 18)}Alunos</button><button class="btn pri small" data-act="mxNovo">Novo método</button></header>
  <header class="ttl"><img class="mark" src="mark.png" alt="Mantovani Team"><h1>Métodos</h1></header>
  ${bibSeg('metodos')}
  <p class="muted sm" style="margin:0 0 12px">Os métodos que você criar aparecem na ficha, ao escolher o método de cada série, e o aluno vê o nome e a descrição durante o treino.</p>
  <h3 class="mx-h">Seus métodos</h3>
  ${meus.length ? `<div class="card mx-l">${meus.map(x => `<button class="mx-i" data-act="mxEdit" data-id="${esc(x.id)}">${linha(x.nome, x.descricao, '<span class="chev">${I("ir", 18)}</span>')}</button>`).join('')}</div>` : `<div class="card empty">Nenhum método criado ainda.<div style="margin-top:12px"><button class="btn pri small" data-act="mxNovo">Criar método</button></div></div>`}
  <h3 class="mx-h">Métodos padrão</h3>
  <p class="muted sm" style="margin:0 0 8px">Toque em um método para mudar o nome ou a descrição.</p><div class="card mx-l">${pad.map(m => `<button class="mx-i" data-act="mxEditBase" data-id="${esc(m[0])}">${linha(m[1], m[2], `${mxBase(m[0]) ? '<i class="lib-b">Editado</i>' : ''}<span class="chev">${I("ir", 18)}</span>`)}</button>`).join('')}</div>`;
}
function mxSheet() {
  const D = ui.mxEd || { nome: '', descricao: '' };
  const orig = D.base ? METHODS_BASE.find(m => m[0] === D.base) : null;
  sheet(`<h2>${D.id || D.base ? 'Editar método' : 'Novo método'}</h2>${orig ? `<p class="muted sm">Método padrão${D.row ? ` (original: ${esc(orig[1])})` : ''}. A mudança vale para todas as fichas e aparece para os alunos.</p>` : ''}
  <label class="f">Nome do método<input id="mxNome" maxlength="40" value="${esc(D.nome)}" placeholder="Ex.: FST-7, Pico de contração"></label>
  <label class="f">Descrição<textarea id="mxDesc" rows="4" maxlength="400" placeholder="Como o aluno deve executar. Ex.: 7 séries de 10 a 12 reps com 30 a 45 s de descanso">${esc(D.descricao || '')}</textarea></label>
  <div class="stack"><button class="btn pri" data-act="mxSalvar">Salvar</button>${D.base ? (D.row ? '<button class="btn ghost" data-act="mxRestaurar">Voltar ao original</button>' : '') : D.id ? '<button class="btn ghost" data-act="mxExcluir">Excluir método</button>' : ''}<button class="link mute" data-act="close">Cancelar</button></div>`);
  setTimeout(() => { const i = $('#mxNome'); if (i && !D.id && !D.base) i.focus(); }, 60);
}
function ajSheet(keep) {
  const A2 = ui.aj, e = S.active && S.active.ex[A2.ei]; if (!e) return;
  const opt = cur => METHODS.map(m => `<option value="${esc(m[0])}"${m[0] === (cur || 'normal') ? ' selected' : ''}>${esc(m[1])}</option>`).join('');
  const nm = esc(String(ME.aluno.nome || '').split(' ')[0]);
  sheet(`<h2>Ajustar ${esc(U(e.name))}</h2>
  <label class="f">Descanso de todas as séries (segundos)<input data-aj="todas" inputmode="numeric" value="${esc(A2.rest)}" placeholder="Varia por série"></label>
  <div class="aj-l">${A2.sets.map((x, i) => `<div class="aj-s" role="group" aria-label="Série ${i + 1}"><div class="aj-t"><b>Série ${i + 1}</b>${x.done ? '<span class="muted sm">feita</span>' : `<button class="icon" data-act="ajRm" data-si="${i}" aria-label="Remover série ${i + 1}"${A2.sets.length < 2 ? ' disabled' : ''}>${I("fechar", 18)}</button>`}</div>
  <label>Reps (meta)<input data-aj="meta" data-si="${i}" value="${esc(x.meta)}" placeholder="10-12"></label><label>Descanso (s)<input data-aj="rest" data-si="${i}" inputmode="numeric" value="${esc(x.rest)}" placeholder="60"></label><label class="aj-m">Método<select data-aj="m" data-si="${i}">${opt(x.m)}</select></label></div>`).join('')}</div>
  <button class="link" style="margin:8px 0 16px" data-act="ajAdd">${I("mais", 18)}Adicionar série</button>
  <div class="stack"><button class="btn pri" data-act="ajSalvar" data-ficha="1">Salvar para os próximos treinos</button><button class="btn ghost" data-act="ajSalvar">Só neste treino</button><button class="link mute" data-act="close">Cancelar</button></div>
  <p class="muted sm" style="margin:12px 0 0">Nos dois casos o ajuste já vale agora. Salvar para os próximos muda a ficha de ${nm}.</p>`, keep);
}
function cpSheet() {
  const C = ui.cp, n = C.sel.filter(Boolean).length, tem = (T.cur.dados.planos || []).length;
  sheet(`<h2>Copiar de ${esc(C.de)}</h2><p class="muted sm">Escolha os treinos que vão para ${esc(T.cur.aluno.nome)}.</p>
  <div class="card mx-l cp-l">${C.planos.map((p, i) => `<button class="mx-i cp-i${C.sel[i] ? ' on' : ''}" data-act="cpTog" data-i="${i}" aria-pressed="${C.sel[i]}"><span class="cp-ck" aria-hidden="true"></span><span class="mx-t"><b>${esc(p.name)}</b><small>${esc(p.focus || '')}${p.focus ? ' · ' : ''}${p.ex.length} ${p.ex.length === 1 ? 'exercício' : 'exercícios'}</small></span></button>`).join('')}</div>
  <button class="link" style="margin:8px 0 16px" data-act="cpTodos">${C.sel.every(Boolean) ? 'Desmarcar todos' : 'Marcar todos'}</button>
  ${tem ? `<div class="seg" style="margin-bottom:8px">${[['add', 'Adicionar aos atuais'], ['sub', 'Substituir os atuais']].map(([k, l]) => `<button class="${C.modo === k ? 'on' : ''}" data-act="cpModo" data-v="${k}" aria-pressed="${C.modo === k}">${l}</button>`).join('')}</div>
  <p class="muted sm" style="margin:0 0 16px">${C.modo === 'add' ? `Os ${tem} treinos atuais de ${esc(T.cur.aluno.nome)} continuam. Se o nome repetir, a cópia recebe a próxima letra livre.` : `Os ${tem} treinos atuais de ${esc(T.cur.aluno.nome)} serão apagados.`}</p>` : ''}
  <div class="stack"><button class="${C.modo === 'sub' && tem ? 'btn danger' : 'btn pri'}" data-act="cpOk"${n ? '' : ' disabled'}>${n ? `Copiar ${n} ${n === 1 ? 'treino' : 'treinos'}` : 'Escolha os treinos'}</button><button class="link mute" data-act="close">Cancelar</button></div>`);
}
function libSheet() {
  const D = ui.lb, padrao = !!D.base, gl = padrao ? GL.find(x => x[0] === D.base) : null;
  const prev = okUrl(D.midia) ? D.midia : padrao ? 'gifs/' + D.base + '.gif' : null;
  sheet(`<h2>${D.id || padrao ? 'Editar exercício' : 'Novo exercício'}</h2>${padrao ? `<p class="muted sm">Exercício da biblioteca padrão${gl && D.nome !== gl[1] ? ` (original: ${esc(gl[1])})` : ''}. Os treinos que já usam este exercício continuam com o nome que foi salvo neles.</p>` : ''}
  <div class="lib-prev" id="lbPrev">${midiaTag(prev, 'lib-pm')}</div>
  <div class="lib-up"><label class="btn ghost small" style="position:relative">${prev ? 'Trocar arquivo' : 'Enviar arquivo'}<input type="file" accept="image/gif,image/*,video/mp4,video/quicktime" data-libup="1" style="position:absolute;inset:0;opacity:0"></label>${okUrl(D.midia) ? `<button class="link mute" data-act="libSemMidia">${padrao ? 'Voltar ao GIF padrão' : 'Remover arquivo'}</button>` : ''}<span class="muted sm" id="lbUpSt" style="margin:0"></span></div>
  <div class="fields" style="margin-top:16px"><label class="f">Nome<input data-lb="nome" value="${esc(D.nome || '')}" placeholder="Ex.: Remada cavalinho com apoio"></label>
  <div class="g2f"><label class="f">Grupo muscular<select data-lb="grupo">${GRUPOS.map(g => `<option${g === D.grupo ? ' selected' : ''}>${g}</option>`).join('')}</select></label><label class="f">2º grupo (opcional)<select data-lb="grupo2">${g2Opts(D.grupo2)}</select></label></div>
  <label class="f">Outros nomes para a busca<input data-lb="apelidos" value="${esc(D.apelidos || '')}" placeholder="Separados por vírgula. Ex.: T-bar, remada T"></label></div>
  <div class="stack"><button class="btn pri" data-act="libSalvar">Salvar</button>${padrao ? `<button class="btn ghost" data-act="libOcultar">${D.oculto ? 'Mostrar na busca' : 'Ocultar da busca'}</button><button class="btn danger" data-act="libExcluir">Excluir exercício</button>${D.id ? '<button class="link mute" data-act="libRestaurar">Restaurar original</button>' : ''}` : D.id ? '<button class="btn danger" data-act="libExcluir">Excluir exercício</button>' : ''}<button class="btn ghost" data-act="close">Cancelar</button></div>`);
}
async function libGravar(extra) {
  const D = { ...ui.lb, ...(extra || {}) }; const nome = UP((D.nome || '').trim()); if (!nome) return toast('Dê um nome ao exercício.');
  if (!D.base && LIBX.some(x => !x.base && x.id !== D.id && norm(x.nome) === norm(nome))) return toast('Já existe um exercício seu com esse nome.');
  const row = { nome, grupo: D.grupo || null, grupo2: D.grupo2 && D.grupo2 !== D.grupo ? D.grupo2 : null, midia: okUrl(D.midia) ? D.midia : null, apelidos: (D.apelidos || '').trim() || null, oculto: !!D.oculto, excluido: !!D.excluido, base: D.base || null, atualizado_em: new Date().toISOString() };
  try {
    const ant = D.id ? LIBX.find(x => x.id === D.id) : null, velho = ant ? ant.midia : null;
    let r; if (D.id) r = await ok(sb.from('exercicios_lib').update(row).eq('id', D.id).select().single()); else r = await ok(sb.from('exercicios_lib').insert(row).select().single());
    LIBX = LIBX.filter(x => x.id !== r.id).concat([r]); Object.keys(libCache).forEach(k => delete libCache[k]); ui.lb = null; closeSheet(); render(); toast('Exercício salvo.');
    if ((r.midia || null) !== (velho || null) && !r.excluido) { const n = await propagaMidia(velho, r.midia, r.nome); if (n) { toast(`Demonstração atualizada em ${n} ${n === 1 ? 'exercício das fichas' : 'exercícios das fichas'}.`); render(); } }
  } catch (e) { toast('Não consegui salvar: ' + errMsg(e)); }
}

/* ================= render ================= */
/* abertura animada: fica o tempo de completar, sai quando a tela está pronta (ou ao toque) */
function fechaAbertura(agora) {
  const el = document.getElementById('abertura'); if (!el || el.dataset.fim) return;
  el.dataset.fim = '1';
  const falta = agora ? 0 : Math.max(0, 1200 - (performance.now() - (window.abT0 ?? performance.now())));
  setTimeout(() => { el.classList.add('pronto'); setTimeout(() => { el.classList.add('sai'); setTimeout(() => el.remove(), 400); }, 220); }, falta);
}
document.getElementById('abertura')?.addEventListener('click', () => fechaAbertura(true));
setTimeout(() => fechaAbertura(true), 4500);
/* o iPhone não recarrega o app que ficou aberto em segundo plano: depois de 1 min fora, a logo entra de novo (nunca no meio de um treino ou de uma janela aberta) */
let saiuEm = 0;
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') { saiuEm = Date.now(); return; }
  const fora = saiuEm ? Date.now() - saiuEm : 0; saiuEm = 0;
  if (fora < 60000 || !abMolde || document.getElementById('abertura') || S.active || rest || !$('#sheet').hidden || document.body.classList.contains('kb')) return;
  const el = abMolde.cloneNode(true); el.addEventListener('click', () => fechaAbertura(true));
  document.body.appendChild(el); window.abT0 = performance.now(); fechaAbertura();
});
const chartRO = new ResizeObserver(() => drawChart());
/* ================= modo presencial: o treinador conduz o treino do aluno no próprio aparelho ================= */
const presBar = () => `<div class="pres-bar" role="status"><span class="dot on"></span><span>Presencial com <b>${esc(ME.aluno ? ME.aluno.nome : '')}</b></span><button class="link" data-act="presSair">Encerrar</button></div>`;
async function presIniciar(aid) {
  const a = T.alunos.find(x => x.id === aid); if (!a) return;
  ui.presVolta = { aid, atab: ui.atab }; ME.presencial = true; ME.role = 'aluno'; ME.aluno = a;
  S = { plans: [], goal: 4, notes: {}, history: [], active: null }; rest = null; pending = [];
  ui.view = 'loading'; render();
  try { await loadAluno(); ouveSync(); ui.view = 'workout'; render(); scrollTo(0, 0); }
  catch (e) { toast('Não consegui abrir os treinos: ' + errMsg(e)); presFim(); }
}
function presFim() {
  if (Object.keys(notasPend).length) { clearTimeout(estT); pushEstado(); } /* envia antes de sair do aluno */
  notasPend = {};
  const v = ui.presVolta || {}; ME.presencial = false; ME.role = 'treinador'; ME.aluno = null; rest = null; pending = [];
  S = { plans: [], goal: 4, notes: {}, history: [], active: null }; ui.presVolta = null; document.body.classList.remove('pres', 'wk-on');
  if (v.aid) openAluno(v.aid, 'hist'); else { ui.view = 'alunos'; render(); }
}
function render() {
  const v = ui.view, M = $('#main');
  const map = { config: vConfig, login: vLogin, setup: vSetup, senha: vSenha, virar: vVirar, home: vHome, workout: vWorkout, hist: vHist, perfil: vPerfil, fotos: () => ui.ftab === 'medidas' && !ui.nova ? vMedAluno() : X.vFotosAluno(S, ui), anamnese: () => X.vAnamAluno(S, ui), duvidas: () => CH.vAluno(), biblio: vBiblio, cardio: () => CD.vAluno(S), chat: () => CH.vTreinador(), inbox: () => CH.vInbox(T.alunos), alunos: vAlunos, aluno: vAluno,
    semacesso: () => vMsg('Sem acesso', 'Esta conta ainda não está ligada a um treinador. Fale com o seu treinador.'),
    pausado: () => vMsg('Acesso pausado', 'Seu acesso está pausado no momento. Fale com o seu treinador.'),
    loading: () => esqueleto() || `<div class="splash" aria-busy="true" aria-label="Carregando"><i class="sp-fita"></i></div>` };
  /* entrada só quando muda de tela: salvar uma série não faz a página "piscar" de novo */
  const key = (v === 'fotos' ? 'hist' : v) + '|' + (v === 'aluno' ? ui.aid : ''), entra = key !== lastKey; lastKey = key;
  M.classList.remove('enter');
  const novo = (ME.presencial && v !== 'loading' ? presBar() : '') + (map[v] || map.loading)();
  if (!entra && v === 'workout' && S.active && M.firstChild) { const t = document.createElement('div'); t.innerHTML = novo; atualizaFilhos(M, t); }
  else M.innerHTML = novo;
  document.body.classList.toggle('pres', !!ME.presencial);
  if (entra) { void M.offsetWidth; M.classList.add('enter'); }
  document.body.classList.toggle('wk-on', v === 'workout' && !!S.active);
  telaAcesa(v === 'workout' && !!S.active);
  if (v !== 'loading') fechaAbertura();
  depoisDoRender(entra); if (entra) contaNumeros(M);
  /* o campo com foco pode ter sido trocado pela nova tela sem aviso de 'perdeu o foco' (iPhone): devolve a barra de abas */
  const fa = document.activeElement; if (!fa || fa === document.body || !fa.isConnected || !fa.matches('input, textarea')) document.body.classList.remove('kb');
  document.body.classList.toggle('wide', ME.role === 'treinador' && ['alunos', 'aluno', 'inbox', 'chat', 'biblio'].includes(v));
  document.body.classList.toggle('in-chat', ['chat', 'duvidas', 'cardio'].includes(v));
  const sv = ['inbox', 'chat'].includes(v) ? 'inbox' : v === 'biblio' ? 'biblio' : 'alunos'; document.querySelectorAll('#side [data-sv]').forEach(b => b.classList.toggle('on', b.dataset.sv === sv));
  const sw = $('#sideWho'); if (sw) sw.textContent = (ME.treinador && ME.treinador.nome) || NOME_TREINADOR;
  const alunoTabs = ['home', 'workout', 'hist', 'fotos', 'anamnese', 'perfil', 'duvidas', 'cardio'].includes(v);
  $('#tabs').hidden = !alunoTabs;
  const tabV = { fotos: 'hist', perfil: 'home', anamnese: 'home' }[v] || v;
  document.querySelectorAll('.tabs button').forEach(b => { const on = b.dataset.v === tabV; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  chartRO.disconnect(); ['#chart', '#chart2'].forEach(q => { const c = $(q); if (c) chartRO.observe(c); });
  fitText(); spreadText(); X.hydrate(); CH.paintBadges(); if (['chat', 'duvidas'].includes(v)) CH.afterRender();
}
function spreadText(){document.querySelectorAll('.spread').forEach(el=>{const W=el.clientWidth;if(!W)return;el.style.letterSpacing='0px';el.style.fontSize='';const r=document.createRange();r.selectNodeContents(el);let w=r.getBoundingClientRect().width;const base=parseFloat(getComputedStyle(el).fontSize);if(w>W){el.style.fontSize=(base*W/w*0.98)+'px';w=r.getBoundingClientRect().width}const n=[...el.textContent].length;if(n>1){const ls=Math.max(0,(W-w)/(n-1));el.style.letterSpacing=ls+'px'}})}
window.addEventListener('resize',()=>spreadText());if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>spreadText());
function fitText(){document.querySelectorAll('.fit').forEach(el=>{const W=el.parentElement.clientWidth;if(!W)return;el.style.fontSize='100px';const w=el.getBoundingClientRect().width;if(w)el.style.fontSize=(Math.floor(1000*W/w)/10)+'px'})}
window.addEventListener('resize',()=>fitText());if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>fitText());

/* ---------- marcar séries sem a tela pular ----------
   No treino em andamento o app NÃO recria a tela: troca só o que mudou. Recriar tudo removia o campo com o teclado aberto,
   e o iPhone fechava o teclado, rolava a página e deslocava o que é fixo. Conferido por testes/teclado.py. */
const CAMPO_TEXTO = 'input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]), textarea, select';
function atualizaNo(a, b) {
  if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName) { a.replaceWith(b); return; }
  if (a.nodeType !== 1) { if (a.data !== b.data) a.data = b.data; return; }
  /* o mesmo GIF ou vídeo continua tocando */
  if ((a.nodeName === 'IMG' || a.nodeName === 'VIDEO') && a.getAttribute('src') === b.getAttribute('src')) return;
  if (a.nodeName === 'VIDEO') { a.replaceWith(b); return; }
  for (const t of [...a.attributes]) if (!b.hasAttribute(t.name)) a.removeAttribute(t.name);
  for (const t of b.attributes) if (a.getAttribute(t.name) !== t.value) a.setAttribute(t.name, t.value);
  if (a.nodeName === 'TEXTAREA') { if (a.value !== b.value) a.value = b.value; return; }
  if (a.nodeName === 'INPUT') { if (a.value !== b.value) a.value = b.value; return; }
  atualizaFilhos(a, b);
}
function atualizaFilhos(a, b) {
  const A = [...a.childNodes], B = [...b.childNodes];
  B.forEach((n, i) => { if (A[i]) atualizaNo(A[i], n); else a.appendChild(n); });
  for (let i = B.length; i < A.length; i++) A[i].remove();
}
/* fecha o teclado do jeito certo: o campo perde o foco antes de a tela mudar */
function soltaTeclado() { const a = document.activeElement; if (a && a.matches && a.matches(CAMPO_TEXTO)) a.blur(); }
function keepRender() {
  soltaTeclado(); const parcial = ui.view === 'workout' && S.active && lastKey.startsWith('workout|'), y = scrollY;
  render(); if (!parcial) scrollTo(0, y); /* no treino não rola: o iPhone ainda está fechando o teclado */
}
/* números da tela sobem de 0 até o valor ao entrar (quem pediu menos movimento no celular vê o valor direto) */
function contaNumeros(root) {
  try { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; } catch (e) { return; }
  root.querySelectorAll('[data-conta]').forEach(el => {
    const t = el.firstChild; if (!t || t.nodeType !== 3) return;
    const m = t.nodeValue.match(/^([\d.]+)(,\d+)?(%?)$/); if (!m) return;
    const alvo = Number(m[1].replace(/\./g, '') + (m[2] ? '.' + m[2].slice(1) : '')), casas = m[2] ? 1 : 0, suf = m[3];
    if (!(alvo > 0)) return;
    const t0 = performance.now(), D = 900, f = v => v.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas }) + suf;
    const passo = agora => { const k = Math.min(1, (agora - t0) / D), e = 1 - Math.pow(1 - k, 3); t.nodeValue = f(k < 1 ? Math.round(alvo * e * 10 ** casas) / 10 ** casas : alvo); if (k < 1 && t.isConnected) requestAnimationFrame(passo); };
    t.nodeValue = f(0); requestAnimationFrame(passo);
  });
}
/* abrindo o app já logado: contorno da tela que vai aparecer, no lugar da tela de abertura */
function esqueleto() {
  try { if (!Object.keys(localStorage).some(k => /^sb-.*-auth-token$/.test(k))) return ''; } catch (e) { return ''; }
  let papel = 'aluno'; try { papel = localStorage.getItem('mt:papel') || 'aluno'; } catch (e) { }
  if (papel === 'treinador') return `<div class="sk-wrap sk-boot" aria-busy="true" aria-label="Carregando"><div class="skh"><div class="sk sk-tit"></div><div class="sk sk-pill"></div></div><div class="sk sk-busca"></div>${'<div class="sk sk-row"></div>'.repeat(6)}</div>`;
  return `<div class="sk-wrap sk-boot" aria-busy="true" aria-label="Carregando"><div class="skh"><div class="sk sk-logo"></div><div class="sk sk-pill"></div></div><div class="sk sk-hero"></div><div class="sk sk-stats"></div><div class="sk sk-card"></div><div class="sk sk-card sk-short"></div></div>`;
}

/* ================= movimento ================= */
let lastKey = '';
const barW = new Map();
let miniIO = null;
function depoisDoRender(entra) {
  const anima = !calmo.matches;
  /* barras: na entrada enchem do zero; nas atualizações saem do valor anterior */
  document.querySelectorAll('.bar>i, .cd-segs').forEach(el => {
    if (el.classList.contains('cd-segs')) { if (entra && anima) el.classList.add('fill'); return; }
    const alvo = el.style.width, k = el.dataset.k, antes = k ? barW.get(k) : null;
    if (k) barW.set(k, alvo);
    if (!anima || el.id === 'restBar') return;
    const de = entra ? '0%' : antes; if (de == null || de === alvo) return;
    el.style.transition = 'none'; el.style.width = de; void el.offsetWidth; el.style.transition = ''; el.style.width = alvo;
  });
  /* anel da meta desenha até o valor */
  if (entra && anima) document.querySelectorAll('.ring svg circle:nth-of-type(2)').forEach(c => {
    const alvo = c.getAttribute('stroke-dashoffset'), cheio = c.getAttribute('stroke-dasharray');
    c.style.strokeDashoffset = cheio; void c.getBoundingClientRect(); requestAnimationFrame(() => { c.style.transition = 'stroke-dashoffset .9s cubic-bezier(.22,1,.36,1) .12s'; c.style.strokeDashoffset = alvo; });
  });
  /* opções selecionadas anunciadas para leitores de tela */
  document.querySelectorAll('#main .seg button').forEach(b => b.setAttribute('aria-pressed', b.classList.contains('on')));
  /* vídeos de execução: garante o mudo (exigência do iPhone para tocar sozinho) e avisa se o formato não abre no aparelho */
  document.querySelectorAll('#main video, #sheet video').forEach(v => {
    if (v.dataset.ok) return; v.dataset.ok = '1'; v.muted = true; v.defaultMuted = true; v.setAttribute('playsinline', '');
    const p = v.play && v.play(); if (p && p.catch) p.catch(() => { });
    v.addEventListener('error', () => { const d = document.createElement('div'); d.className = (v.className || '') + ' vid-err'; d.textContent = 'Este vídeo não abre neste aparelho. Envie em MP4 ou grave no iPhone em “Mais compatível”.'; v.replaceWith(d); }, { once: true });
  });
  /* moldura do GIF/vídeo no treino: assume a proporção real da mídia (horizontal, quadrada ou vertical) */
  document.querySelectorAll('.gif img, .gif video').forEach(m => {
    const box = m.closest('.gif'); if (!box) return;
    const fit = () => { const w = m.naturalWidth || m.videoWidth, h = m.naturalHeight || m.videoHeight; if (!w || !h) return; box.style.setProperty('--ar', w + '/' + h); guardaAR(box.dataset.src, w, h); };
    if ((m.naturalWidth || m.videoWidth)) fit(); else m.addEventListener(m.tagName === 'VIDEO' ? 'loadedmetadata' : 'load', fit, { once: true });
  });
  /* GIFs: brilho de carregamento até a imagem chegar */
  document.querySelectorAll('.gif img, .pv-i img, .lib-m, .mini-gif img').forEach(img => {
    if (img.tagName !== 'IMG' || img.complete) return;
    const box = img.closest('.gif') || img; box.classList.add('ld');
    const ok = () => box.classList.remove('ld'); img.addEventListener('load', ok, { once: true }); img.addEventListener('error', ok, { once: true });
  });
  /* barra compacta do treino aparece quando o cabeçalho sai da tela */
  if (miniIO) { miniIO.disconnect(); miniIO = null; }
  const wh = $('.wk-head');
  if (!wh) { document.body.classList.remove('wk-mini-on'); return; }
  if ('IntersectionObserver' in window) { miniIO = new IntersectionObserver(([en]) => document.body.classList.toggle('wk-mini-on', !en.isIntersecting && en.boundingClientRect.top < 0), { threshold: 0 }); miniIO.observe(wh); }
}
function drawChart() { drawSvg($('#chart'), ui.pts); drawBars($('#chart2'), ui.pts2 || []); }
const dd = t => { const d = new Date(t); return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0'); };
const TX = 'fill="#8e8e94" font-size="12" font-family="Barlow,sans-serif" style="font-variant-numeric:tabular-nums"';
function smooth(pts) {
  if (pts.length < 3) return pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('');
  const n = pts.length, dx = [], m = [], t = [];
  for (let i = 0; i < n - 1; i++) { dx[i] = pts[i + 1][0] - pts[i][0]; m[i] = (pts[i + 1][1] - pts[i][1]) / (dx[i] || 1); }
  t[0] = m[0]; t[n - 1] = m[n - 2]; for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2;
  let d = 'M' + pts[0][0].toFixed(1) + ',' + pts[0][1].toFixed(1);
  for (let i = 0; i < n - 1; i++) { const h = dx[i] / 3; d += `C${(pts[i][0] + h).toFixed(1)},${(pts[i][1] + t[i] * h).toFixed(1)} ${(pts[i + 1][0] - h).toFixed(1)},${(pts[i + 1][1] - t[i + 1] * h).toFixed(1)} ${pts[i + 1][0].toFixed(1)},${pts[i + 1][1].toFixed(1)}`; }
  return d;
}
/* escala "redonda": passos de 1, 2, 2,5 ou 5 × 10^n, para os números do eixo ficarem fáceis de ler */
function escala(lo, hi, n) {
  if (hi <= lo) { hi = lo + 1; } const bruto = (hi - lo) / (n || 4), mag = Math.pow(10, Math.floor(Math.log10(bruto)));
  const passo = [1, 2, 2.5, 5, 10].map(k => k * mag).find(k => k >= bruto) || 10 * mag;
  const a = Math.floor(lo / passo) * passo, b = Math.ceil(hi / passo) * passo, t = []; for (let v = a; v <= b + passo / 2; v += passo) t.push(+v.toFixed(6));
  return { lo: a, hi: b, t };
}
const rotuloKg = v => v >= 1000 ? (v % 1000 ? fmt(Math.round(v / 100) / 10) : fmt(v / 1000)) + ' mil' : fmt(v);
/* quais datas aparecem embaixo: todas quando cabem; senão, de tantas em tantas a partir da mais recente, sempre no mesmo intervalo */
function marcasX(n, cabe) { const st = n <= cabe ? 1 : Math.ceil(n / cabe), r = []; for (let k = n - 1; k >= 0; k -= st) r.unshift(k); return r; }
/* contorno na cor do cartão: separa o texto da linha de grade que passa atrás */
const HALO = 'stroke="#19191b" stroke-width="4" stroke-linejoin="round" paint-order="stroke"';
function drawSvg(s, P) {
  if (!s) return; const W = s.clientWidth, H = s.clientHeight; if (!W || !P.length) { s.innerHTML = ''; return; }
  let lo = Math.min(...P.map(p => p.y)), hi = Math.max(...P.map(p => p.y)); if (lo === hi) { lo -= 5; hi += 5; } const pad = (hi - lo) * .08; const E = escala(Math.max(0, lo - pad), hi + pad, 5);
  s.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const R = 8, Tp = 32, B = 34, L = 12 + 7.5 * Math.max(...E.t.map(v => rotuloKg(v).length));
  const PX = 26, x = i => P.length === 1 ? (L + W - R) / 2 : L + PX + i * (W - L - R - 2 * PX) / (P.length - 1), y = v => Tp + (E.hi - v) / (E.hi - E.lo) * (H - Tp - B);
  const pts = P.map((p, i) => [x(i), y(p.y)]), line = smooth(pts);
  const ticks = E.t.map(v => `<line x1="${L}" x2="${W - R}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" stroke="#ededed" stroke-opacity="${v === E.lo ? .18 : .08}"/><text x="${L - 8}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end" ${TX}>${rotuloKg(v)}</text>`).join('') + `<text x="${L - 8}" y="${Tp - 16}" text-anchor="end" ${TX}>kg</text>`;
  const cabe = Math.max(2, Math.min(8, Math.floor((W - L - R - 2 * PX) / 35) + 1));
  const xs = marcasX(P.length, cabe).map(i => `<text x="${x(i).toFixed(1)}" y="${H - 10}" text-anchor="middle" ${TX}>${dd(P[i].t)}</text>`).join('');
  let bi = 0; P.forEach((p, i) => { if (p.y >= P[bi].y) bi = i; });
  const bx = x(bi), by = y(P[bi].y), anc = bx > W - 80 ? 'end' : bx < L + 60 ? 'start' : 'middle';
  const rec = `<line x1="${bx}" x2="${bx}" y1="${by}" y2="${H - B}" stroke="rgba(255,222,0,.35)" stroke-dasharray="2 3"/><text x="${bx}" y="${by - 12}" text-anchor="${anc}" fill="#ffde00" font-size="12" font-weight="600" font-family="Barlow,sans-serif" ${HALO}>Recorde ${fmt(P[bi].y)} kg</text>`;
  const dots = P.map((p, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(p.y).toFixed(1)}" r="${i === bi ? 4.5 : 3}" fill="${i === bi ? '#ffde00' : i === P.length - 1 ? '#ededed' : '#19191b'}" stroke="${i === bi ? '#19191b' : '#ffde00'}" stroke-width="${i === bi ? 2 : 1.5}"><title>${dd(p.t)}: ${fmt(p.y)} kg</title></circle>`).join('');
  s.innerHTML = `<defs><linearGradient id="ga" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffde00" stop-opacity=".16"/><stop offset="1" stop-color="#ffde00" stop-opacity="0"/></linearGradient></defs>${ticks}${P.length > 1 ? `<path d="${line}L${x(P.length - 1)},${H - B}L${x(0)},${H - B}Z" fill="url(#ga)"/><path d="${line}" fill="none" stroke="#ffde00" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>` : ''}${rec}${dots}${xs}`;
}
/* barra com canto arredondado só no topo: a base assenta reta na linha do zero */
const topo = (x, y, w, h) => { const r = Math.min(3, h, w / 2), f = v => v.toFixed(1); return `M${f(x)},${f(y + h)}V${f(y + r)}Q${f(x)},${f(y)} ${f(x + r)},${f(y)}H${f(x + w - r)}Q${f(x + w)},${f(y)} ${f(x + w)},${f(y + r)}V${f(y + h)}Z`; };
function drawBars(s, P) {
  if (!s) return; const W = s.clientWidth, H = s.clientHeight; if (!W || !P.length) { s.innerHTML = ''; return; }
  const mxB = Math.max(...P.map(p => p.y)) || 1, E = escala(0, mxB, 4), Tp = 28, B = 34, PX = 6, L = 12 + 7.5 * Math.max(...E.t.map(v => rotuloKg(v).length)), R = 8;
  s.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const bw = (W - L - R - 2 * PX) / P.length, w = Math.min(28, bw * .62), y = v => Tp + (1 - v / E.hi) * (H - Tp - B);
  const ticks = E.t.map(v => `<line x1="${L}" x2="${W - R}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" stroke="#ededed" stroke-opacity="${v ? .08 : .18}"/><text x="${L - 8}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end" ${TX}>${rotuloKg(v)}</text>`).join('');
  const cabe = bw >= 33 ? P.length : Math.max(2, Math.floor((W - L - R - 2 * PX) / 40));
  /* valor em cima da barra só quando cabe; senão, só na última e na maior */
  const lv = p => rotuloKg(Math.round(p.y / 100) * 100), cabeV = P.every(p => lv(p).length * 6.2 <= bw - 2), mxI = P.findIndex(p => p.y === mxB);
  const mx = new Set(marcasX(P.length, cabe));
  s.innerHTML = ticks + P.map((p, i) => { const cx = L + PX + bw * i + bw / 2, last = i === P.length - 1, h = Math.max(2, H - B - y(p.y)); return `<path d="${topo(cx - w / 2, H - B - h, w, h)}" fill="${last ? '#ffde00' : '#3a3a3e'}"><title>${p.lab}: ${fmt(p.y)} kg</title></path>${cabeV || last || i === mxI ? `<text x="${cx}" y="${(H - B - h - 6).toFixed(1)}" text-anchor="middle" fill="${last ? '#ffde00' : '#a1a1a6'}" font-size="12" font-weight="600" font-family="Barlow,sans-serif" ${HALO} style="font-variant-numeric:tabular-nums">${lv(p)}</text>` : ''}${mx.has(i) ? `<text x="${cx}" y="${H - 10}" text-anchor="middle" ${TX}>${p.lab}</text>` : ''}`; }).join('');
}

/* ================= descanso ================= */
function tom(f, t0, dur, vol) { const g = ac.createGain(), os = ac.createOscillator(); os.type = 'sine'; os.frequency.value = f; g.gain.setValueAtTime(.0001, ac.currentTime + t0); g.gain.exponentialRampToValueAtTime(vol, ac.currentTime + t0 + .015); g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + t0 + dur); os.connect(g).connect(ac.destination); os.start(ac.currentTime + t0); os.stop(ac.currentTime + t0 + dur + .05); }
/* som do descanso: sessão de áudio "ambient" mistura com a música do Spotify (não pausa); o áudio só fica ativo durante o bipe */
let acDorme = 0;
function audioSessao() { try { if (navigator.audioSession && navigator.audioSession.type !== 'ambient') navigator.audioSession.type = 'ambient'; } catch (e) { } }
function audioOk() { audioSessao(); try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'running') ac.suspend(); } catch (e) { } }
function acliga(ms) { audioSessao(); if (!ac) return false; try { clearTimeout(acDorme); if (ac.state !== 'running') ac.resume(); acDorme = setTimeout(() => { try { ac.suspend(); } catch (e) { } }, ms); } catch (e) { } return true; }
function bip() { try { if (!acliga(600)) return; tom(1046, 0, .09, .35); } catch (e) { } }
function beep() { try { if (!acliga(1500)) return; tom(880, 0, .18, .7); tom(1175, .2, .18, .7); tom(1568, .4, .45, .8); } catch (e) { } try { if (navigator.vibrate) navigator.vibrate([250, 120, 250, 120, 400]); } catch (e) { } }
let restFim = 0, restBip = 0;
function tick() {
  if (S.active) { const c = clock(duracao(S.active)); document.querySelectorAll('[data-clock]').forEach(el => setTn(el, c)); }
  const el = $('#rest');
  if (restFim) { if (Date.now() < restFim && ui.view === 'workout') return; restFim = 0; el.classList.remove('fim'); }
  if (!rest || ui.view !== 'workout') { el.hidden = true; if (!rest) return; }
  const left = rest.end - Date.now();
  if (left <= 0) {
    rest = null; restBip = 0; dscAgendado = false; dscFim = 0; beep();
    if (ui.view === 'workout') { el.hidden = false; el.classList.add('fim'); $('#restT').textContent = 'Próxima série'; $('#restBar').style.width = '0%'; restFim = Date.now() + 3500; }
    else toast('Descanso encerrado. Hora da próxima série');
    return;
  }
  const sec = Math.ceil(left / 1000); if (sec <= 3 && sec !== restBip) { restBip = sec; bip(); }
  if (ui.view === 'workout') { el.hidden = false; setTn($('#restT'), clock(left + 999)); $('#restBar').style.width = Math.min(100, left / (rest.total * 1000) * 100) + '%'; }
  { const rn = $('#restN'), rx = $('#restX'); if (rn && rx) { let tx = '', nx = ''; try { const c = proximaSerie(S.active); if (c) { const [ei, si] = c.split(':').map(Number), e = S.active.ex[ei], x = e.sets[si]; nx = U(e.name); tx = `Série ${si + 1} · ${fmt(num(x.kg))} kg × ${num(x.reps) || x.meta || '—'}`; } } catch (er) { } if (rn.textContent !== tx) rn.textContent = tx; if (rx.textContent !== nx) rx.textContent = nx; } }
}
setInterval(tick, 250);

/* ================= aviso de descanso com o app fora da tela =================
   Ao sair da tela (bloquear o celular, trocar de app) com descanso correndo, o servidor agenda
   uma notificação push para o fim do descanso. Ao voltar, o aviso é cancelado e o app assume. */
let tokDsc = '', dscAgendado = false;
const dscOk = () => !window.SUPA_LIB && sb && ME.role === 'aluno' && CH.notifEstado() === 'ativo';
async function pegaToken() { try { const { data } = await sb.auth.getSession(); tokDsc = (data && data.session && data.session.access_token) || ''; } catch (e) { } }
function proximaMsg() {
  const a = S.active; if (!a) return '';
  const c = proximaSerie(a); if (c) { const [ei, si] = c.split(':').map(Number), e = a.ex[ei]; return `Série ${si + 1} de ${e.sets.length} · ${U(e.name)}`; }
  return 'Hora da próxima série';
}
function enviaDsc(corpo) { if (!tokDsc) return; try { fetch(SUPABASE_URL + '/functions/v1/descanso', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tokDsc, apikey: SUPABASE_ANON_KEY }, body: JSON.stringify(corpo) }).catch(() => { }); } catch (e) { } }
/* o aviso é agendado assim que o descanso começa e vale mesmo com o app aberto; só é cancelado se o descanso for pulado ou o treino acabar */
let dscFim = 0, dscMsg = '';
function dscAgenda() { if (!rest || !dscOk() || rest.end - Date.now() < 2500) return; const m = proximaMsg(); if (dscFim === rest.end && dscMsg === m) return; enviaDsc({ acao: 'agendar', fim: rest.end, titulo: 'Descanso encerrado', corpo: m }); dscAgendado = true; dscFim = rest.end; dscMsg = m; }
function dscCancela() { if (!dscAgendado) return; dscAgendado = false; dscFim = 0; enviaDsc({ acao: 'cancelar' }); }
function saiuDaTela() { dscAgenda(); }
/* ao voltar para o app, tira da central os avisos de descanso que já tocaram */
function voltouPraTela() { if (tokDsc === '') pegaToken(); try { if ('serviceWorker' in navigator) navigator.serviceWorker.ready.then(r => r.getNotifications ? r.getNotifications() : []).then(L => L.forEach(n => { if (String(n.tag || '').startsWith('descanso')) n.close(); })).catch(() => { }); } catch (e) { } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') saiuDaTela(); else voltouPraTela(); });
window.addEventListener('pagehide', saiuDaTela);
function cartaoDescanso() {
  if (window.SUPA_LIB && !window.__dscDemo) return '';
  let st = 'sem'; try { st = CH.notifEstado(); } catch (e) { }
  if (!['pedir', 'instalar'].includes(st)) return '';
  try { if (localStorage.getItem('mt:dsc-x')) return ''; } catch (e) { }
  return `<div class="card avisos dsc-av"><div><h3>Aviso com a tela bloqueada</h3><p class="muted sm">Ative as notificações para o celular avisar quando o descanso acabar, mesmo fora do app.</p></div><div class="dsc-b"><button class="btn pri small" data-act="chatNotif">Ativar</button><button class="link mute" data-act="dscX">Agora não</button></div></div>`;
}

/* ================= aluno: treino ================= */
function startPlan(id) {
  const p = S.plans.find(x => x.id === id); if (!p) return;
  S.active = { planId: p.id, name: p.name, start: Date.now(), ex: p.ex.map(e => { const pv = prevFor(e.name, S.history), n = Math.max(1, num(e.sets));
    const sp = spOf(e); void n;
    return { name: e.name, g: e.g || '', g2: e.g2 || '', reps: e.reps, rest: num(e.rest) || 60, ori: e.ori || '', gif: e.gif || '', sets: sp.map((x, i) => {
      const q = pv && (pv[i] || pv[pv.length - 1]);
      return { kg: String(q ? num(q.kg) : num(x.kg)).replace('.', ','), reps: q ? String(num(q.reps)) : '0', meta: String(x.reps || ''), done: false, m: x.m || 'normal', md: x.md || '', ...(num(x.rest) ? { rest: String(num(x.rest)) } : {}) }; }) }; }) };
  rest = null; saveEstado(); ui.view = 'workout'; render(); scrollTo(0, 0);
}
function notaDoTreino(nome) {
  const n = S.notes[gk(nome)] || {};
  return { ...(n.ajuste && n.ajuste.trim() ? { aj: n.ajuste.trim() } : {}), ...(n.obs && n.obs.trim() ? { ob: n.obs.trim() } : {}) };
}
async function finish() {
  const a = S.active, ex = a.ex.map(e => ({ ...notaDoTreino(e.name), name: UP(e.name), g: e.g || grupoDe(e.name, ''), ...(e.g2 ? { g2: e.g2 } : {}), sets: e.sets.filter(s => s.done).map(s => { const o = { kg: num(s.kg), reps: num(s.reps) }; if (s.m && s.m !== 'normal') { o.m = s.m; if (s.md) o.md = s.md; if (String(s.m).startsWith('c_')) o.mn = mNome(s); } if (ME.presencial) { if (s.meta) o.mt = s.meta; o.dsc = dscSerie(e, s); } return o; }) })).filter(e => e.sets.length);
  if (!ex.length) { sheet(`<h2>Nenhuma série concluída</h2><p class="muted">Toque em concluir em cada série feita antes de finalizar.</p><div class="stack"><button class="btn pri" data-act="close">Voltar ao treino</button><button class="btn danger" data-act="discard">Descartar treino</button></div>`); return; }
  salvaTempos(a);
  const prs = []; ex.forEach(e => { let old = 0, seen = false; S.history.forEach(h => h.ex.forEach(x => { if (gk(x.name) === gk(e.name)) { seen = true; x.sets.forEach(s => old = Math.max(old, num(s.kg))); } })); const m = Math.max(...e.sets.map(s => s.kg)); if (seen && m > old) prs.push({ n: U(e.name), kg: m, d: m - old }); });
  const ant = S.history.find(x => (a.planId && x.planId === a.planId) || gk(x.name) === gk(a.name));
  const row = { id: uuid(), aluno_id: ME.aluno.id, plano_id: a.planId, nome: a.name, inicio: new Date(a.start).toISOString(), fim: new Date(a.start + duracao(a)).toISOString(), exercicios: ex, volume: 0, recordes: prs.length };
  const h = rowToHist(row); row.volume = Math.round(vol(h));
  const cqAntes = new Set(conquistas(S.history, S.goal));
  S.history.unshift(h); ui.fimConq = ME.presencial ? [] : conquistas(S.history, S.goal).filter(c => !cqAntes.has(c)); ui.fimSid = row.id; S.active = null; rest = null; dscCancela(); saveSnap();
  /* primeiro o aparelho (internet fraca ou app fechado não perdem o treino), depois o servidor */
  const chave = LK(); enviando.add(row.id); pending.push(row); saveEstado(); ui.view = 'home'; render(); scrollTo(0, 0);
  telaConcluido(h, prs, ant, null);
  let sent = true; try { escritaLocal = Date.now(); await ok(sb.from('sessoes').insert(row)); } catch (e) { sent = false; }
  enviando.delete(row.id);
  if (sent) {
    tiraPendente(chave, row.id);
    /* esforço e sono marcados enquanto o treino ainda estava sendo enviado */
    const extra = {}; if (row.rpe) extra.rpe = row.rpe; if (row.sono) extra.sono = row.sono;
    if (Object.keys(extra).length) { try { await ok(sb.from('sessoes').update(extra).eq('id', row.id)); } catch (e) { } }
  }
  const nota = $('#fimNota'); if (nota && ui.fim && ui.fim.h === h) nota.innerHTML = notaEnvio(sent);
}

/* ================= treino concluído: conquista + imagem para os Stories ================= */
function tiraPendente(chave, id) {
  if (chave === LK()) { pending = pending.filter(p => p.id !== id); return writeLocal(); }
  /* a conta ou o aluno mudou durante o envio: limpa só o que ficou guardado naquela chave */
  try { const l = JSON.parse(localStorage.getItem(chave)) || {}; l.pending = (l.pending || []).filter(p => p.id !== id); localStorage.setItem(chave, JSON.stringify(l)); } catch (e) { }
}
function notaEnvio(sent) {
  const quem = ME.presencial ? esc(String((ME.aluno && ME.aluno.nome) || '').split(' ')[0]) : '';
  if (sent === null) return ME.presencial ? `Salvando no histórico de ${quem}…` : 'Treino guardado. Enviando ao seu treinador…';
  if (ME.presencial) return sent ? `Treino salvo no histórico de ${quem}.` : 'Sem internet agora: o treino fica guardado neste aparelho e é enviado quando a conexão voltar.';
  return sent ? 'Treino enviado ao seu treinador.' : 'Sem internet agora: o treino fica guardado e é enviado ao treinador quando a conexão voltar.';
}
function telaConcluido(h, prs, ant, sent) {
  const v = vol(h), va = ant ? vol(ant) : 0, dv = va ? Math.round((v - va) / va * 100) : null;
  const cmp = dv == null ? '' : `<p class="fim-cmp">Volume <b class="${dv >= 0 ? 'up' : ''}">${dv > 0 ? '+' : ''}${dv}%</b> em relação ao último ${esc(ant.name)} (${esc(new Date(ant.start).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }))})</p>`;
  ui.fim = { h, prs, dv, file: null };
  sheet(`<div class="fim">
    <div class="fim-top"><span class="fim-ck">${CHECK}</span><div><div class="eyebrow">Treino concluído</div><h2>${esc(h.name)}</h2></div></div>
    <div class="card stats s3 fim-kp"><div class="stat"><div class="lb">Duração</div><div class="big">${dur(h.end - h.start)}</div></div><div class="stat"><div class="lb">Volume</div><div class="big">${fmt(v)}<small>kg</small></div></div><div class="stat"><div class="lb">Séries</div><div class="big">${nSets(h)}</div></div></div>
    ${cmp}
    <div class="fim-rpe"><div class="lb">Esforço do treino <small>1 = muito leve · 10 = máximo</small></div><div class="rpe-g">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => `<button class="rpe" data-act="rpeSet" data-v="${n}" aria-pressed="false">${n}</button>`).join('')}</div>
    <div class="lb" style="margin-top:12px">Como você dormiu?</div><div class="sono-g">${[['mal', 'Mal'], ['ok', 'Regular'], ['bem', 'Bem']].map(([k, l]) => `<button class="sono" data-act="sonoSet" data-v="${k}" aria-pressed="false">${l}</button>`).join('')}</div></div>
    ${(() => { const nov = ui.fimConq || []; ui.fimConq = null; return nov.length ? `<div class="fim-cq">${nov.map(id => { const c = CONQ.find(x => x[0] === id); return c ? `<div class="fim-cqi">${conqIc(id)}<span><small>Nova conquista</small><b>${esc(c[1])}</b></span><button class="btn small" data-act="cqShare" data-id="${id}">Compartilhar</button></div>` : ''; }).join('')}</div>` : ''; })()}
    ${prs.length ? `<div class="fim-pr"><div class="fim-prh"><svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><path d="M12 4 21 19H3z"/></svg>${prs.length} novo${prs.length > 1 ? 's' : ''} recorde${prs.length > 1 ? 's' : ''}</div>${prs.map((p, i) => `<div class="fim-pi" style="--i:${i}"><span>${esc(p.n)}</span><b>${fmt(p.kg)} kg <em>+${fmt(p.d)}</em></b></div>`).join('')}</div>` : ''}
    <div class="stack"><button class="btn pri fim-sh" data-act="fimShare" disabled><span class="fim-th" id="fimTh"></span><span>Compartilhar nos Stories<small id="fimSt">Preparando a imagem…</small></span></button>${ME.presencial ? `<button class="btn ghost" data-act="fxAbrir" data-id="${esc(h.id)}">Usar como ficha</button>` : ''}<button class="btn ghost" data-act="close">Fechar</button></div>
    <p class="note" id="fimNota">${notaEnvio(sent)}</p></div>`);
  gerarStory(ui.fim).then(f => {
    if (!f || ui.fim == null || ui.fim.h !== h) return; ui.fim.file = f;
    const b = $('#sheet .fim-sh'), th = $('#fimTh'), st = $('#fimSt'); if (!b) return;
    b.disabled = false; if (st) st.textContent = 'Imagem pronta para postar';
    if (th) { const u = URL.createObjectURL(f); th.innerHTML = `<img src="${u}" alt="">`; }
  });
}
const carregaImg = src => new Promise((r, x) => { const i = new Image(); i.onload = () => r(i); i.onerror = x; i.src = src; });
async function gerarStory(F) {
  try {
    const W = 1080, H = 1920, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    try { await Promise.all(['500 160px Oswald', '600 40px Barlow', '400 40px Barlow'].map(f => document.fonts.load(f))); } catch (e) { }
    const OS = 'Oswald, Impact, sans-serif', BA = 'Barlow, system-ui, sans-serif', { h, prs, dv } = F;
    g.fillStyle = '#121213'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#ffde00'; g.fillRect(0, 0, 14, H);
    const logo = await carregaImg('logo.png').catch(() => null);
    if (logo) { const lw = 760, lh = lw * logo.height / logo.width; g.drawImage(logo, (W - lw) / 2, 200, lw, lh); }
    const txt = (t, x, y, font, cor, al = 'left') => { g.font = font; g.fillStyle = cor; g.textAlign = al; g.fillText(t, x, y); };
    const cabe = (t, font, max) => { let s = parseInt(font.match(/(\d+)px/)[1]); const f = n => font.replace(/\d+px/, n + 'px'); g.font = f(s); while (g.measureText(t).width > max && s > 40) { s -= 4; g.font = f(s); } return f(s); };
    let y = 660;
    txt('TREINO CONCLUÍDO', 96, y, `600 38px ${BA}`, '#ffde00');
    const nome = UP(h.name); y += 170; txt(nome, 96, y, cabe(nome, `500 170px ${OS}`, 888), '#ededed');
    y += 70; txt(new Date(h.start).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }), 96, y, `400 40px ${BA}`, '#939399');
    y += 90; g.fillStyle = 'rgba(237,237,237,.12)'; g.fillRect(96, y, 888, 2);
    const cols = [['Duração', dur(h.end - h.start), ''], ['Volume', fmt(vol(h)), 'kg'], ['Séries', String(nSets(h)), '']];
    cols.forEach(([l, val, u], i) => { const x = 96 + i * 300; txt(l, x, y + 80, `400 36px ${BA}`, '#adadb2'); g.font = cabe(val, `500 112px ${OS}`, u ? 230 : 270); g.fillStyle = '#ededed'; g.textAlign = 'left'; g.fillText(val, x, y + 210); if (u) { const w = g.measureText(val).width; txt(u, x + w + 10, y + 210, `400 36px ${BA}`, '#939399'); } if (i) { g.fillStyle = 'rgba(237,237,237,.12)'; g.fillRect(x - 28, y + 40, 2, 190); } });
    y += 260; g.fillStyle = 'rgba(237,237,237,.12)'; g.fillRect(96, y, 888, 2);
    if (prs.length) {
      y += 100; g.fillStyle = '#ffde00'; g.beginPath(); g.moveTo(96, y - 4); g.lineTo(122, y - 4); g.lineTo(109, y - 28); g.closePath(); g.fill();
      txt(`${prs.length} NOVO${prs.length > 1 ? 'S' : ''} RECORDE${prs.length > 1 ? 'S' : ''}`, 138, y, `600 38px ${BA}`, '#ffde00');
      prs.slice(0, 3).forEach(p => { y += 92; txt(`${fmt(p.kg)} KG`, 984, y, `500 56px ${OS}`, '#ffde00', 'right'); g.font = `500 56px ${OS}`; const wr = g.measureText(`${fmt(p.kg)} KG`).width; txt(p.n, 96, y, cabe(p.n, `500 56px ${OS}`, 888 - wr - 40), '#ededed'); });
    } else if (dv != null && dv > 0) {
      y += 120; txt(`+${dv}%`, 96, y, `500 120px ${OS}`, '#ffde00'); y += 60; txt('de volume em relação ao último treino', 96, y, `400 40px ${BA}`, '#adadb2');
    }
    /* exercícios do dia: preenche o espaço até o rodapé com a melhor série de cada um */
    const lista = h.ex.filter(e => e.sets.length); y += 96;
    if (y + 70 <= 1500 && lista.length) {
      txt('EXERCÍCIOS', 96, y, `600 32px ${BA}`, '#939399');
      for (const e of lista) {
        if (y + 66 > 1500) { txt(`+ ${lista.length - lista.indexOf(e)} exercício${lista.length - lista.indexOf(e) > 1 ? 's' : ''}`, 96, y + 70, `400 34px ${BA}`, '#939399'); break; }
        y += 64; const mx = e.sets.reduce((m, x) => num(x.kg) > num(m.kg) ? x : m, e.sets[0]);
        const dir = `${e.sets.length}× · ${fmt(num(mx.kg))} kg × ${num(mx.reps)}`; g.font = `400 36px ${BA}`; const wd = g.measureText(dir).width;
        txt(dir, 984, y, `400 36px ${BA}`, '#adadb2', 'right'); txt(UP(e.name), 96, y, cabe(UP(e.name), `500 44px ${OS}`, 888 - wd - 40), '#ededed');
      }
    }
    /* rodapé: @ em amarelo, na fonte e no tamanho dos nomes dos exercícios */
    txt('@workoutmantovani', W / 2, 1660, `500 44px ${OS}`, '#ffde00', 'center');
    txt('Assessoria Bruno Mantovani', W / 2, 1714, `400 34px ${BA}`, '#adadb2', 'center');
    const blob = await new Promise(r => c.toBlob(r, 'image/png'));
    return blob ? new File([blob], 'treino-mantovani.png', { type: 'image/png' }) : null;
  } catch (e) { return null; }
}

/* ================= ações ================= */
const curPlan = () => T.cur && T.cur.dados.planos.find(x => x.id === ui.pid);
function relConta(c, P) {
  const R = ui.rel, PL = (c.dados.planos || []).filter(p => p.ex && p.ex.length), pl = R.plano ? PL.find(p => p.id === R.plano) : null;
  /* relatório de um treino só: sessões dessa ficha e meta proporcional (meta semanal ÷ número de fichas) */
  const metaT = pl ? (c.dados.meta || 4) / Math.max(1, PL.length) : c.dados.meta;
  const r = calcular({ hist: c.hist, planos: c.dados.planos, meta: metaT, alvoSemana: metaGrupos(pl ? [pl] : c.dados.planos, metaT, []), cardio: pl ? [] : c.cardioLogs || [], P, num, gk, grupos: gruposSessao, AQUEC, alvoTreino: p => metaGrupos([p], 1, []), filtro: pl ? (h => (h.planId && h.planId === pl.id) || (!h.planId && h.name === pl.name)) : null });
  return { r, pl };
}
/* preenche o recado com um rascunho enquanto o treinador não escreveu o dele */
function relRecado() {
  const R = ui.rel, o = $('#relObs'); if (!R || !o || !T.cur) return;
  if (o.value.trim() && o.value !== R.sug) return;
  try {
    const P = R.tipo === 'livre' ? periodoLivre(R.de, R.ate) : periodos(R.tipo)[R.i] || periodos(R.tipo)[0]; if (!P) return;
    R.sug = sugerirRecado(T.cur.aluno.nome, relConta(T.cur, P).r, fmt); R.obs = o.value = R.sug;
  } catch (e) { }
}
function relSheet() {
  const R = ui.rel, L = R.tipo === 'livre' ? [] : periodos(R.tipo), hoje = new Date().toLocaleDateString('sv');
  if (!R.de) { const d = new Date(); d.setDate(1); R.de = d.toLocaleDateString('sv'); } if (!R.ate) R.ate = hoje;
  sheet(`<h2>Relatório em PDF</h2><p class="muted" style="margin:4px 0 0">Resumo de ${esc(T.cur.aluno.nome)} para enviar ou guardar: treinos, volume, grupos musculares, recordes, evolução de carga e cardio.</p>
  <div class="seg" style="margin:20px 0 16px;grid-template-columns:repeat(3,1fr)">${[['semana', 'Semanal'], ['mes', 'Mensal'], ['livre', 'Por datas']].map(([k, l]) => `<button class="${R.tipo === k ? 'on' : ''}" data-act="relTipo" data-v="${k}">${l}</button>`).join('')}</div>
  ${R.tipo === 'livre' ? `<div class="row2" style="grid-template-columns:1fr 1fr"><label class="f">De<input type="date" id="relDe" value="${esc(R.de)}" max="${hoje}"></label><label class="f">Até<input type="date" id="relAte" value="${esc(R.ate)}" max="${hoje}"></label></div><p class="muted sm" style="margin:-4px 0 16px">Entram todos os treinos feitos entre as duas datas, incluindo o último dia.</p>` : `<label class="f">Período<select id="relPer">${L.map((p, i) => `<option value="${i}"${i === R.i ? ' selected' : ''}>${esc((p.rot ? p.rot + ' · ' : '') + p.txt)}</option>`).join('')}</select></label>`}
  ${(() => { const PL = (T.cur.dados.planos || []).filter(p => p.ex && p.ex.length); return PL.length > 1 ? `<label class="f">Treinos<select id="relTreino"><option value="">Todos os treinos (relatório geral)</option>${PL.map(p => `<option value="${esc(p.id)}"${R.plano === p.id ? ' selected' : ''}>Só o ${esc(p.name)}${p.desc ? ' · ' + esc(p.desc) : ''}</option>`).join('')}</select></label>` : ''; })()}
  <label class="f">Recado do treinador (sugestão, edite como quiser)<textarea id="relObs" rows="5" placeholder="Ex.: Ótima semana! Na próxima, vamos subir a carga do agachamento.">${esc(R.obs || '')}</textarea></label>
  <div class="stack"><button class="btn pri" data-act="relGerar">Gerar PDF</button><button class="btn ghost" data-act="close">Cancelar</button></div>`);
  ['#relPer', '#relDe', '#relAte', '#relTreino'].forEach(q => { const el = $(q); if (el) el.addEventListener('change', () => { relLer(); relRecado(); }); });
  relRecado();
}
function relLer() { const tr = $('#relTreino'); if (tr) ui.rel.plano = tr.value; const s = $('#relPer'), o = $('#relObs'), de = $('#relDe'), at = $('#relAte'); if (s) ui.rel.i = +s.value; if (o) ui.rel.obs = o.value; if (de && de.value) ui.rel.de = de.value; if (at && at.value) ui.rel.ate = at.value; }
const slugArq = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/* tela sempre acesa durante o treino (Wake Lock); o sistema solta ao sair do app, então pede de novo ao voltar */
let wakeL = null, wakeQ = false;
async function telaAcesa(on) {
  wakeQ = on; const tag = document.getElementById('wkWl');
  if (!('wakeLock' in navigator)) return;
  if (on && !wakeL && document.visibilityState === 'visible') { try { wakeL = await navigator.wakeLock.request('screen'); wakeL.addEventListener('release', () => { wakeL = null; }); } catch (e) { wakeL = null; } }
  if (!on && wakeL) { try { await wakeL.release(); } catch (e) { } wakeL = null; }
  const t2 = document.getElementById('wkWl'); if (t2) t2.hidden = !wakeL; void tag;
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && wakeQ) telaAcesa(true); });
/* modo foco: deslizar para o lado troca de exercício */
let swX = null, swY = 0;
document.addEventListener('touchstart', e => { const w = e.target.closest && e.target.closest('#focoW'); if (!w || e.target.closest('input,button,video,.gif')) { swX = null; return; } swX = e.touches[0].clientX; swY = e.touches[0].clientY; }, { passive: true });
document.addEventListener('touchend', e => { if (swX == null || !ui.foco || !S.active) return; const dx = e.changedTouches[0].clientX - swX, dy = e.changedTouches[0].clientY - swY; swX = null; if (Math.abs(dx) < 60 || Math.abs(dy) > Math.abs(dx) * .7) return; const n = Math.max(0, Math.min(S.active.ex.length - 1, (ui.focoI || 0) + (dx < 0 ? 1 : -1))); if (n !== ui.focoI) { ui.focoI = n; keepRender(); } }, { passive: true });
/* imagem de conquista para os Stories */
async function storyConquista(id) {
  const c = CONQ.find(x => x[0] === id); if (!c) return null;
  const W = 1080, H = 1920, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  try { await Promise.all(['500 120px Oswald', '600 40px Barlow', '400 40px Barlow'].map(f => document.fonts.load(f))); } catch (e) { }
  g.fillStyle = '#141415'; g.fillRect(0, 0, W, H);
  try { const lg = await carregaImg('logo.png'); const lw = 420, lh = lw * lg.height / lg.width; g.drawImage(lg, (W - lw) / 2, 180, lw, lh); } catch (e) { }
  g.strokeStyle = '#ffde00'; g.lineWidth = 14; g.beginPath(); g.arc(W / 2, 820, 230, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#ffde00'; g.beginPath(); g.moveTo(W / 2 - 120, 1000); g.lineTo(W / 2 - 160, 1260); g.lineTo(W / 2, 1180); g.lineTo(W / 2 + 160, 1260); g.lineTo(W / 2 + 120, 1000); g.closePath(); g.fill();
  g.fillStyle = '#141415'; g.beginPath(); g.arc(W / 2, 820, 222, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#ffde00'; g.lineWidth = 14; g.beginPath(); g.arc(W / 2, 820, 230, 0, Math.PI * 2); g.stroke();
  g.textAlign = 'center'; g.fillStyle = '#ededed'; g.font = '500 150px Oswald'; const big = c[1].match(/^[\d.]+/); g.fillText(big ? big[0] : '★', W / 2, 875);
  g.fillStyle = '#adadb2'; g.font = '600 40px Barlow'; g.fillText('NOVA CONQUISTA', W / 2, 1380);
  g.fillStyle = '#ededed'; g.font = '500 110px Oswald'; g.fillText(UP(c[1]), W / 2, 1510);
  g.fillStyle = '#939399'; g.font = '400 44px Barlow'; g.fillText(c[2], W / 2, 1590);
  g.fillStyle = '#939399'; g.font = '600 34px Barlow'; g.fillText('@workoutmantovani', W / 2, 1800);
  return await new Promise(r => cv.toBlob(b => r(b ? new File([b], 'conquista-' + id + '.png', { type: 'image/png' }) : null), 'image/png'));
}
async function salvaSessao(campo, v) { const id = ui.fimSid; if (!id) return; const h = S.history.find(x => x.id === id); if (h) h[campo] = v; const pd = pending.find(x => x.id === id); if (pd) { pd[campo] = v; writeLocal(); return; } try { await ok(sb.from('sessoes').update({ [campo]: v }).eq('id', id)); } catch (e) { } }
/* relatório mensal para imprimir ou salvar em PDF */
function relatorio(c, mesOff, w) {
  const a = c.aluno, d0 = new Date(); d0.setDate(1); d0.setHours(0, 0, 0, 0); d0.setMonth(d0.getMonth() - (mesOff || 0)); const d1 = new Date(d0); d1.setMonth(d1.getMonth() + 1);
  const H = c.hist.filter(h => h.start >= d0.getTime() && h.start < d1.getTime()).sort((x, y) => x.start - y.start), mesNome = d0.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  const sem = []; for (let t = weekStartOf(d0.getTime()); t < d1.getTime(); t += 6048e5) sem.push({ t, n: H.filter(h => h.start >= t && h.start < t + 6048e5).length, v: H.filter(h => h.start >= t && h.start < t + 6048e5).reduce((n, h) => n + vol(h), 0) });
  const meta = c.dados.meta || 4, vt = H.reduce((n, h) => n + vol(h), 0), rec = H.reduce((n, h) => n + (h.prs || 0), 0), rp = H.filter(h => h.rpe), rpm = rp.length ? rp.reduce((n, h) => n + h.rpe, 0) / rp.length : null;
  const sn = { mal: 0, ok: 0, bem: 0 }; H.forEach(h => { if (h.sono) sn[h.sono]++; });
  const top = {}; H.forEach(h => h.ex.forEach(e => { const m = Math.max(0, ...e.sets.map(s => num(s.kg))); const k = gk(e.name); if (!top[k] || m > top[k].kg) top[k] = { n: U(e.name), kg: m }; }));
  const ant = {}; c.hist.filter(h => h.start < d0.getTime()).forEach(h => h.ex.forEach(e => { const k = gk(e.name); ant[k] = Math.max(ant[k] || 0, ...e.sets.map(s => num(s.kg))); }));
  const tops = Object.entries(top).filter(([, x]) => x.kg).sort((x, y) => y[1].kg - x[1].kg).slice(0, 10);
  const vmax = Math.max(1, ...sem.map(x => x.v));
  const md = (c.medidas || []).filter(m => m.data).sort((x, y) => String(y.data).localeCompare(String(x.data))), mA = md[0], mB = md.find(m => m !== mA && String(m.data) < String(mA && mA.data));
  const rA = mA ? M.calc(mA) : null, rB = mB ? M.calc(mB) : null, n1 = v => v == null || isNaN(v) ? '—' : Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
  const dlt = (x, y, u) => x == null || y == null || isNaN(x) || isNaN(y) ? '' : `<small>${x - y >= 0 ? '+' : ''}${n1(x - y)} ${u}</small>`;
  const linhas = mA ? [['Peso', num(mA.peso) || null, mB ? num(mB.peso) || null : null, 'kg'], ['% de gordura', rA.gord, rB && rB.gord, '%'], ['Massa magra', rA.mm, rB && rB.mm, 'kg'], ['Cintura', num((mA.perimetria || {}).cintura) || null, mB ? num((mB.perimetria || {}).cintura) || null : null, 'cm'], ['Abdome', num((mA.perimetria || {}).abdome) || null, mB ? num((mB.perimetria || {}).abdome) || null : null, 'cm'], ['Quadril', num((mA.perimetria || {}).quadril) || null, mB ? num((mB.perimetria || {}).quadril) || null : null, 'cm']].filter(l => l[1] != null) : [];
  const css = `@page{size:A4;margin:16mm}*{box-sizing:border-box}body{font:14px/1.5 Barlow,system-ui,sans-serif;color:#17170f;margin:0}h1,h2,.big{font-family:Oswald,sans-serif;font-weight:500;letter-spacing:.01em}header{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid #17170f;padding-bottom:12px;margin-bottom:24px}header .wm{font:500 20px/1 Oswald,sans-serif;letter-spacing:.08em;text-align:right}h1{font-size:30px;margin:0;line-height:1.1}h2{font-size:17px;margin:28px 0 12px;text-transform:uppercase}.sub{color:#5b5b60}.kp{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}.kp>div{border:1px solid #d9d7cc;border-radius:10px;padding:12px}.big{font-size:28px;line-height:1.1}.lb{font-size:12px;color:#5b5b60}.bars{display:flex;gap:10px;align-items:flex-end;height:140px;border-bottom:1px solid #d9d7cc;padding-top:8px}.bars>div{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;font-size:11px;color:#5b5b60}.bars i{display:block;width:100%;background:#17170f;border-radius:4px 4px 0 0}.bars i.hit{background:#e0c200}.lg{display:flex;gap:20px;flex-wrap:wrap;margin-top:12px;font-size:12px;color:#5b5b60}.lg span{display:inline-flex;align-items:center;gap:6px}.lg i{width:12px;height:12px;border-radius:3px;background:#17170f;display:inline-block}.lg i.hit{background:#e0c200}table{width:100%;border-collapse:collapse}td,th{text-align:left;padding:7px 4px;border-bottom:1px solid #ecebe4;font-variant-numeric:tabular-nums}th{font-size:12px;color:#5b5b60;font-weight:600}td:last-child,th:last-child{text-align:right}small{color:#5b5b60;margin-left:6px}.pr{color:#8a7600;font-weight:600}footer{margin-top:32px;font-size:12px;color:#5b5b60}.no{color:#5b5b60}@media screen{body{max-width:820px;margin:0 auto;padding:32px 24px 96px}}@media print{.pb{display:none}}.pb{position:fixed;right:24px;bottom:24px;background:#17170f;color:#fff;border:0;border-radius:8px;padding:10px 16px;font:600 14px Barlow,sans-serif}`;
  w.document.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Relatório ${esc(a.nome)} · ${esc(mesNome)}</title><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow:wght@400;600&family=Oswald:wght@500&display=swap"><style>${css}</style></head><body>
  <button class="pb" onclick="print()">Salvar em PDF</button>
  <header><div><div class="sub">Relatório mensal · ${esc(mesNome)}</div><h1>${esc(a.nome)}</h1>${a.objetivo ? `<div class="sub">Objetivo: ${esc(a.objetivo)}</div>` : ''}</div><div class="wm">BRUNO<br>MANTOVANI</div></header>
  <div class="kp"><div><div class="big">${H.length}</div><div class="lb">treinos no mês</div></div><div><div class="big">${sem.filter(x => x.n >= meta).length}/${sem.length}</div><div class="lb">semanas na meta (${meta}/sem.)</div></div><div><div class="big">${fmt(vt)}</div><div class="lb">kg de volume total</div></div><div><div class="big">${rec}</div><div class="lb">recordes de carga</div></div></div>
  <h2>Frequência e volume por semana</h2><div class="bars">${sem.map(x => `<div><span>${x.n} ${x.n === 1 ? 'treino' : 'treinos'}</span><i class="${x.n >= meta ? 'hit' : ''}" style="height:${Math.max(2, x.v / vmax * 100)}px"></i><span>${new Date(x.t).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}</span></div>`).join('')}</div><div class="lg"><span><i class="hit"></i>Amarelo: semana com a meta de ${meta} treinos cumprida</span><span><i></i>Preto: semana abaixo da meta</span></div><p class="sub" style="margin:4px 0 0;font-size:12px">A altura da barra é o volume da semana (kg levantados).</p>
  <h2>Maiores cargas do mês</h2>${tops.length ? `<table><tr><th>Exercício</th><th>Mês anterior</th><th>Carga máxima</th></tr>${tops.map(([k, x]) => `<tr><td>${esc(x.n)}</td><td>${ant[k] ? fmt(ant[k]) + ' kg' : '—'}</td><td class="${ant[k] && x.kg > ant[k] ? 'pr' : ''}">${fmt(x.kg)} kg${ant[k] && x.kg > ant[k] ? `<small>+${fmt(x.kg - ant[k])}</small>` : ''}</td></tr>`).join('')}</table>` : '<p class="no">Nenhum treino registrado neste mês.</p>'}
  <h2>Esforço e sono</h2>${rp.length || sn.mal + sn.ok + sn.bem ? `<table><tr><td>Esforço médio (1 a 10)</td><td>${rpm != null ? n1(rpm) : '—'}</td></tr><tr><td>Noites mal dormidas antes do treino</td><td>${sn.mal} de ${sn.mal + sn.ok + sn.bem}</td></tr></table>` : '<p class="no">O aluno ainda não registrou esforço nem sono neste mês.</p>'}
  <h2>Avaliação física</h2>${linhas.length ? `<p class="sub" style="margin:0 0 8px">Última avaliação em ${esc(new Date(mA.data + 'T12:00').toLocaleDateString('pt-BR'))}${mB ? `, comparada com ${esc(new Date(mB.data + 'T12:00').toLocaleDateString('pt-BR'))}` : ''}</p><table>${linhas.map(l => `<tr><td>${l[0]}</td><td>${n1(l[1])} ${l[3]}${dlt(l[1], l[2], l[3])}</td></tr>`).join('')}</table>` : '<p class="no">Nenhuma avaliação física registrada.</p>'}
  <footer>Bruno Mantovani · Personal trainer · @workoutmantovani</footer></body></html>`);
  w.document.close();
}
const weekStartOf = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };
/* fichas modelo */
let modelosCache = null;
async function modelos() { if (!modelosCache) modelosCache = await ok(sb.from('modelos').select('*').order('nome')) || []; return modelosCache; }
async function modelosSheet() {
  let L; try { L = await modelos(); } catch (e) { return toast(errMsg(e)); }
  sheet(`<h2>Fichas modelo</h2><p class="muted sm">Aplique uma ficha pronta em ${esc(T.cur.aluno.nome)}. Depois você escolhe quais treinos entram.</p>
  ${L.length ? `<div class="card mx-l">${L.map(m => { const n = ((m.dados && m.dados.planos) || []).length; return `<div class="mx-i md-i"><button class="mx-t" data-act="fmAplicar" data-id="${esc(m.id)}"><b>${esc(m.nome)}</b><small>${n} ${n === 1 ? 'treino' : 'treinos'} · meta ${(m.dados && m.dados.meta) || 4} por semana</small></button><button class="link mute" data-act="fmDel" data-id="${esc(m.id)}" aria-label="Excluir modelo ${esc(m.nome)}">Excluir</button></div>`; }).join('')}</div>` : '<div class="card empty">Nenhum modelo salvo ainda.</div>'}
  <div class="stack" style="margin-top:16px">${(T.cur.dados.planos || []).length ? `<button class="btn pri" data-act="fmSalvar">Salvar a ficha de ${esc(String(T.cur.aluno.nome || '').split(' ')[0])} como modelo</button>` : ''}<button class="link mute" data-act="close">Fechar</button></div>`);
}
/* mapa do corpo: ilustração em grafite (masculina ou feminina); cada grupo acende em amarelo conforme a meta semanal de séries */
const BMIMG = { M: ['img/corpo3-base.webp', 'img/corpo3-ama.webp'], F: ['img/corpo3-base-f.webp', 'img/corpo3-ama-f.webp'] };
/* sexo do aluno: cadastro > avaliação física > anamnese; sem informação, masculino */
function bmSexo(q) {
  q = q || {}; if (q.sexo === 'M' || q.sexo === 'F') return q.sexo;
  const m = (q.medidas || []).find(x => x.sexo === 'M' || x.sexo === 'F'); if (m) return m.sexo;
  const d = ((q.anam || [])[0] || {}).dados || {}; return d.sexo === 'Feminino' ? 'F' : 'M';
}
/* recorte do mapa do corpo com um só músculo aceso: usa o lado (frente ou costas) onde ele mais aparece */
const RECORTE = {}, LADO = ['Peito', 'Ombros', 'Bíceps', 'Antebraço', 'Abdômen', 'Quadríceps', 'Adutores']; /* vistos de frente; os outros, de costas */
const UM_BRACO = ['Bíceps', 'Tríceps', 'Antebraço']; /* aproxima em um braço só, senão o músculo fica pequeno demais */
function recorteMusculo(P, g, sx) {
  const chave = sx + g; if (chave in RECORTE) return RECORTE[chave];
  const caixas = String(P[g] || '').split(/(?=M)/).map(sub => {
    const n = (sub.match(/-?\d+(\.\d+)?/g) || []).map(Number), xs = n.filter((_, i) => i % 2 === 0), ys = n.filter((_, i) => i % 2 === 1);
    return n.length < 4 ? null : [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  }).filter(Boolean);
  const meio = c => (c[0] + c[2]) / 2, frente = caixas.filter(c => meio(c) < 410), costas = caixas.filter(c => meio(c) >= 410);
  let C = LADO.includes(g) ? (frente.length ? frente : costas) : (costas.length ? costas : frente); if (!C.length) return (RECORTE[chave] = null);
  const so = UM_BRACO.includes(g); if (so) { const eixo = (Math.min(...C.map(c => c[0])) + Math.max(...C.map(c => c[2]))) / 2; C = C.filter(c => meio(c) < eixo); }
  const x0 = Math.min(...C.map(c => c[0])), y0 = Math.min(...C.map(c => c[1])), x1 = Math.max(...C.map(c => c[2])), y1 = Math.max(...C.map(c => c[3]));
  const lado = Math.max(so ? 150 : 200, Math.max(x1 - x0, y1 - y0) * (so ? 1.25 : 1.14)), cx = (x0 + x1) / 2 + (so ? lado * .12 : 0); /* um pouco de tronco ao lado situa o braço */
  return (RECORTE[chave] = [cx - lado / 2, (y0 + y1 - lado) / 2, lado, lado].map(Math.round).join(' '));
}
let mscN = 0;
function musculoSvg(g, quem) {
  const sx = bmSexo(quem), P = BMP[sx] || BMP.M, k = P === BMP.M ? 'M' : sx, vb = recorteMusculo(P, g, k); if (!vb) return '';
  const [base, ama] = BMIMG[k], [w, h] = P._wh || [820, 1058], id = 'msc' + (++mscN);
  return `<svg class="msc" viewBox="${vb}" aria-hidden="true"><defs><clipPath id="${id}"><path d="${P[g]}"/></clipPath></defs><image href="${base}" width="${w}" height="${h}"/><image href="${ama}" width="${w}" height="${h}" clip-path="url(#${id})"/></svg>`;
}
const quemSou = () => ({ sexo: ME.aluno && ME.aluno.sexo, anam: S.anam, medidas: S.medidas });
/* músculos do vídeo em tela cheia */
function musculosDoVideo(grupos) {
  const itens = grupos.map((g, i) => { const svg = musculoSvg(g, quemSou()); return svg ? `<li>${svg}<b>${esc(g)}</b><small>${i ? 'Secundário' : 'Principal'}</small></li>` : ''; }).join('');
  return itens ? `<div class="gz-m"><h3>Músculos trabalhados</h3><ul>${itens}</ul></div>` : '';
}
let bmAnamPend = false;
function bmCarregaAnam() { const c = T.cur; if (!c || c.anam != null || bmAnamPend) return; bmAnamPend = true; X.loadAnam(c.aluno.id).then(r => { c.anam = r || []; }).catch(() => { c.anam = []; }).finally(() => { bmAnamPend = false; if (T.cur === c) keepRender(); }); }
function mapaCorpo(done, alvo, quem) {
  const sx = bmSexo(quem), P = BMP[sx] || BMP.M, [base, ama] = BMIMG[P === BMP.M ? 'M' : sx], [w, h] = P._wh || [820, 1058];
  const op = g => { const a = alvo[g] || 0, s = (done[g] || {}).s || 0; if (!a) return s ? .2 : 0; const p = Math.min(1, s / a); return p >= 1 ? 1 : +(.22 + p * .6).toFixed(2); };
  const G = Object.keys(P).filter(g => g !== '_wh');
  return `<div class="bmap"><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Mapa do corpo, frente e costas"><defs>${G.map((g, i) => `<clipPath id="bmc${i}"><path d="${P[g]}"/></clipPath>`).join('')}</defs><image href="${base}" width="${w}" height="${h}"/>${G.map((g, i) => { const o = op(g); return `<g class="bm-g${o >= 1 ? ' ok' : ''}" data-act="bmInfo" data-g="${esc(g)}" tabindex="0" role="button" aria-label="${esc(g)}">${o ? `<image href="${ama}" width="${w}" height="${h}" clip-path="url(#bmc${i})" opacity="${o}"/>` : ''}<path d="${P[g]}"/></g>`; }).join('')}</svg><div class="bm-cap"><span>Frente</span><span>Costas</span></div></div><div class="bm-lg"><span><i class="bm-p"></i>Em andamento</span><span><i class="bm-ok"></i>Meta batida</span><span><i class="bm-n"></i>Sem meta</span></div>`;
}
/* troca de exercício pelo treinador: vale para a ficha inteira (todos os treinos A, B, C…) e para o histórico do aluno */
/* grupos corrigidos à mão passam a valer para o exercício na biblioteca */
async function libGrupos(nome, g, g2) {
  if (!g || !GRUPOS.includes(g)) return; g2 = g2 && g2 !== g && GRUPOS.includes(g2) ? g2 : null;
  const own = libPorNome(nome), f = own ? null : baseExata(nome), b = f ? libBase(f) : null, alvo = own || b;
  try {
    let r;
    if (alvo) { if (alvo.grupo === g && (alvo.grupo2 || null) === g2) return; r = await ok(sb.from('exercicios_lib').update({ grupo: g, grupo2: g2, atualizado_em: new Date().toISOString() }).eq('id', alvo.id).select().single()); }
    else { const gl = f && GL.find(x => x[0] === f); r = await ok(sb.from('exercicios_lib').insert({ nome: UP(gl ? gl[1] : String(nome).trim()), base: f || null, grupo: g, grupo2: g2, atualizado_em: new Date().toISOString() }).select().single()); }
    if (r) { LIBX = LIBX.filter(x => x.id !== r.id).concat([r]); Object.keys(libCache).forEach(k => delete libCache[k]); }
  } catch (e) { }
}
/* deixa os grupos do exercício iguais em todas as fichas de todos os alunos */
async function propagaGrupos(nome, g, g2) {
  if (ME.role !== 'treinador') return; const k = gk(nome);
  try {
    const rows = (await ok(sb.from('planos').select('aluno_id,dados'))) || [];
    for (const r of rows) {
      let mud = false; for (const p of (r.dados && r.dados.planos) || []) for (const e of p.ex || []) { if (gk(e.name) !== k) continue; if ((e.g || '') !== g || (e.g2 || '') !== (g2 || '')) { e.g = g; e.g2 = g2 || ''; mud = true; } }
      if (!mud) continue;
      if (T.cur && T.cur.aluno && T.cur.aluno.id === r.aluno_id) continue;
      await ok(sb.from('planos').update({ dados: r.dados, atualizado_em: new Date().toISOString() }).eq('aluno_id', r.aluno_id));
      const cc = T.res && T.res[r.aluno_id]; if (cc && cc.dados) cc.dados = r.dados;
    }
  } catch (e) { }
}
/* posição do exercício i entre os que têm o mesmo nome na lista (treino com o nome repetido) */
function ocorrencia(lista, i) { const k = gk(lista[i].name), L = lista.map((e, j) => gk(e.name) === k ? j : -1).filter(j => j >= 0); return { oc: L.indexOf(i), tot: L.length }; }
/* quem troca em cada lista. Decide tudo sobre os nomes de antes, para uma troca não pegar o resultado da outra.
   Nome repetido no treino editado (tot > 1): só muda a ocorrência correspondente. */
function alvosTroca(lista, trocas) {
  const nomes = lista.map(e => gk(e.name)), M = new Map();
  for (const t of trocas) { const L = nomes.map((n, i) => n === gk(t.velho) ? i : -1).filter(i => i >= 0); for (const i of t.tot > 1 ? L.slice(t.oc, t.oc + 1) : L) M.set(i, t.novo); }
  return M;
}
const g2De = n => { const le = libEntrada(n); return (le && le.grupo2) || ''; };
/* pular: { plano, idx, sessao } = o que já foi salvo como o treinador deixou. aoMudarFicha grava a ficha antes de mexer no histórico,
   senão a sincronização recarrega a ficha antiga por cima da troca. */
async function trocaEmTudo(aid, trocas, dados, hist, pular = {}, aoMudarFicha) {
  let nf = 0, ns = 0;
  (dados.planos || []).forEach(p => { const L = p.ex || []; alvosTroca(L, trocas).forEach((novo, i) => { if (p.id === pular.plano && i === pular.idx) return; const x = L[i]; x.name = novo; x.gif = ''; x.g = ''; x.g2 = g2De(novo); nf++; }); });
  if (aoMudarFicha) aoMudarFicha(nf);
  const alvo = (hist || []).filter(h => h.id !== pular.sessao && alvosTroca(h.ex, trocas).size);
  for (const h of alvo) {
    try {
      const r = await ok(sb.from('sessoes').select('exercicios').eq('id', h.id).maybeSingle()); if (!r) continue;
      const M = alvosTroca(r.exercicios || [], trocas); if (!M.size) continue;
      const ex = (r.exercicios || []).map((e, i) => M.has(i) ? { ...e, name: M.get(i), g: '', g2: g2De(M.get(i)), gEdit: undefined } : e);
      await ok(sb.from('sessoes').update({ exercicios: ex }).eq('id', h.id));
      alvosTroca(h.ex, trocas).forEach((novo, i) => { const e = h.ex[i]; e.name = novo; e.g = ''; e.g2 = g2De(novo); delete e.gEdit; }); ns++;
    } catch (er) { }
  }
  return { nf, ns };
}
/* relatório pronto: só em PDF */
/* no iPhone o link blob: (só existe dentro do app) chega em branco: baixar lá é pela folha de compartilhar, em "Salvar em Arquivos" */
const ehIOS = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
function relProntoSheet() {
  const p = ui.relPdf; if (!p) return;
  const share = ui.relShareOk;
  sheet(`<div class="fim-top"><span class="fim-ck">${CHECK}</span><div><div class="eyebrow">Relatório pronto</div><h2>${esc(ui.relNome || '')}</h2></div></div>
      <p class="muted" style="margin:0 0 16px">${ui.relInfo || ''}</p>
      <p class="note" style="margin:0 0 16px">PDF com ${p.paginas} página${p.paginas > 1 ? 's' : ''}.</p>
      <div class="stack">${share ? '<button class="btn pri" data-act="relShare">Enviar (WhatsApp, e-mail…)</button>' : ''}<button class="btn ${share ? 'ghost' : 'pri'}" data-act="relBaixar">Baixar PDF</button><button class="btn ghost" data-act="relVer">Abrir para conferir</button><button class="btn ghost" data-act="relAbrir">Gerar outro período</button></div>
      ${share && ehIOS() ? '<p class="note" style="margin:12px 0 0">Para baixar no iPhone, toque em Baixar PDF e escolha “Salvar em Arquivos”.</p>' : ''}`);
}
/* conferir dentro do app: as próprias páginas do PDF, em imagem; toque amplia */
function relVisor() {
  const p = ui.relPdf; if (!p || document.getElementById('relVisor')) return;
  const urls = p.imagens.map(b => URL.createObjectURL(b)), v = document.createElement('div');
  v.id = 'relVisor'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true'); v.setAttribute('aria-label', 'Conferir relatório');
  v.innerHTML = `<header><span>Toque na página para ampliar</span><button class="btn pri small" type="button">Voltar</button></header><div class="rv-r">${urls.map((u, i) => `<img src="${u}" alt="Página ${i + 1} de ${urls.length}">`).join('')}</div>`;
  const fecha = () => { v.remove(); urls.forEach(u => URL.revokeObjectURL(u)); document.removeEventListener('keydown', tecla, true); };
  const tecla = e => { if (e.key === 'Escape') { e.stopPropagation(); fecha(); } };
  v.addEventListener('click', e => { e.stopPropagation(); if (e.target.closest('button')) return fecha(); const im = e.target.closest('img'); if (!im) return; const r = im.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height, rol = v.querySelector('.rv-r'); im.classList.toggle('z'); if (im.classList.contains('z')) { rol.scrollLeft = fx * im.offsetWidth - rol.clientWidth / 2; rol.scrollTop = im.offsetTop + fy * im.offsetHeight - rol.clientHeight / 2; } else rol.scrollLeft = 0; });
  document.addEventListener('keydown', tecla, true);
  document.body.appendChild(v);
}
const A = {
  relAbrir: () => { if (!T.cur) return; ui.rel = { tipo: (ui.rel && ui.rel.tipo) || 'semana', i: (ui.rel && ui.rel.aid === T.cur.aluno.id && ui.rel.i) || 0, obs: (ui.rel && ui.rel.aid === T.cur.aluno.id && ui.rel.obs) || '', plano: (ui.rel && ui.rel.aid === T.cur.aluno.id && ui.rel.plano) || '', de: ui.rel && ui.rel.de, ate: ui.rel && ui.rel.ate, aid: T.cur.aluno.id, sug: (ui.rel && ui.rel.aid === T.cur.aluno.id && ui.rel.sug) || '' }; relSheet(); },
  relTipo: d => { relLer(); ui.rel.tipo = d.v; ui.rel.i = 0; relSheet(); },
  relGerar: async (d, b) => {
    const c = T.cur; if (!c || !ui.rel) return; relLer();
    const R = ui.rel, P = R.tipo === 'livre' ? periodoLivre(R.de, R.ate) : periodos(R.tipo)[R.i] || periodos(R.tipo)[0];
    if (!P) return toast('Escolha as duas datas.');
    if (b) { b.disabled = true; b.textContent = 'Gerando o PDF…'; }
    try {
      if (c.cardioLogs === undefined) { try { c.cardioLogs = await CD.loadLogs(c.aluno.id); } catch (e) { c.cardioLogs = []; } }
      const { r, pl } = relConta(c, P);
      const treinador = (ME.treinador && ME.treinador.nome) || NOME_TREINADOR;
      const { blob, paginas, imagens } = await gerarPdf({ aluno: c.aluno, P, r, obs: R.obs, treinador, fmt, U, num, AQUEC, treino: pl ? pl.name : null });
      if (T.cur !== c) return;
      if (ui.relPdf) URL.revokeObjectURL(ui.relPdf.url);
      const nome = `relatorio-${pl ? slugArq(pl.name) + '-' : ''}${R.tipo === 'semana' ? 'semanal' : R.tipo === 'mes' ? 'mensal' : 'periodo'}-${slugArq(c.aluno.nome) || 'aluno'}-${new Date(P.ini).toLocaleDateString('sv')}.pdf`;
      ui.relPdf = { file: new File([blob], nome, { type: 'application/pdf' }), url: URL.createObjectURL(blob), paginas, imagens };
      let share = false; try { share = !!(navigator.canShare && navigator.canShare({ files: [ui.relPdf.file] })); } catch (e) { }
      ui.relInfo = `${pl ? esc(pl.name) + ' · ' : ''}${R.tipo === 'semana' ? 'Semanal' : R.tipo === 'mes' ? 'Mensal' : 'Período escolhido'} · ${esc(P.txt)}${r.n ? ` · ${r.n} treino${r.n > 1 ? 's' : ''}` : ''}`; ui.relNome = c.aluno.nome; ui.relShareOk = share;
      return relProntoSheet();
    } catch (e) { toast('Não foi possível gerar o PDF. Tente de novo.'); if (b && b.isConnected) { b.disabled = false; b.textContent = 'Gerar PDF'; } }
  },
  relShare: async () => { const p = ui.relPdf; if (!p) return; try { await navigator.share({ files: [p.file] }); } catch (e) { if (e && e.name !== 'AbortError') A.relBaixar(); } },
  relBaixar: () => { const p = ui.relPdf; if (!p) return; if (ehIOS() && ui.relShareOk) return navigator.share({ files: [p.file] }).catch(() => { }); const a = document.createElement('a'); a.href = p.url; a.download = p.file.name; document.body.appendChild(a); a.click(); a.remove(); },
  relVer: () => relVisor(),
  tab: async d => {
    if (ME.role !== 'aluno') return; ui.view = d.v; ui.vgm = 'lista'; ui.hm = ui.hm || 'prog';
    if (d.v === 'anamnese' && !ui.anamEdit && (!S.anam || !S.anam.length)) { ui.anamDraft = {}; }
    if (d.v === 'duvidas') { render(); await CH.abrirAluno(); }
    if (d.v === 'cardio' && S.cardioLogs === undefined) { render(); try { S.cardioLogs = S.cardio ? await CD.loadLogs(ME.aluno.id) : []; } catch (e) { S.cardioLogs = []; toast('Sem conexão: os registros de cardio aparecem quando a internet voltar.'); } }
    if (d.v === 'fotos' && S.fotos === undefined) { S.fotosLoading = true; render(); try { S.fotos = await X.loadFotos(ME.aluno.id); } catch (e) { S.fotos = []; toast('Não consegui carregar as fotos.'); } S.fotosLoading = false; }
    render(); scrollTo(0, 0);
  },
  goSetup: () => { ui.view = 'setup'; render(); }, goLogin: () => { ui.view = 'login'; ui.err = ''; render(); },
  forgot: () => { const em = ($('#lEmail') && $('#lEmail').value.trim()) || ''; sheet(`<h2>Esqueceu a senha?</h2><p class="muted">Digite o e-mail cadastrado. Você recebe uma senha nova na hora e cria a sua no primeiro acesso.</p><label class="f" style="margin-top:16px">E-mail<input id="fgEmail" type="email" inputmode="email" autocomplete="username" value="${esc(em)}" placeholder="seuemail@exemplo.com"></label><p class="err" id="fgErr"></p><div class="stack"><button class="btn pri" data-act="forgotSend">Enviar nova senha</button><button class="btn ghost" data-act="close">Cancelar</button></div>`); setTimeout(() => { const i = $('#fgEmail'); if (i && !i.value) i.focus(); }, 60); },
  forgotSend: async () => {
    const i = $('#fgEmail'), em = i ? i.value.trim() : '', er = $('#fgErr'), btn = $('#sheet button[data-act=forgotSend]');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { if (er) er.textContent = 'Digite um e-mail válido.'; return; }
    if (btn) { btn.disabled = true; btn.textContent = 'Enviando…'; }
    try {
      const { data, error } = await sb.functions.invoke('esqueci-senha', { body: { email: em, link: APP_URL() } });
      if (error || !data || !data.ok) throw new Error((data && data.erro) || (error && error.message) || 'falha');
      const le = $('#lEmail'); if (le) le.value = em;
      sheet(`<h2>Confira seu e-mail</h2><p class="muted">Se <b>${esc(em)}</b> estiver cadastrado, a senha nova chega em instantes, enviada por contato@workoutmantovani.com.br. Veja também a caixa de spam e a aba Promoções.</p><div class="stack"><button class="btn pri" data-act="close">Entendi</button></div>`);
    } catch (e) { if (btn) { btn.disabled = false; btn.textContent = 'Enviar nova senha'; } if (er) er.textContent = 'Não consegui enviar agora. Confira a internet ou fale com seu treinador pelo WhatsApp.'; }
  },
  logout: async () => { if (ME.presencial) return A.presSair(); CH.stop(); paraSync(); try { localStorage.removeItem('mt:snap'); } catch (e) { } try { await sb.auth.signOut(); } catch (e) { } ME.user = null; ME.role = null; S = { plans: [], goal: 4, notes: {}, history: [], active: null }; ui.view = 'login'; ui.err = ''; ui.nova = null; ui.anamEdit = false; ui.anamDraft = {}; ui.cmp = {}; ui.md = null; ui.ftab = 'fotos'; render(); },
  reload: async () => { try { if (ME.role === 'aluno') { await loadAluno(); toast('Treinos atualizados.'); } render(); } catch (e) { toast(errMsg(e)); } },
  virar: async () => { try { const r = await ok(sb.rpc('virar_treinador', { p_nome: NOME_TREINADOR })); if (!r) throw new Error('Já existe um treinador neste app.'); await enter(ME.user); } catch (e) { const el = $('#vErr'); if (el) el.textContent = errMsg(e); } },
  chPass: () => { ui.view = 'senha'; render(); },
  start: d => { closeSheet(); if (S.active) { sheet(`<h2>Já tem um treino aberto</h2><p class="muted">${esc(S.active.name)} está em andamento. Quer descartar e começar outro?</p><div class="stack"><button class="btn pri" data-act="tab" data-v="workout">Continuar o atual</button><button class="btn danger" data-act="forceStart" data-id="${esc(d.id)}">Descartar e iniciar</button></div>`); return; } startPlan(d.id); },
  forceStart: d => { closeSheet(); S.active = null; startPlan(d.id); },
  /* modo presencial: o treinador ajusta séries, metas, métodos e descanso durante o treino */
  /* ações do exercício no treino presencial, juntas num menu; cada botão chama a mesma ação de antes */
  prMenu: d => {
    if (!ME.presencial || !S.active) return; const ei = +d.ei, X = S.active.ex, e = X[ei]; if (!e) return;
    const it = (at, tit, sub, cls, off) => `<button class="pf-it${cls ? ' ' + cls : ''}" ${at}${off ? ' disabled' : ''}><span><b>${tit}</b>${sub ? `<small>${sub}</small>` : ''}</span></button>`;
    sheet(`<div class="eyebrow">Exercício ${ei + 1} de ${X.length}</div><h2 style="margin-top:8px">${esc(U(e.name))}</h2><div class="ex-menu">
      ${it(`data-act="pkOpen" data-mode="pres" data-i="${ei}"`, 'Trocar exercício', 'Escolher outro da biblioteca')}
      ${it(`data-act="ajAbrir" data-ei="${ei}"`, 'Ajustar séries', 'Repetições, método e descanso')}
      <div class="ex-mv">${it(`data-act="prMv" data-ei="${ei}" data-v="-1"`, I('subir', 18) + 'Subir', '', '', ei === 0)}${it(`data-act="prMv" data-ei="${ei}" data-v="1"`, I('descer', 18) + 'Descer', '', '', ei === X.length - 1)}</div>
      ${it(`data-act="prRm" data-ei="${ei}"`, 'Retirar do treino', '', 'sair')}</div><div class="stack"><button class="btn ghost" data-act="close">Fechar</button></div>`);
  },
  gifMin: (d, b) => { const k = d.k; if (GMIN.has(k)) GMIN.delete(k); else GMIN.add(k); try { localStorage.setItem('mt:gmin', JSON.stringify([...GMIN].slice(-200))); } catch (e) { } const min = GMIN.has(k); document.querySelectorAll('.gif-t').forEach(x => { if (x.dataset.k !== k) return; x.closest('.gif').classList.toggle('min', min); x.setAttribute('aria-expanded', String(!min)); }); },
  prMv: d => { if (!ME.presencial || !S.active) return; const X = S.active.ex, i = +d.ei, j = i + +d.v; if (j < 0 || j >= X.length) return; [X[i], X[j]] = [X[j], X[i]]; saveEstado(); closeSheet(); keepRender(); },
  prRm: d => { if (!ME.presencial || !S.active) return; const e = S.active.ex[+d.ei]; if (!e) return; const f = e.sets.filter(x => x.done).length;
    sheet(`<h2>Retirar ${esc(U(e.name))}?</h2><p class="muted">${f ? `As ${f} ${f === 1 ? 'série feita sai' : 'séries feitas saem'} deste treino e não entram no histórico.` : 'O exercício sai só deste treino. A ficha não muda.'}</p><div class="stack"><button class="btn danger" data-act="prRmOk" data-ei="${+d.ei}">Retirar</button><button class="btn ghost" data-act="close">Cancelar</button></div>`); },
  prRmOk: d => { if (!ME.presencial || !S.active) return; const i = +d.ei; if (S.active.ex.length < 2) { closeSheet(); return toast('O treino precisa de pelo menos um exercício.'); } S.active.ex.splice(i, 1); saveEstado(); closeSheet(); keepRender(); toast('Exercício retirado deste treino.'); },
  ajMais: d => { if (!ME.presencial) return; const e = S.active.ex[+d.ei], l = e.sets[e.sets.length - 1] || { kg: '0', reps: '0', meta: e.reps }; e.sets.push({ kg: l.kg, reps: l.reps, meta: l.meta || '', done: false, m: AQUEC.includes(l.m) ? 'normal' : (l.m || 'normal'), md: '' }); saveEstado(); keepRender(); },
  ajMenos: d => { if (!ME.presencial) return; const e = S.active.ex[+d.ei]; if (e.sets.length < 2) return; let i = e.sets.length - 1; while (i >= 0 && e.sets[i].done) i--; if (i < 0) return toast('Todas as séries já foram feitas.'); e.sets.splice(i, 1); saveEstado(); keepRender(); },
  ajAbrir: d => { if (!ME.presencial) return; const e = S.active.ex[+d.ei]; const v = e.sets.map(x => String(dscSerie(e, x))); ui.aj = { ei: +d.ei, rest: v.every(x => x === v[0]) ? v[0] : '', sets: e.sets.map((x, i) => ({ rest: v[i], meta: x.meta || '', m: x.m || 'normal', md: x.md || '', done: !!x.done })) }; ajSheet(); },
  ajAdd: () => { const A2 = ui.aj, l = A2.sets[A2.sets.length - 1] || { meta: '', m: 'normal' }; A2.sets.push({ rest: l.rest || '60', meta: l.meta, m: AQUEC.includes(l.m) ? 'normal' : l.m, md: '', done: false }); ajSheet(true); },
  ajRm: d => { const A2 = ui.aj; if (A2.sets.length < 2 || A2.sets[+d.si].done) return; A2.sets.splice(+d.si, 1); ajSheet(true); },
  ajSalvar: async d => {
    const A2 = ui.aj, e = S.active && S.active.ex[A2.ei]; if (!e) return closeSheet();
    const old = e.sets, seg = A2.sets.map(x => Math.max(0, Math.round(num(x.rest))) || num(e.rest) || 60);
    /* o descanso do exercício é o mais usado entre as séries; só a série diferente guarda o próprio */
    const rest = descMaisUsado(seg), proprio = i => seg[i] !== rest ? { rest: String(seg[i]) } : {};
    e.rest = rest; e.sets = A2.sets.map((x, i) => { const o = old[i] || old[old.length - 1] || { kg: '0', reps: '0' }; return { kg: old[i] ? o.kg : o.kg, reps: old[i] ? o.reps : (o.reps || '0'), done: old[i] ? !!old[i].done : false, meta: x.meta, m: x.m || 'normal', md: x.md || '', ...proprio(i) }; });
    const metas = e.sets.filter(x => !AQUEC.includes(x.m)).map(x => x.meta).filter(Boolean); if (metas.length) e.reps = metas.join(',');
    saveEstado(); ui.aj = null; closeSheet(); keepRender();
    if (d.ficha !== '1') return toast('Ajuste aplicado neste treino.');
    try {
      const r = await ok(sb.from('planos').select('dados').eq('aluno_id', ME.aluno.id).maybeSingle()); const dados = (r && r.dados) || {}; const pl = (dados.planos || []).find(x => x.id === S.active.planId);
      const fx = pl && (pl.ex || []).find(x => gk(x.name) === gk(e.name)); if (!fx) return toast('Ajuste aplicado neste treino. Não achei o exercício na ficha para salvar.');
      const spAnt = Array.isArray(fx.sp) ? fx.sp : spOf(fx); fx.sp = A2.sets.map((x, i) => { const { rest: _, ...ant } = spAnt[i] || spAnt[spAnt.length - 1] || {}; return { ...ant, ...proprio(i), m: x.m || 'normal', md: x.md || '', reps: x.meta || '', kg: (spAnt[i] && spAnt[i].kg) || '' }; }); fx.sets = fx.sp.length; fx.rest = rest; if (metas.length) fx.reps = metas.join(',');
      escritaLocal = Date.now(); await ok(sb.from('planos').update({ dados, atualizado_em: new Date().toISOString() }).eq('aluno_id', ME.aluno.id));
      S.plans = (dados.planos || []).slice().sort(byName); planoJson = planoChave(dados); toast('Ajuste aplicado e salvo para os próximos treinos.');
    } catch (er) { toast('Ajuste aplicado neste treino. Não consegui salvar na ficha: ' + errMsg(er)); }
  },
  exPular: d => { const e = S.active.ex[+d.ei]; if (!e) return; if (e.sets.some(x => x.done)) return sheet(`<h2>Pular ${esc(U(e.name))}</h2><p class="muted">As séries já feitas ficam registradas. As que faltam não entram neste treino.</p><div class="stack"><button class="btn pri" data-act="exPularOk" data-ei="${d.ei}">Pular o restante</button><button class="btn ghost" data-act="close">Cancelar</button></div>`); A.exPularOk(d); },
  exPularOk: d => { const e = S.active.ex[+d.ei]; closeSheet(); if (e.sets.some(x => x.done)) { e.sets = e.sets.filter(x => x.done); } else e.pulado = true; rest = null; dscCancela(); saveEstado(); keepRender(); toast('Exercício pulado.'); },
  exVoltar: d => { const e = S.active.ex[+d.ei]; if (!e) return; e.pulado = false; saveEstado(); keepRender(); },
  exDepois: d => { const i = +d.ei, ex = S.active.ex, bl = blocos(ex)[i]; if ((bl ? bl.ult : i) >= ex.length - 1) return; const vao = (bl ? bl.g : [i]).map(j => ex[j]); S.active.ex = ex.filter(x => !vao.includes(x)).concat(vao); /* o bi-set vai inteiro */ saveEstado(); render(); toast(bl ? `${bl.nome} movido para o fim do treino.` : 'Exercício movido para o fim do treino.'); },
  chk: d => {
    audioOk(); const comTeclado = document.body.classList.contains('kb');
    const e = S.active.ex[d.ei], s = e.sets[d.si];
    if (!s.done && !num(s.reps)) { toast('Digite as repetições que você fez nesta série.'); const inp = document.querySelector(`[data-f="reps"][data-ei="${d.ei}"][data-si="${d.si}"]`); if (inp) inp.focus({ preventScroll: comTeclado }); return; }
    s.done = !s.done;
    if (s.done) {
      usaEx(e, +d.si); restFim = 0; restBip = 0; $('#rest').classList.remove('fim');
      /* cada série concluída encerra o descanso anterior: ou começa o dela, ou (bi-set e tri-set no meio da volta, drop-set, fim do treino) não há descanso */
      const w = volta(S.active.ex, +d.ei, +d.si), emenda = !!w && w.falta != null, eD = w ? S.active.ex[w.b.ult] : e, sD = w ? eD.sets[w.b.R[w.b.ult][w.v]] || s : s;
      if (emenda) toast(`${w.b.nome}: agora ${U(S.active.ex[w.falta].name)}, sem descanso.`);
      if (proximaSerie(S.active) && !emenda && (w || s.m !== 'drop')) { const seg = dscSerie(eD, sD); rest = { end: Date.now() + seg * 1000, total: seg, de: s }; pegaToken().then(dscAgenda); }
      else if (rest) { rest = null; dscCancela(); }
    } else if (rest && rest.de === s) { rest = null; dscCancela(); } /* desmarcou a série que iniciou o descanso */
    saveEstado(); keepRender();
    if (s.done) { /* confirmação: o check "estala", o celular vibra de leve e, se fechou o exercício, o número acende */
      const b = document.querySelector(`.chk[data-ei="${d.ei}"][data-si="${d.si}"]`); if (b) b.classList.add('pop');
      if (e.sets.every(x => x.done)) { const c = document.querySelector(`.ex[data-exi="${d.ei}"]`); if (c) c.classList.add('just'); if (ui.foco && proximaSerie(S.active)) focoSegue(+d.ei); }
      else if (ui.foco && blocos(S.active.ex)[+d.ei]) focoSegue(+d.ei);
      const bk = melhores()[gk(e.name)], kg = num(s.kg);
      if (bk != null && kg > bk && kg > (e.prKg || 0)) { e.prKg = kg; saveEstado(); const sr = b && b.closest('.sr'); if (sr) sr.classList.add('prflash'); fitaRecorde(U(e.name), kg, kg - bk); try { if (navigator.vibrate) navigator.vibrate([40, 60, 40, 60, 180]); } catch (x) { } }
      else try { if (navigator.vibrate) navigator.vibrate(12); } catch (x) { }
    }
  },
  addSet: d => { const e = S.active.ex[d.ei], l = e.sets[e.sets.length - 1] || { kg: '0', reps: '10' }; e.sets.push({ kg: l.kg, reps: l.reps, done: false, m: 'normal', md: '' }); saveEstado(); keepRender(); },
  delSet: d => { S.active.ex[d.ei].sets.pop(); saveEstado(); keepRender(); },
  exMenu: d => { const e = S.active.ex[d.ei]; sheet(`<h2>${esc(U(e.name))}</h2><label class="f" style="margin-top:12px">Descanso (segundos)<input inputmode="numeric" id="restIn" value="${num(e.rest)}"></label><div class="stack"><button class="btn pri" data-act="exSave" data-ei="${d.ei}">Salvar</button><div class="row2" style="grid-template-columns:1fr 1fr;margin:0"><button class="btn ghost" data-act="exMv" data-ei="${d.ei}" data-v="-1">${I("subir", 18)}Subir</button><button class="btn ghost" data-act="exMv" data-ei="${d.ei}" data-v="1">${I("descer", 18)}Descer</button></div><button class="btn danger" data-act="exRm" data-ei="${d.ei}">Pular este exercício hoje</button></div>`); },
  exSave: d => { S.active.ex[d.ei].rest = num($('#restIn').value) || 60; S.active.ex[d.ei].sets.forEach(x => delete x.rest); saveEstado(); closeSheet(); keepRender(); },
  exMv: d => { const a = S.active.ex, i = +d.ei, j = i + +d.v; if (j >= 0 && j < a.length) { [a[i], a[j]] = [a[j], a[i]]; saveEstado(); } closeSheet(); keepRender(); },
  exRm: d => { S.active.ex.splice(d.ei, 1); saveEstado(); closeSheet(); keepRender(); },
  mInfo: d => { const e = S.active.ex[d.ei], s = e.sets[d.si], m = METHODS.find(x => x[0] === s.m) || [s.m, mNome(s) || 'Normal', '']; sheet(`<div class="eyebrow">Série ${+d.si + 1} · ${esc(U(e.name))}</div><h2 style="margin-top:8px">${esc(s.m === 'outro' && s.md ? s.md : m[1])}</h2><p class="muted">${esc(m[2])}</p>${s.md && s.m !== 'outro' ? `<div class="ori"><b>Como fazer</b>${esc(s.md)}</div>` : ''}<p class="note">Método definido pelo seu treinador.</p><div class="stack"><button class="btn pri" data-act="close">Ok</button></div>`); },
  mPick: d => { const s = S.active.ex[d.ei].sets[d.si], cur = s.m || 'normal'; ui.mSel = cur;
    sheet(`<h2>Método · série ${+d.si + 1}</h2><p class="muted" style="margin:0">${esc(U(S.active.ex[d.ei].name))}</p><div class="mgrid">${METHODS.map(m => `<button class="mopt${m[0] === cur ? ' on' : ''}" data-act="mSet" data-v="${esc(m[0])}"><b>${esc(m[1])}</b><span>${esc(m[2])}</span></button>`).join('')}</div><label class="f" style="margin-top:16px">Detalhe (opcional)<input class="mdet" id="mDet" value="${esc(s.md || '')}" placeholder="Ex.: 60 → 45 → 30 kg"></label><div class="stack"><button class="btn pri" data-act="mSave" data-ei="${d.ei}" data-si="${d.si}">Salvar</button></div>`); },
  mSet: d => { ui.mSel = d.v; document.querySelectorAll('.mopt').forEach(b => b.classList.toggle('on', b.dataset.v === d.v)); },
  mSave: d => { const s = S.active.ex[d.ei].sets[d.si]; s.m = ui.mSel || 'normal'; s.md = s.m === 'normal' ? '' : $('#mDet').value.trim(); saveEstado(); closeSheet(); keepRender(); },
  cancel: () => sheet(`<h2>Descartar treino?</h2><p class="muted">As séries marcadas hoje não serão salvas.</p><div class="stack"><button class="btn pri" data-act="close">Continuar treinando</button><button class="btn danger" data-act="discard">Descartar</button></div>`),
  discard: () => { S.active = null; rest = null; dscCancela(); saveEstado(); closeSheet(); ui.view = 'home'; render(); },
  finish: () => finish(),
  sugAplica: d => { const e = S.active.ex[+d.ei], prev = prevFor(e.name, S.history), sg = sugCarga(e, prev); if (!sg) return; e.sets.forEach((x, i) => { if (!x.done && !AQUEC.includes(x.m)) x.kg = String(Math.max(num(x.kg), num((prev[i] || {}).kg) + sg.inc)).replace('.', ','); }); saveEstado(); keepRender(); toast(`Carga ajustada: +${fmt(sg.inc)} kg nas séries que faltam.`); },
  focoTg: () => { ui.foco = !ui.foco; ui.focoI = null; try { localStorage.setItem('mt:foco', ui.foco ? '1' : ''); } catch (e) { } render(); },
  focoIr: d => { ui.focoI = Math.max(0, Math.min(S.active.ex.length - 1, (ui.focoI || 0) + +d.v)); keepRender(); },
  cqVer: d => { const c = CONQ.find(x => x[0] === d.id), ok2 = conquistas(S.history, S.goal).includes(d.id); if (!c) return; sheet(`<div class="cq-sh${ok2 ? ' on' : ''}">${conqIc(c[0], 56)}<h2>${esc(c[1])}</h2><p class="muted">${esc(c[2])}</p></div><div class="stack">${ok2 ? `<button class="btn pri" data-act="cqShare" data-id="${esc(c[0])}">Compartilhar nos Stories</button>` : '<p class="muted sm" style="text-align:center;margin:0">Ainda bloqueada. Continue treinando.</p>'}<button class="btn ghost" data-act="close">Fechar</button></div>`); },
  cqShare: async d => { const f = await storyConquista(d.id); if (!f) return toast('Não foi possível gerar a imagem.'); try { if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); return; } } catch (e) { if (e && e.name === 'AbortError') return; } const u = URL.createObjectURL(f), a2 = document.createElement('a'); a2.href = u; a2.download = f.name; a2.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); },
  rpeSet: d => { document.querySelectorAll('#sheet .rpe').forEach(b => { const on = b.dataset.v === d.v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); salvaSessao('rpe', +d.v); },
  sonoSet: d => { document.querySelectorAll('#sheet .sono').forEach(b => { const on = b.dataset.v === d.v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); salvaSessao('sono', d.v); },
  vgModo: d => { ui.vgm = d.v; keepRender(); },
  bmInfo: d => { const c = ME.role === 'aluno' ? null : T.cur; const md = c ? metaData(c.hist, c.dados.planos, c.dados.meta) : metaData(S.history, S.plans, S.goal); const o = md.done[d.g] || { s: 0 }, a = md.alvo[d.g] || 0; toast(a ? `${d.g}: ${o.s} de ${a} séries nesta semana` : `${d.g}: ${o.s} ${o.s === 1 ? 'série' : 'séries'} nesta semana, sem meta na ficha`); },
  alFiltro: d => { ui.alf = ui.alf === d.v ? '' : d.v; render(); },
  relMes: async d => { const w = window.open('', '_blank'); if (!w) return toast('Permita pop-ups para gerar o relatório.'); const c = T.cur; if (c.medidas == null) { try { w.document.write('<p style="font:16px system-ui;padding:24px">Gerando relatório…</p>'); } catch (e) { } try { c.medidas = await M.load(c.aluno.id); } catch (e) { c.medidas = []; } } try { w.document.open(); } catch (e) { } relatorio(c, +(d.v || 0), w); },
  modelos: () => modelosSheet(),
  fmSalvar: () => sheet(`<h2>Salvar como modelo</h2><p class="muted sm">A ficha atual de ${esc(T.cur.aluno.nome)} (${T.cur.dados.planos.length} treinos) vira um modelo que você aplica em qualquer aluno.</p><div class="fields"><label class="f">Nome do modelo<input id="mdNome" placeholder="Ex.: Hipertrofia iniciante ABC" value=""></label></div><div class="stack"><button class="btn pri" data-act="fmSalvarOk">Salvar modelo</button><button class="link mute" data-act="modelos">Voltar</button></div>`),
  fmSalvarOk: async () => { const nome = ($('#mdNome') || {}).value || ''; if (!nome.trim()) return toast('Dê um nome ao modelo.'); if (ui.salvandoModelo) return; ui.salvandoModelo = true; try { const r = await ok(sb.from('modelos').insert({ id: uuid(), nome: nome.trim(), dados: { planos: JSON.parse(JSON.stringify(T.cur.dados.planos)), meta: T.cur.dados.meta || 4 } }).select().single()); modelosCache = (modelosCache || []).concat(r).sort((x, y) => String(x.nome).localeCompare(String(y.nome), 'pt')); toast('Modelo salvo.'); modelosSheet(); } catch (e) { toast(errMsg(e)); } finally { ui.salvandoModelo = false; } },
  fmAplicar: async d => { const m = (await modelos()).find(x => x.id === d.id); if (!m) return; const pl = ((m.dados && m.dados.planos) || []).filter(p => p && p.ex); if (!pl.length) return toast('Esse modelo está vazio.'); ui.cp = { de: 'modelo ' + m.nome, planos: JSON.parse(JSON.stringify(pl)), sel: pl.map(() => true), modo: (T.cur.dados.planos || []).length ? 'add' : 'sub', meta: (m.dados && m.dados.meta) || 4 }; cpSheet(); },
  fmDel: d => sheet(`<h2>Excluir modelo?</h2><p class="muted">Os alunos que já receberam essa ficha não são afetados.</p><div class="stack"><button class="btn danger" data-act="fmDelOk" data-id="${esc(d.id)}">Excluir modelo</button><button class="link mute" data-act="modelos">Cancelar</button></div>`),
  fmDelOk: async d => { try { await ok(sb.from('modelos').delete().eq('id', d.id)); modelosCache = (modelosCache || []).filter(x => x.id !== d.id); toast('Modelo excluído.'); modelosSheet(); } catch (e) { toast(errMsg(e)); } },
  fimShare: () => {
    const f = ui.fim && ui.fim.file; if (!f) return;
    try { if (navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f] }).catch(() => { }); return; } } catch (e) { }
    const u = URL.createObjectURL(f), a = document.createElement('a'); a.href = u; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000);
    toast('Imagem salva. Poste nos Stories marcando @workoutmantovani');
  },
  dscX: () => { try { localStorage.setItem('mt:dsc-x', '1'); } catch (e) { } keepRender(); },
  restAdd: d => { if (!rest) return; rest.end += +d.v * 1000; rest.total = Math.max(rest.total + +d.v, 1); tick(); /* tirar tempo pode encerrar o descanso aqui */ if (!rest || rest.end - Date.now() < 2500) dscCancela(); else dscAgenda(); },
  restSkip: () => { rest = null; dscCancela(); tick(); },
  hm: d => { ui.hm = d.v; render(); },
  cstMes: () => { ui.cstMes = !ui.cstMes; keepRender(); },
  evo: async d => { if (d.v === 'fotos' || d.v === 'medidas') { ui.ftab = d.v; ui.md = null; await A.tab({ v: 'fotos' }); if (d.v === 'medidas') A.ftab({ v: 'medidas' }); return; } ui.hm = d.v; if (ui.view !== 'hist') A.tab({ v: 'hist' }); else render(); },
  /* editar treino registrado: abre sempre a versão mais recente do banco (outro aparelho pode ter mudado) */
  editHist: async d => {
    const isAluno = ME.role === 'aluno', H = isAluno ? S.history : T.cur.hist; let h = H.find(x => x.id === d.id); if (!h) return;
    const pend = isAluno && pending.some(p => p.id === d.id);
    if (!pend && navigator.onLine && !window.SUPA_LIB) { try { const r = await ok(sb.from('sessoes').select('*').eq('id', d.id).maybeSingle()); if (r) { const f = rowToHist(r); h.ex = f.ex; h.name = f.name; } } catch (e) { } }
    ui.edH = { id: h.id, nome: h.name, base: JSON.stringify(h.ex), ex: h.ex.map((e, i) => ({ ...e, pos: ocorrencia(h.ex, i), g: grupoDe(e.name, e.g), g2: e.g2 || '', sets: e.sets.map(s => ({ ...s, kg: String(num(s.kg)).replace('.', ','), reps: String(num(s.reps)) })) })) }; edHSheet();
  },
  /* atalho do histórico: abre o editor do treino já na busca de exercício */
  addExHist: async d => { await A.editHist(d); if (ui.edH && ui.edH.id === d.id) A.pkOpen({ mode: 'edhAdd', i: -1 }); },
  edHAdd: d => { const e = ui.edH.ex[+d.ei], l = e.sets[e.sets.length - 1] || { kg: '0', reps: '0' }; e.sets.push({ kg: l.kg, reps: l.reps, ...(l.m && !AQUEC.includes(l.m) ? { m: l.m } : {}) }); edHSheet(true); },
  edHDel: d => { ui.edH.ex[+d.ei].sets.splice(+d.si, 1); edHSheet(true); },
  edHSave: async () => {
    const E = ui.edH; if (!E) return; if (enviando.has(E.id)) return toast('Esse treino ainda está sendo enviado. Tente de novo em instantes.'); const trocas = E.ex.filter(e => e.pos && e.troca && gk(e.troca) !== gk(e.name)).map(e => ({ velho: e.troca, novo: UP(e.name), ...e.pos })), gruposMao = E.ex.filter(e => e.gEdit).map(e => [e.name, e.g, e.g2]);
    const nome = (E.nome || '').trim() || 'Treino', ex = E.ex.map(({ troca, pos, ...e }) => ({ ...e, name: UP(e.name), g2: e.g2 && e.g2 !== e.g ? e.g2 : undefined, sets: e.sets.map(s => { const o = { kg: num(s.kg), reps: num(s.reps) }; if (s.m && s.m !== 'normal') { o.m = s.m; if (s.md) o.md = s.md; if (s.mn) o.mn = s.mn; } if (s.mt) o.mt = s.mt; if (s.dsc) o.dsc = s.dsc; return o; }).filter(s => s.reps > 0) })).filter(e => e.sets.length);
    if (!ex.length) { toast('Deixe pelo menos uma série com repetições.'); return; }
    const isAluno = ME.role === 'aluno', H = isAluno ? S.history : T.cur.hist, h = H.find(x => x.id === E.id); if (!h) return;
    const nh = { ...h, ex, name: nome }, volume = Math.round(vol(nh)), pend = isAluno && pending.find(p => p.id === E.id);
    try {
      if (pend) { pend.exercicios = ex; pend.volume = volume; pend.nome = nome; }
      else {
        if (E.base && !window.SUPA_LIB) { const r = await ok(sb.from('sessoes').select('exercicios,nome').eq('id', E.id).maybeSingle()); if (r && JSON.stringify(r.exercicios || []) !== E.base) { h.ex = r.exercicios || []; h.name = r.nome; ui.edH = null; closeSheet(); keepRender(); toast('Este treino tinha sido alterado em outro aparelho. Abra de novo para editar a versão atual.'); return; } }
        escritaLocal = Date.now(); await ok(sb.from('sessoes').update({ nome, exercicios: ex, volume }).eq('id', E.id));
      }
      h.ex = ex; h.name = nome; if (isAluno) { writeLocal(); saveSnap(); } ui.edH = null; closeSheet(); keepRender(); toast('Treino atualizado.');
      /* treinador: a troca feita aqui vale também na ficha e no resto do histórico; grupos corrigidos à mão vão para a biblioteca */
      if (!isAluno && T.cur && (trocas.length || gruposMao.length)) {
        const c = T.cur; let nf = 0, ns = 0;
        if (trocas.length) { const r = await trocaEmTudo(c.aluno.id, trocas, c.dados, c.hist, { sessao: E.id }, n => { if (n) savePlanos(); }); nf += r.nf; ns += r.ns; }
        for (const [nm, g, g2] of gruposMao) { await libGrupos(nm, g, g2); (c.dados.planos || []).forEach(p => (p.ex || []).forEach(x => { if (gk(x.name) === gk(nm)) { x.g = ''; x.g2 = ''; nf++; } })); }
        if (nf) savePlanos(); keepRender();
        const partes = [trocas.length ? `troca feita${nf ? ' na ficha' : ''}${ns ? ` e em mais ${ns} ${ns === 1 ? 'treino' : 'treinos'} do histórico` : ''}` : '', gruposMao.length ? 'grupos salvos na biblioteca' : ''].filter(Boolean);
        toast(`Treino atualizado: ${partes.join('; ')}.`);
      }
    } catch (e) { toast(errMsg(e)); }
  },
  fxAbrir: d => {
    if (!podeFicha()) return; const H = ME.presencial ? S.history : T.cur.hist, h = H.find(x => x.id === d.id); if (!h) return;
    const P = fxPlanos(), p = P.find(x => x.id === h.planId) || P.find(x => gk(x.name) === gk(h.name)); ui.fx = { h, alvo: p ? p.id : '', foco: (p && p.focus) || '', ex: fxMonta(h, p && p.id, P) }; fxSheet();
  },
  fxSalvar: async () => {
    const F = ui.fx; if (!F || F.indo || !podeFicha()) return; F.indo = true; let ant = null, nome = '', id = F.alvo;
    const ex = F.ex.map(e => { const seg = e.sets.map(x => Math.max(0, Math.round(num(x.rest))) || 60), rest = descMaisUsado(seg); const o = { id: rid(), name: e.name, g: e.g, g2: e.g2, ori: e.ori, gif: e.gif, rest, m: 'normal', md: '', mAll: false, sp: e.sets.map((x, i) => ({ reps: String(x.reps).trim(), kg: num(x.kg) ? String(num(x.kg)).replace('.', ',') : '', m: x.m, md: x.md, ...(seg[i] !== rest ? { rest: String(seg[i]) } : {}) })) }; syncSp(o); return o; });
    try {
      await fxGrava(dados => {
        const L = dados.planos, i = id ? L.findIndex(x => x.id === id) : -1; if (id && i < 0) throw new Error('Esse treino não está mais na ficha. Abra de novo e escolha outro.');
        if (i >= 0) { ant = L[i]; nome = ant.name; L[i] = { ...ant, focus: F.foco.trim(), ex }; }
        else { id = rid(); const usados = L.map(x => gk(x.name)); let k = 0; while (usados.includes(gk('Treino ' + String.fromCharCode(65 + k))) && k < 25) k++; nome = 'Treino ' + String.fromCharCode(65 + k); L.push({ id, name: nome, focus: F.foco.trim(), ex }); }
      });
      ui.fx = null; ui.fxAnt = { id, ant, nome }; keepRender();
      sheet(`<h2>${esc(nome)} ${ant ? 'atualizado' : 'criado'}</h2><p class="muted">${ex.length} ${ex.length === 1 ? 'exercício' : 'exercícios'} na ficha. ${ant ? 'Se quiser o treino anterior de volta, desfaça agora.' : ''}</p><div class="stack"><button class="btn pri" data-act="close">Pronto</button><button class="btn ghost" data-act="fxDesfaz">Desfazer</button></div>`);
    } catch (e) { F.indo = false; toast('Não consegui salvar a ficha: ' + errMsg(e)); }
  },
  fxDesfaz: async () => {
    const A2 = ui.fxAnt; if (!A2) return; ui.fxAnt = null;
    try { await fxGrava(dados => { const i = dados.planos.findIndex(x => x.id === A2.id); if (A2.ant) { if (i >= 0) dados.planos[i] = A2.ant; else dados.planos.push(A2.ant); } else if (i >= 0) dados.planos.splice(i, 1); }); closeSheet(); keepRender(); toast(A2.ant ? `${A2.nome} voltou a ser o anterior.` : `${A2.nome} foi retirado da ficha.`); }
    catch (e) { ui.fxAnt = A2; toast('Não consegui desfazer: ' + errMsg(e)); }
  },
  delHist: d => sheet(`<h2>Excluir este treino?</h2><p class="muted">${ME.role === 'aluno' ? 'O treino sai do seu histórico, dos gráficos e do que seu treinador vê.' : 'O treino sai do histórico e dos gráficos do aluno.'} Não dá para desfazer.</p><div class="stack"><button class="btn danger" data-act="delHistOk" data-id="${esc(d.id)}">Excluir treino</button><button class="btn ghost" data-act="close">Cancelar</button></div>`),
  delHistOk: async d => {
    if (enviando.has(d.id)) return toast('Esse treino ainda está sendo enviado. Tente de novo em instantes.');
    const isAluno = ME.role === 'aluno', pend = isAluno && pending.some(p => p.id === d.id);
    try {
      if (!pend) { escritaLocal = Date.now(); await ok(sb.from('sessoes').delete().eq('id', d.id)); }
      if (isAluno) { S.history = S.history.filter(h => h.id !== d.id); pending = pending.filter(p => p.id !== d.id); writeLocal(); }
      else T.cur.hist = T.cur.hist.filter(h => h.id !== d.id);
      closeSheet(); keepRender(); toast('Treino excluído.');
    } catch (e) { toast(errMsg(e)); }
  },
  close: () => closeSheet(),
  copyMsg: async () => { try { await navigator.clipboard.writeText(ui.lastMsg || ''); toast('Mensagem copiada.'); } catch (e) { toast('Não consegui copiar; selecione o texto e copie.'); } },
  // ---- treinador
  openAluno: d => openAluno(d.id),
  backAlunos: async () => { ui.view = 'alunos'; T.cur = null; render(); try { await loadAlunos(); render(); } catch (e) { } },
  ftab: async d => {
    ui.ftab = d.v; ui.md = null; render(); if (d.v !== 'medidas') return;
    if (ME.role === 'aluno') {
      if (S.medidas !== undefined || S.medidasLoading) return;
      S.medidasLoading = true; render();
      try { S.medidas = await M.load(ME.aluno.id); } catch (e) { S.medidas = []; toast('Não consegui carregar as medidas.'); }
      S.medidasLoading = false; render(); return;
    }
    const c = T.cur; if (!c || c.medidas != null) return;
    try { c.medidas = await M.load(c.aluno.id); } catch (e) { c.medidas = []; toast('Não consegui carregar: ' + errMsg(e)); }
    if (T.cur === c) render();
  },
  atab: async d => {
    ui.atab = d.v; ui.anamVer = null; ui.md = null; render(); const c = T.cur; if (!c) return;
    if (d.v === 'medidas') return A.ftab({ v: 'medidas' });
    if (d.v === 'cardio' && c.cardioLogs === undefined) { CD.loadLogs(c.aluno.id).then(l => { c.cardioLogs = l; if (ui.atab === 'cardio') keepRender(); }).catch(() => { c.cardioLogs = []; }); }
    try { if (d.v === 'fotos' && c.fotos == null) { c.fotos = await X.loadFotos(c.aluno.id); render(); } if (d.v === 'anam' && c.anam == null) { c.anam = await X.loadAnam(c.aluno.id); render(); } }
    catch (e) { if (d.v === 'fotos') c.fotos = []; else c.anam = []; toast('Não consegui carregar: ' + errMsg(e)); render(); }
  },
  novoAluno: () => sheet(`<h2>Novo aluno</h2><form id="fNovo" class="fields" style="margin-top:16px"><label class="f">Nome completo<input id="naNome" required></label><label class="f">E-mail (será o login)<input id="naEmail" type="email" inputmode="email" required></label><label class="f">WhatsApp (com DDD)<input id="naTel" inputmode="tel" placeholder="11 99999-9999"></label><label class="f">Sexo<select id="naSexo" required><option value="">Selecione</option><option value="F">Feminino</option><option value="M">Masculino</option></select></label><label class="f">Objetivo<input id="naObj" placeholder="Ex.: hipertrofia"></label>
    <label class="f">Começar com<select id="naMod"><option value="vazio">Treino em branco</option><option value="abc">Modelo ABC (exemplo)</option>${T.alunos.map(a => `<option value="copy:${esc(a.id)}">Copiar de ${esc(a.nome)}</option>`).join('')}</select></label>
    <p class="err" id="naErr"></p><button class="btn pri wide" type="submit">Cadastrar e gerar acesso</button><button class="btn ghost wide" type="button" data-act="close">Cancelar</button></form>`),
  saveAluno: async () => { const a = T.cur.aluno, f = {}; document.querySelectorAll('[data-af]').forEach(i => f[i.dataset.af] = i.value.trim()); if ('sexo' in f) f.sexo = f.sexo || null; if (!f.nome) return toast('O nome não pode ficar vazio.');
    try { const r = await ok(sb.from('alunos').update(f).eq('id', a.id).select().single()); Object.assign(a, r); const i = T.alunos.findIndex(x => x.id === a.id); if (i >= 0) T.alunos[i] = a; toast('Dados salvos.'); render(); } catch (e) { toast(errMsg(e)); } },
  resetPass: async () => { const a = T.cur.aluno, senha = genPass(); try { await ok(sb.rpc('redefinir_senha_aluno', { p_aluno: a.id, p_senha: senha })); a.trocar_senha = true; conviteSheet(a, senha, false); } catch (e) { toast(errMsg(e)); } },
  toggleAtivo: async () => { const a = T.cur.aluno; try { const r = await ok(sb.from('alunos').update({ ativo: !a.ativo }).eq('id', a.id).select().single()); Object.assign(a, r); toast(a.ativo ? 'Acesso reativado.' : 'Acesso pausado.'); render(); } catch (e) { toast(errMsg(e)); } },
  delAluno: () => sheet(`<h2>Excluir ${esc(T.cur.aluno.nome)}?</h2><p class="muted">Apaga os treinos e todo o histórico deste aluno. Não dá para desfazer. Se quiser só bloquear, use “Pausar acesso”.</p><div class="stack"><button class="btn danger" data-act="delAlunoOk">Excluir definitivamente</button><button class="btn ghost" data-act="close">Cancelar</button></div>`),
  delAlunoOk: async () => { try { await ok(sb.from('alunos').delete().eq('id', T.cur.aluno.id)); closeSheet(); toast('Aluno excluído.'); A.backAlunos(); } catch (e) { toast(errMsg(e)); } },
  goal: d => { const c = T.cur.dados; c.meta = Math.min(7, Math.max(1, (c.meta || 4) + +d.v)); savePlanos(); render(); },
  newPlan: () => { const P = T.cur.dados.planos; const p = { id: rid(), name: 'Treino ' + String.fromCharCode(65 + P.length % 26), focus: '', ex: [] }; P.push(p); savePlanos(); ui.pid = p.id; render(); scrollTo(0, 0); },
  dupPlan: d => { const P = T.cur.dados.planos, src = P[+d.i]; const p = JSON.parse(JSON.stringify(src)); p.id = rid(); p.name = src.name + ' (cópia)'; p.ex.forEach(e => e.id = rid()); P.splice(+d.i + 1, 0, p); savePlanos(); render(); },
  editPlan: d => { ui.pid = d.id; render(); scrollTo(0, 0); },
  donePlan: () => { ui.pid = null; T.cur.dados.planos.sort(byName); savePlanos(); render(); scrollTo(0, 0); },
  spAdd: d => { const ex = curPlan().ex[+d.xi]; ex.sp = spOf(ex).map(x => ({ ...x })); const l = ex.sp[ex.sp.length - 1]; ex.sp.push({ reps: l.reps, kg: l.kg, m: 'normal', md: '' }); syncSp(ex); savePlanos(); keepRender(); },
  spDel: d => { const ex = curPlan().ex[+d.xi]; ex.sp = spOf(ex).map(x => ({ ...x })); if (ex.sp.length > 1) ex.sp.pop(); syncSp(ex); savePlanos(); keepRender(); },
  planAddEx: () => { const p = curPlan(); p.ex.push({ id: rid(), name: '', sets: 3, reps: '10', kg: '', rest: 60, ori: '', m: 'normal', md: '', mAll: false, sp: [{ reps: '10', kg: '', m: 'normal', md: '' }, { reps: '10', kg: '', m: 'normal', md: '' }, { reps: '10', kg: '', m: 'normal', md: '' }] }); savePlanos(); render(); const i = document.querySelectorAll('[data-pe="name"]'); const l = i[i.length - 1]; if (l) { l.scrollIntoView({ block: 'center' }); l.focus(); } },
  mv: d => { const a = curPlan().ex, i = +d.xi, j = i + +d.v; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; savePlanos(); keepRender(); },
  rmEx: d => { curPlan().ex.splice(+d.xi, 1); savePlanos(); closeSheet(); keepRender(); toast('Exercício excluído.'); },
  abrirBiblio: () => { ui.view = 'biblio'; render(); scrollTo(0, 0); },
  bibTab: d => { ui.bt = d.v; render(); scrollTo(0, 0); },
  mxNovo: () => { ui.mxAlvo = null; ui.mxEd = { nome: '', descricao: '' }; mxSheet(); },
  gifZoom: d => {
    const src = d.src; if (!src) return; const de = document.activeElement; soltaTeclado(); const z = document.createElement('div'); z.className = 'gz'; z.setAttribute('role', 'dialog'); z.setAttribute('aria-modal', 'true'); z.setAttribute('aria-label', 'Execução ampliada');
    z.innerHTML = (isVid(src) ? `<video src="${esc(src)}" autoplay loop muted playsinline></video>` : `<img src="${esc(src)}" alt="">`) + '<button class="gz-x" aria-label="Fechar">' + I('fechar', 22) + '</button>' + (d.gr ? `<h2 class="gz-t">${esc(d.nome || '')}</h2>${musculosDoVideo(d.gr.split('|'))}` : '') + '<p>Toque para fechar</p>';
    const fecha = () => { z.classList.add('out'); if (de && de.isConnected && !de.matches(CAMPO_TEXTO)) de.focus({ preventScroll: true }); setTimeout(() => z.remove(), 180); document.removeEventListener('keydown', esc_); }; const esc_ = e => { if (e.key === 'Escape') fecha(); };
    z.addEventListener('click', fecha); document.addEventListener('keydown', esc_); document.body.appendChild(z); z.tabIndex = -1; z.focus({ preventScroll: true }); const v = z.querySelector('video'); if (v) { const p = v.play(); if (p && p.catch) p.catch(() => { }); }
  },
  presIniciar: d => { if (S.active && ME.presencial) return; presIniciar(d.id); },
  presSair: () => {
    if (!ME.presencial) return; closeSheet();
    if (S.active) return sheet(`<h2>Treino em andamento</h2><p class="muted">${esc(S.active.name)} de ${esc(ME.aluno.nome)} ainda está aberto. Finalize para salvar no histórico, ou descarte.</p><div class="stack"><button class="btn pri" data-act="presVoltaTreino">Voltar ao treino</button><button class="btn danger" data-act="presDescarta">Descartar e encerrar</button></div>`);
    presFim();
  },
  presVoltaTreino: () => { closeSheet(); ui.view = 'workout'; render(); },
  presDescarta: () => { S.active = null; rest = null; dscCancela(); writeLocal(); closeSheet(); presFim(); },
  mxEditBase: d => { const m = METHODS.find(x => x[0] === d.id); if (!m) return; const r = mxBase(d.id); ui.mxAlvo = null; ui.mxEd = { base: d.id, id: r && r.id, row: r || null, nome: m[1], descricao: m[2] || '' }; mxSheet(); },
  mxRestaurar: async () => { const D = ui.mxEd; if (!D || !D.row) return; try { await ok(sb.from('metodos_lib').delete().eq('id', D.row.id)); MX = MX.filter(x => x.id !== D.row.id); aplicaMetodos(); ui.mxEd = null; closeSheet(); render(); toast('Método voltou ao original.'); } catch (e) { toast('Não consegui restaurar: ' + errMsg(e)); } },
  mxEdit: d => { const x = MX.find(m => m.id === d.id); if (!x) return; ui.mxAlvo = null; ui.mxEd = { id: x.id, nome: x.nome, descricao: x.descricao || '' }; mxSheet(); },
  mxSalvar: async () => {
    const D = ui.mxEd; if (!D || D.busy) return; const nome = ($('#mxNome').value || '').trim(), descricao = ($('#mxDesc').value || '').trim();
    if (!nome) { toast('Dê um nome ao método.'); $('#mxNome').focus(); return; }
    if (METHODS.some(m => norm(m[1]) === norm(nome) && m[0] !== (D.base || 'c_' + D.id))) { toast('Já existe um método com esse nome.'); return; }
    D.busy = true;
    try {
      const row = { nome, descricao: descricao || null, atualizado_em: new Date().toISOString() }; if (D.base) row.base = D.base;
      const r = D.id ? await ok(sb.from('metodos_lib').update(row).eq('id', D.id).select().single()) : await ok(sb.from('metodos_lib').insert(row).select().single());
      MX = MX.filter(x => x.id !== r.id).concat([r]); aplicaMetodos();
      const alvo = ui.mxAlvo; ui.mxAlvo = null; ui.mxEd = null; closeSheet();
      if (alvo) { const p = curPlan(), ex = p && p.ex[alvo.xi]; if (ex) { if (!Array.isArray(ex.sp) || !ex.sp.length) ex.sp = spOf(ex).map(x => ({ ...x })); const rw = ex.sp[alvo.si]; if (rw) { rw.m = 'c_' + r.id; syncSp(ex); savePlanos(); } } keepRender(); }
      else render();
      toast(D.id || D.base ? 'Método atualizado.' : `“${nome}” criado. Já aparece na escolha de método da ficha.`);
    } catch (e) { D.busy = false; toast('Não consegui salvar: ' + errMsg(e)); }
  },
  mxExcluir: () => { const D = ui.mxEd; if (!D) return; sheet(`<h2>Excluir método</h2><p class="muted">“${esc(D.nome)}” sai da lista. Os treinos já registrados continuam mostrando o nome dele; nas fichas que usam esse método, troque por outro.</p><div class="stack"><button class="btn danger" data-act="mxExcluirOk">Excluir</button><button class="btn ghost" data-act="close">Cancelar</button></div>`); },
  mxExcluirOk: async () => { const D = ui.mxEd; if (!D) return; try { await ok(sb.from('metodos_lib').delete().eq('id', D.id)); MX = MX.filter(x => x.id !== D.id); aplicaMetodos(); ui.mxEd = null; closeSheet(); render(); toast('Método excluído.'); } catch (e) { toast('Não consegui excluir: ' + errMsg(e)); } },
  libNovo: () => { ui.lb = { nome: ui.bq || '', grupo: ui.bg || 'Peito', grupo2: '', midia: '', apelidos: '', oculto: false }; libSheet(); },
  libEdit: d => { const x = libItens().find(i => i.key === d.k); if (!x) return; const r = x.row || {}; ui.lb = { id: r.id, base: x.base, nome: x.nome, grupo: x.grupo, grupo2: x.grupo2, midia: r.midia || '', apelidos: r.apelidos || '', oculto: x.oculto }; libSheet(); },
  libSalvar: () => libGravar(),
  libOcultar: () => libGravar({ oculto: !ui.lb.oculto }),
  libSemMidia: () => { ui.lb.midia = ''; libSheet(); },
  libRestaurar: async () => { try { await ok(sb.from('exercicios_lib').delete().eq('id', ui.lb.id)); LIBX = LIBX.filter(x => x.id !== ui.lb.id); ui.lb = null; closeSheet(); render(); toast('Exercício voltou ao original.'); } catch (e) { toast('Não consegui restaurar: ' + errMsg(e)); } },
  libExcluir: () => sheet(`<h2>Excluir exercício</h2><p class="muted">${esc(U(ui.lb.nome))} sai da biblioteca e da busca. Os treinos que já usam este exercício continuam com ele${ui.lb.base ? ', e você pode trazê-lo de volta em “Excluídos”, no fim da lista' : ''}.</p><div class="stack"><button class="btn pri" data-act="libExcluirOk">Excluir</button><button class="btn ghost" data-act="libVoltar">Cancelar</button></div>`),
  libVoltar: () => libSheet(),
  libExcluidos: () => { const L = libExcluidos(); if (!L.length) return closeSheet(); sheet(`<h2>Excluídos</h2><p class="muted sm">Exercícios da biblioteca padrão que você excluiu. Restaure para voltarem à lista e à busca.</p><div class="card mx-l">${L.map(x => `<div class="mx-i"><span class="mx-t"><b>${esc(U(x.nome))}</b></span><button class="btn ghost small" style="margin-left:auto" data-act="libVolta" data-id="${esc(x.id)}">Restaurar</button></div>`).join('')}</div><div class="stack"><button class="btn ghost" data-act="close">Fechar</button></div>`); },
  libVolta: async d => { try { const r = await ok(sb.from('exercicios_lib').update({ excluido: false, oculto: false, atualizado_em: new Date().toISOString() }).eq('id', d.id).select().single()); LIBX = LIBX.filter(x => x.id !== r.id).concat([r]); Object.keys(libCache).forEach(k => delete libCache[k]); render(); toast(`${U(r.nome || '')} voltou para a biblioteca.`); A.libExcluidos(); } catch (e) { toast('Não consegui restaurar: ' + errMsg(e)); } },
  libExcluirOk: async () => { if (ui.lb && ui.lb.base) { await libGravar({ excluido: true }); toast('Exercício excluído da biblioteca.'); return; } try { await ok(sb.from('exercicios_lib').delete().eq('id', ui.lb.id)); LIBX = LIBX.filter(x => x.id !== ui.lb.id); ui.lb = null; closeSheet(); render(); toast('Exercício excluído.'); } catch (e) { toast('Não consegui excluir: ' + errMsg(e)); } },
  verPlano: d => {
    const p = S.plans.find(x => x.id === d.id); if (!p) return; const BL = blocos(p.ex.map(e => ({ rest: e.rest, sets: spOf(e) }))), { olho, chips } = capaTexto(p), foto = capaFoto(p), ns = totalSets(p);
    const reps = e => { const r = spOf(e).map(x => String(x.reps || '').trim()).filter(Boolean); return !r.length ? '' : r.every(x => x === r[0]) ? r[0] : r.join(', '); };
    sheet(`<div class="capa">${foto ? `<img class="capa-f" src="${esc(foto)}" alt="">` : ''}<button class="capa-x" data-act="close" aria-label="Voltar">${I('voltar', 22)}</button>
      <div class="capa-t">${olho ? `<p class="capa-o">${esc(olho)}</p>` : ''}<h2 class="dsp">${esc(p.name)}</h2>${chips.length ? `<ul class="capa-c" aria-label="Músculos do treino">${chips.map(c => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}</div></div>
    <dl class="capa-n"><div><dt>${p.ex.length === 1 ? 'Exercício' : 'Exercícios'}</dt><dd>${p.ex.length}</dd></div><div><dt>${ns === 1 ? 'Série' : 'Séries'}</dt><dd>${ns}</dd></div><div><dt>Minutos</dt><dd>${durPlano(p)}</dd></div></dl>
    <ol class="capa-l">${p.ex.map((e, i) => { const src = gifSrc(e), r = reps(e); return `<li>${src ? (isVid(src) ? `<video src="${esc(src)}" muted playsinline preload="metadata"></video>` : `<img src="${esc(src)}" alt="" loading="lazy">`) : '<span class="ph"></span>'}<div><b>${esc(U(e.name))}</b><span><i>${spOf(e).length} ${spOf(e).length === 1 ? 'série' : 'séries'}</i>${r ? ` · ${esc(r)} reps` : ''}</span><small>${BL[i] && i !== BL[i].ult ? esc(textoBloco(BL[i], i, p.ex)) : `Descanso ${dscTexto(e, spOf(e))}${BL[i] ? ` no fim do ${BL[i].nome.toLowerCase()}` : ''}`}</small></div></li>`; }).join('')}</ol>
    <div class="capa-b"><button class="btn pri" data-act="start" data-id="${esc(p.id)}">Iniciar treino</button></div>`);
  },
  mailSenha: async () => {
    const a = ui.mailTo; if (!a) return;
    const viaApp = () => { location.href = 'mailto:' + encodeURIComponent(a.email) + '?subject=' + encodeURIComponent('Seu acesso ao app Mantovani Team') + '&body=' + encodeURIComponent(ui.lastMsg || ''); };
    const btn = $('#sheet button[data-act=mailSenha]'); if (btn) { btn.disabled = true; btn.textContent = 'Enviando…'; }
    try {
      if (!sb.functions) return viaApp();
      const { data, error } = await sb.functions.invoke('enviar-email', { body: { aluno_id: a.id, senha: ui.mailPass || '', novo: !!ui.mailNovo, link: APP_URL() } });
      if (!error && data && data.ok) { if (btn) btn.textContent = 'E-mail enviado'; toast('E-mail enviado para ' + a.email + '.'); return; }
      if (data && data.erro === 'nao_configurado') { if (btn) { btn.disabled = false; btn.textContent = 'Enviar por e-mail'; } return viaApp(); }
      throw new Error((data && (data.detalhe || data.erro)) || (error && error.message) || 'falha');
    } catch (e) { if (btn) { btn.disabled = false; btn.textContent = 'Enviar por e-mail'; } toast('Não consegui enviar pelo app (' + ((e && e.message) || e) + '). Abrindo seu e-mail.'); viaApp(); }
  },
  rmExAsk: d => { const e = curPlan().ex[+d.xi]; sheet(`<h2>Excluir exercício</h2><p class="muted">${esc(U(e.name || 'Exercício ' + (+d.xi + 1)))} sai deste treino, com séries e orientações.</p><div class="stack"><button class="btn pri" data-act="rmEx" data-xi="${d.xi}">Excluir</button><button class="btn ghost" data-act="close">Cancelar</button></div>`); },
  pickSug: d => { const ex = curPlan().ex[+d.xi]; ex.name = d.n; ex.g = ''; const le = libEntrada(d.n); ex.g2 = (le && le.grupo2) || ''; savePlanos(); keepRender(); },
  pkOpen: d => { ui.pk = { mode: d.mode, i: +d.i, q: '' }; pkSheet(); setTimeout(() => { const q = $('#pkQ'); if (q) q.focus(); }, 60); },
  pkPick: d => {
    const P = ui.pk; if (!P) return; const n = d.n;
    if (P.mode === 'plan') {
      const pl = curPlan(), ex = pl.ex[P.i], velho = ex.name, pos = ocorrencia(pl.ex, P.i); ex.name = n; ex.gif = ''; ex.g = ''; const le = libEntrada(n); ex.g2 = (le && le.grupo2) || ''; ui.pk = null; closeSheet();
      if (gk(velho) === gk(n)) { savePlanos(); keepRender(); return; }
      const c = T.cur; toast('Trocando o exercício na ficha e nos treinos já feitos…');
      trocaEmTudo(c.aluno.id, [{ velho, novo: n, ...pos }], c.dados, c.hist, { plano: pl.id, idx: P.i }, () => { savePlanos(); keepRender(); }).then(({ nf, ns }) => {
        keepRender(); agendaSinc();
        const partes = [nf ? `${nf + 1} ${nf + 1 === 1 ? 'treino' : 'treinos'} da ficha` : 'na ficha', ns ? `${ns} ${ns === 1 ? 'treino feito' : 'treinos feitos'}` : ''].filter(Boolean);
        toast(`${U(velho)} virou ${U(n)} ${partes.join(' e em ')}. Séries, cargas e descanso mantidos.`);
      });
    }
    else if (P.mode === 'presAdd') {
      if (!ME.presencial || !S.active) return; const pv = prevFor(n, S.history), le = libEntrada(n);
      const e = { name: n, g: grupoDe(n, ''), g2: (le && le.grupo2) || '', reps: '10-12', rest: 60, ori: '', gif: '', sets: [0, 1, 2].map(i => { const q = pv && (pv[i] || pv[pv.length - 1]); return { kg: String(q ? num(q.kg) : 0).replace('.', ','), reps: q ? String(num(q.reps)) : '0', meta: '10-12', done: false, m: 'normal', md: '' }; }) };
      S.active.ex.push(e); saveEstado(); ui.pk = null; closeSheet(); keepRender(); toast(`${U(n)} adicionado ao treino com 3 séries. Use Ajustar para mudar séries e descanso.`);
      setTimeout(() => { const c = document.querySelectorAll('.ex'); if (c.length) c[c.length - 1].scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 80);
    }
    else if (P.mode === 'pres') {
      if (!ME.presencial || !S.active) return; const e = S.active.ex[P.i], velho = e.name, pos = ocorrencia(S.active.ex, P.i); e.name = n; e.gif = ''; e.g = grupoDe(n, ''); const le = libEntrada(n); e.g2 = (le && le.grupo2) || ''; e.pulado = false; const pv = prevFor(n, S.history); e.sets.forEach((x, i) => { if (x.done) return; const q = pv && (pv[i] || pv[pv.length - 1]); x.kg = String(q ? num(q.kg) : 0).replace('.', ','); x.reps = q ? String(num(q.reps)) : '0'; });
      saveEstado(); ui.pk = null; closeSheet(); keepRender();
      if (!P.ficha) return toast('Exercício trocado neste treino.');
      (async () => { try {
        const r = await ok(sb.from('planos').select('dados').eq('aluno_id', ME.aluno.id).maybeSingle()); const dados = (r && r.dados) || {}; const pl = (dados.planos || []).find(x => x.id === S.active.planId);
        const fx = pl && (pl.ex || []).find(x => gk(x.name) === gk(velho)); if (!fx) return toast('Exercício trocado neste treino. Não achei o exercício na ficha para trocar.');
        const { ns } = await trocaEmTudo(ME.aluno.id, [{ velho, novo: n, ...pos }], dados, S.history);
        escritaLocal = Date.now(); await ok(sb.from('planos').update({ dados, atualizado_em: new Date().toISOString() }).eq('aluno_id', ME.aluno.id));
        S.plans = (dados.planos || []).slice().sort(byName); planoJson = planoChave(dados); toast(`Exercício trocado no treino, na ficha${ns ? ` e em ${ns} ${ns === 1 ? 'treino feito' : 'treinos feitos'}` : ''}.`);
      } catch (er) { toast('Exercício trocado neste treino. Não consegui salvar na ficha: ' + errMsg(er)); } })();
    }
    else if (P.mode === 'edhAdd') {
      /* exercício esquecido no treino registrado: parte das séries da última vez que foi feito */
      const H = (ME.role === 'aluno' ? S.history : T.cur.hist).filter(h => h.id !== ui.edH.id), pv = prevFor(n, H), le = libEntrada(n);
      const sets = pv ? pv.map(s => ({ kg: String(num(s.kg)).replace('.', ','), reps: String(num(s.reps)), ...(s.m && !AQUEC.includes(s.m) ? { m: s.m, ...(s.md ? { md: s.md } : {}), ...(s.mn ? { mn: s.mn } : {}) } : {}) })) : [{ kg: '', reps: '' }];
      ui.edH.ex.push({ name: n, g: grupoDe(n, ''), g2: (le && le.grupo2) || '', sets }); ui.pk = null; edHSheet();
      setTimeout(() => { const x = document.querySelectorAll('.panel .eh-x'), l = x[x.length - 1]; if (l) l.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 60);
      toast(pv ? 'Exercício adicionado com as séries da última vez. Ajuste se precisar.' : 'Exercício adicionado. Preencha carga e repetições.');
    }
    else { const e = ui.edH.ex[P.i]; if (!e.troca) e.troca = e.name; e.name = n; e.g = grupoDe(n, ''); const le = libEntrada(n); e.g2 = (le && le.grupo2) || ''; delete e.gEdit; ui.pk = null; edHSheet(); }
  },
  pkCancel: () => { const P = ui.pk; ui.pk = null; if (P && (P.mode === 'edh' || P.mode === 'edhAdd')) edHSheet(true); else closeSheet(); },
  edHMv: d => { const X = ui.edH.ex, i = +d.ei, j = i + +d.v; if (j < 0 || j >= X.length) return; [X[i], X[j]] = [X[j], X[i]]; edHSheet(true); setTimeout(() => { const el = document.querySelectorAll('.eh-x')[j]; if (el) el.scrollIntoView({ block: 'nearest' }); }, 30); },
  edHRmEx: d => { ui.edH.ex.splice(+d.ei, 1); edHSheet(true); },
  gifReset: d => { curPlan().ex[+d.xi].gif = ''; savePlanos(); keepRender(); },
  delPlan: () => sheet(`<h2>Excluir treino?</h2><p class="muted">O histórico do aluno continua salvo.</p><div class="stack"><button class="btn danger" data-act="delPlanOk">Excluir</button><button class="btn ghost" data-act="close">Cancelar</button></div>`),
  delPlanOk: () => { T.cur.dados.planos = T.cur.dados.planos.filter(p => p.id !== ui.pid); ui.pid = null; savePlanos(); closeSheet(); render(); },
  copyFrom: () => sheet(`<h2>Copiar treinos</h2><p class="muted">De qual aluno você quer copiar? Depois você escolhe quais treinos.</p><div class="stack">${T.alunos.filter(a => a.id !== T.cur.aluno.id).map(a => `<button class="btn ghost" data-act="copyFromOk" data-id="${esc(a.id)}">${esc(a.nome)}</button>`).join('')}<button class="btn ghost" data-act="close">Cancelar</button></div>`),
  copyFromOk: async d => {
    try {
      const src = await ok(sb.from('planos').select('dados').eq('aluno_id', d.id).maybeSingle()); const pl = ((src && src.dados && src.dados.planos) || []).filter(p => p && p.ex);
      const de = T.alunos.find(a => a.id === d.id); if (!pl.length) return toast(`${de ? de.nome : 'Esse aluno'} ainda não tem treinos.`);
      ui.cp = { de: de ? de.nome : '', planos: JSON.parse(JSON.stringify(pl)), sel: pl.map(() => false), modo: 'add', meta: (src.dados && src.dados.meta) || 4 }; cpSheet();
    } catch (e) { toast(errMsg(e)); }
  },
  cpTog: d => { ui.cp.sel[+d.i] = !ui.cp.sel[+d.i]; cpSheet(); },
  cpTodos: () => { const t = !ui.cp.sel.every(Boolean); ui.cp.sel = ui.cp.sel.map(() => t); cpSheet(); },
  cpModo: d => { ui.cp.modo = d.v; cpSheet(); },
  cpOk: () => {
    const C = ui.cp; if (!C) return; const esc2 = C.planos.filter((p, i) => C.sel[i]); if (!esc2.length) return toast('Escolha pelo menos um treino.');
    const novo = esc2.map(p => ({ ...JSON.parse(JSON.stringify(p)), id: rid(), ex: p.ex.map(e => ({ ...e, id: rid() })) }));
    const atuais = C.modo === 'add' ? (T.cur.dados.planos || []) : [];
    const usados = new Set(atuais.map(p => norm(p.name)));
    novo.forEach(p => { if (!usados.has(norm(p.name))) { usados.add(norm(p.name)); return; } const L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').find(l => !usados.has(norm('Treino ' + l))); p.name = L ? 'Treino ' + L : p.name + ' (cópia)'; usados.add(norm(p.name)); });
    T.cur.dados.planos = atuais.concat(novo); if (C.modo !== 'add') T.cur.dados.meta = C.meta;
    savePlanos(); ui.cp = null; closeSheet(); render(); toast(novo.length === 1 ? `${novo[0].name} copiado${C.modo === 'add' ? ' e adicionado aos treinos atuais' : ''}.` : `${novo.length} treinos copiados${C.modo === 'add' ? ' e adicionados aos atuais' : ''}.`);
  },
};

Object.assign(A, X.actions, CH.actions, CD.actions, M.actions, FC.actions);
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b) return; const f = A[b.dataset.act]; if (f) { e.preventDefault(); f(b.dataset, b); } });
document.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, btn = f.querySelector('button[type=submit]'); if (btn) btn.disabled = true;
  try {
    if (f.id === 'fLogin') { const { data, error } = await sb.auth.signInWithPassword({ email: $('#lEmail').value.trim(), password: $('#lPass').value }); if (error) throw error; ui.err = ''; await enter(data.user || data.session.user); FC.oferecer(); try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) { } }
    else if (f.id === 'fSetup') {
      const tem = await ok(sb.rpc('tem_treinador')); if (tem) { const r = await sb.auth.signInWithPassword({ email: $('#sEmail').value.trim(), password: $('#sPass').value }); if (r.error) throw new Error('Este app já tem um treinador. Use “Voltar” e entre com a sua conta.'); await enter(r.data.user); return; }
      const { data, error } = await sb.auth.signUp({ email: $('#sEmail').value.trim(), password: $('#sPass').value }); if (error) throw error;
      if (!data.session) throw new Error('Conta criada, mas o Supabase pediu confirmação de e-mail. Desative “Confirm email” (veja o guia) e tente entrar.');
      const r = await ok(sb.rpc('virar_treinador', { p_nome: $('#sNome').value.trim() })); if (!r) throw new Error('Já existe um treinador neste app.');
      await enter(data.user);
    }
    else if (f.id === 'fSenha') {
      const p1 = $('#nPass').value, p2 = $('#nPass2').value; if (p1.length < 6) throw new Error('A senha precisa ter pelo menos 6 caracteres.'); if (p1 !== p2) throw new Error('As senhas não são iguais.');
      const { error } = await sb.auth.updateUser({ password: p1 }); if (error && !/same|different from the old/i.test(error.message)) throw error;
      await ok(sb.rpc('senha_trocada')); ME.aluno.trocar_senha = false; toast('Senha salva.'); await loadAluno(); ui.view = 'home'; render(); FC.oferecer();
    }
    else if (f.id === 'fNovo') {
      const v = { nome: $('#naNome').value.trim(), email: $('#naEmail').value.trim().toLowerCase(), telefone: $('#naTel').value.trim(), objetivo: $('#naObj').value.trim(), sexo: $('#naSexo').value || null, modelo: $('#naMod').value };
      const r = await criarAluno(v); T.alunos.push(r.row); T.alunos.sort((a, b) => a.nome.localeCompare(b.nome)); render();
      conviteSheet(r.row, r.senha, true, r.semConfirmar ? '' : 'Atenção: o Supabase está pedindo confirmação de e-mail, então o aluno ainda não consegue entrar. Desative “Confirm email” (veja o guia).');
      return;
    }
  } catch (err) { const el = f.querySelector('.err'); if (el) el.textContent = errMsg(err); }
  if (btn) btn.disabled = false;
});
document.addEventListener('input', e => {
  const t = e.target, d = t.dataset;
  if (CH.onInput(t) || X.onInput(t) || CD.onInput(t) || M.onInput(t)) return;
  if (d.lb && ui.lb) { ui.lb[d.lb] = t.value; return; }
  if (t.id === 'bq') { ui.bq = t.value; const pos = t.selectionStart; render(); const n = $('#bq'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } return; }
  if (t.id === 'bg') { ui.bg = t.value; render(); return; }
  if (t.dataset && t.dataset.pkf && ui.pk) { ui.pk.ficha = t.checked; return; }
  if (t.id === 'pkQ' && ui.pk) { ui.pk.q = t.value; const L = $('#pkL'); if (L) L.innerHTML = pkList(); return; }
  if (d.ehn && ui.edH) { ui.edH.nome = t.value; return; }
  if (d.ehg && ui.edH) { const x = ui.edH.ex[+d.ei]; x[d.ehg] = t.value; x.gEdit = true; return; }
  if (d.fx && ui.fx) { const F = ui.fx; if (d.fx === 'foco') F.foco = t.value; else if (d.fx === 'alvo') { const P = fxPlanos(), p = P.find(x => x.id === t.value); F.alvo = t.value; if (p) F.foco = p.focus || ''; F.ex = fxMonta(F.h, F.alvo, P); fxSheet(true); } else F.ex[+d.ei].sets[+d.si][d.fx] = t.value; return; }
  if (d.aj && ui.aj) { if (d.aj === 'todas') { ui.aj.rest = t.value; ui.aj.sets.forEach(x => { x.rest = t.value; }); document.querySelectorAll('[data-aj=rest]').forEach(i => { i.value = t.value; }); }
    else { ui.aj.sets[+d.si][d.aj] = t.value; if (d.aj === 'rest') { const v = ui.aj.sets.map(x => x.rest), c = document.querySelector('[data-aj=todas]'); ui.aj.rest = v.every(x => x === v[0]) ? v[0] : ''; if (c) c.value = ui.aj.rest; } } return; }
  if (d.eh && ui.edH) { const st = ui.edH.ex[+d.ei].sets[+d.si]; st[d.eh] = t.value; if (d.eh === 'm') { if (String(t.value).startsWith('c_')) st.mn = mName(t.value); else delete st.mn; t.classList.toggle('on', t.value !== 'normal'); } return; }
  if (d.note != null && ME.role === 'aluno') { const k = gk(d.note); const n = S.notes[k] = S.notes[k] || {}; n[d.nf] = t.value; if (!Object.values(n).some(v => v && v.trim())) delete S.notes[k]; notasPend[k] = S.notes[k] ? { ...S.notes[k] } : null; saveEstado(); }
  else if (d.f && S.active) { const e = S.active.ex[d.ei]; e.sets[d.si][d.f] = t.value; if (d.f === 'rest' && ME.presencial) e.sets[d.si].re = 1; if (!e.sets[d.si].done) usaEx(e); saveEstado(); }
  else if (d.pp) { const p = curPlan(); if (p) { p[d.pp] = t.value; savePlanos(); } }
  else if (d.ps) { const p = curPlan(); if (p) { const ex = p.ex[+d.xi]; if (!Array.isArray(ex.sp) || !ex.sp.length) ex.sp = spOf(ex).map(x => ({ ...x })); const row = ex.sp[+d.si]; if (d.ps === 'm' && t.value === '__novo') { t.value = row.m || 'normal'; ui.mxAlvo = { xi: +d.xi, si: +d.si }; ui.mxEd = { nome: '', descricao: '' }; return mxSheet(); } row[d.ps] = t.value; if (d.ps === 'm' && t.value === 'normal') row.md = ''; syncSp(ex); savePlanos(); if (d.ps === 'm') keepRender(); } }
  else if (d.pe) { const p = curPlan(); if (p) { const k = d.pe, ex = p.ex[+d.xi]; if (k === 'name') { const sg = $('#sug' + d.xi); if (sg) { const h = sugHTML(d.xi, t.value); sg.innerHTML = h; sg.hidden = !h || !t.value.trim(); if (!sg.hidden) sugCabe(t); } } ex[k] = k === 'sets' || k === 'rest' ? num(t.value) : k === 'mAll' ? t.value === '1' : t.value; if (k === 'rest' && Array.isArray(ex.sp)) { ex.sp.forEach(x => delete x.rest); const nt = document.querySelector(`[data-dsp="${d.xi}"]`); if (nt) nt.remove(); } savePlanos(); if (k === 'name') { const img = t.closest('.exe').querySelector('.mini-gif'); if (img && !okUrl(ex.gif)) { const src = gifSrc(ex); img.firstElementChild.outerHTML = src ? `<img src="${esc(src)}" alt="">` : '<div class="ph">sem GIF</div>'; } } } }
  else if (t.id === 'qAl') { ui.q = t.value; const pos = t.selectionStart; render(); const n = $('#qAl'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } }
});
document.addEventListener('change', async e => {
  const t = e.target;
  if (CH.onChange(t) || X.onChange(t) || M.onChange(t)) return;
  if (t.dataset && t.dataset.f === 'rest') return salvaTempos();
  if (t.dataset && t.dataset.pref && ME.aluno) { S.prefs = { ...(S.prefs || {}), [t.dataset.pref]: t.checked }; try { await ok(sb.from('aluno_estado').upsert({ aluno_id: ME.aluno.id, prefs: S.prefs })); toast(t.checked ? 'Aviso ligado.' : 'Aviso desligado.'); } catch (err) { t.checked = !t.checked; S.prefs[t.dataset.pref] = t.checked; toast('Não foi possível salvar: ' + errMsg(err)); } return; }
  if (t.dataset && t.dataset.pe === 'name') agendaSinc(900);
  /* grupos trocados na ficha: viram o cadastro do exercício na biblioteca, que vale para o volume semanal de todos os alunos */
  if (t.dataset && (t.dataset.pe === 'g' || t.dataset.pe === 'g2') && ME.role === 'treinador') { const p = curPlan(), ex = p && p.ex[+t.dataset.xi]; if (ex && ex.name && ex.name.trim()) { const L = gruposLib(ex.name), g1 = ex.g || (L && L[0]) || grupoDe(ex.name, ''), g2 = t.dataset.pe === 'g2' ? ex.g2 : (ex.g2 != null ? ex.g2 : (L && L[1]) || ''); ex.g = g1; ex.g2 = g2 && g2 !== g1 ? g2 : ''; savePlanos(); await libGrupos(ex.name, g1, ex.g2); propagaGrupos(ex.name, g1, ex.g2); toast('Grupos atualizados. O volume semanal já conta pela nova seleção.'); keepRender(); } }
  if (t.dataset && t.dataset.libup && t.files && t.files[0] && ui.lb) {
    const f = t.files[0]; if (f.size > 25 * 1024 * 1024) return toast('Arquivo muito grande (máx. 25 MB).');
    const ext = (f.name.split('.').pop() || 'gif').toLowerCase().replace(/[^a-z0-9]/g, '') || 'gif', path = 'biblioteca/' + Date.now() + '-' + rid() + '.' + ext;
    const st = $('#lbUpSt'); if (st) st.textContent = 'Enviando…';
    try { await ok(sb.storage.from('midia').upload(path, f, { contentType: f.type || 'image/gif', upsert: false })); const { data } = sb.storage.from('midia').getPublicUrl(path); ui.lb.midia = data.publicUrl; libSheet(); toast('Arquivo enviado. Toque em Salvar para gravar.'); }
    catch (err) { if (st) st.textContent = ''; toast('Falha no envio: ' + errMsg(err)); }
    return;
  }
  if (t.id === 'trSel') { ui.trSel = t.value; ui.exSel = null; render(); return; }
  if (t.id === 'exSel') { const names = nomesUnicos(ME.role === 'aluno' ? S.history : T.cur.hist); ui.exSel = names.find(n => U(n) === t.value) || t.value; render(); }
  else if (t.dataset && t.dataset.up != null && t.files && t.files[0]) {
    const f = t.files[0], xi = +t.dataset.up, p = curPlan(); if (!p) return;
    if (f.size > 25 * 1024 * 1024) return toast('Arquivo muito grande (máx. 25 MB). Corte o vídeo para poucos segundos.');
    const ext = (f.name.split('.').pop() || 'gif').toLowerCase().replace(/[^a-z0-9]/g, '');
    const path = T.cur.aluno.id + '/' + Date.now() + '-' + rid() + '.' + ext;
    const vid = /^video\//.test(f.type) || /^(mp4|mov|m4v|webm)$/.test(ext); toast(vid ? 'Enviando vídeo…' : 'Enviando GIF…');
    try { await ok(sb.storage.from('midia').upload(path, f, { contentType: f.type || 'image/gif', upsert: false })); const { data } = sb.storage.from('midia').getPublicUrl(path); p.ex[xi].gif = data.publicUrl; savePlanos(); keepRender(); toast(vid ? 'Vídeo enviado. Ele passa a valer em todas as fichas com este exercício.' : 'GIF enviado. Ele passa a valer em todas as fichas com este exercício.'); agendaSinc(); setTimeout(() => libMidiaDe(p.ex[xi].name, data.publicUrl), 1500); }
    catch (err) { toast('Falha no envio: ' + errMsg(err)); }
  }
});
document.addEventListener('toggle', e => { const t = e.target; if (t.matches && t.matches('details.notes')) ui.open[t.dataset.nk] = t.open; }, true);
document.addEventListener('keydown', e => { if (CH.onKey(e)) return; if (e.key === 'Escape' && !$('#sheet').hidden) closeSheet(); });
/* teclado do celular: com ele aberto, a folha ocupa exatamente a área visível informada pelo aparelho (topo e altura de visualViewport).
   Não calcular "altura da janela menos teclado": no iPhone instalado innerHeight muda junto e a folha subia duas vezes, saindo por cima da tela. */
let vvCheia = 0, vvLarg = 0;
function vvAjusta() {
  const v = window.visualViewport; if (!v || v.scale > 1.01) return; const raiz = document.documentElement, r = raiz.style, a = document.activeElement;
  const campo = !!(a && a.matches && a.matches(CAMPO_TEXTO) && a.tagName !== 'SELECT');
  if (vvLarg !== Math.round(v.width)) { vvLarg = Math.round(v.width); vvCheia = 0; } /* girou o aparelho */
  vvCheia = Math.max(vvCheia, v.height); const tec = campo && vvCheia - v.height > 100;
  raiz.classList.toggle('tec', tec); r.setProperty('--kb', (tec ? Math.round(vvCheia - v.height) : 0) + 'px'); r.setProperty('--vvh', Math.round(v.height) + 'px'); r.setProperty('--vvt', Math.max(0, Math.round(v.offsetTop)) + 'px');
  if (a && a.matches && a.matches('.ex-name')) sugCabe(a);
}
vvAjusta(); document.addEventListener('focusin', () => setTimeout(vvAjusta, 0)); document.addEventListener('focusout', () => [0, 300].forEach(ms => setTimeout(vvAjusta, ms)));
if (window.visualViewport) { visualViewport.addEventListener('resize', vvAjusta); visualViewport.addEventListener('scroll', vvAjusta); }
/* a lista de sugestões usa só o espaço entre o campo e o teclado */
function sugCabe(inp) {
  const sg = $('#sug' + inp.dataset.xi); if (!sg) return; const v = window.visualViewport, alt = v ? v.height + v.offsetTop : innerHeight;
  const b = inp.getBoundingClientRect().bottom; sg.style.setProperty('--sugh', Math.max(140, Math.min(360, alt - b - 16)) + 'px');
}
document.addEventListener('focusin', e => {
  if (!(e.target.matches && e.target.matches('.ex-name'))) return; const inp = e.target;
  /* sobe o campo para perto do topo, deixando a lista de sugestões à vista acima do teclado */
  setTimeout(() => { const r = inp.getBoundingClientRect(), v = window.visualViewport, top = v ? v.offsetTop : 0; if (r.top - top > 120) scrollBy({ top: r.top - top - 96, behavior: calmo.matches ? 'auto' : 'smooth' }); setTimeout(() => sugCabe(inp), 260); }, 280);
});
document.addEventListener('focusout', e => { if (e.target.matches && e.target.matches('.ex-name')) { const sg = $('#sug' + e.target.dataset.xi); if (sg) setTimeout(() => { sg.hidden = true; }, 220); } });
document.addEventListener('focusin', e => { if (e.target.matches && e.target.matches('.ex-name') && !e.target.value.trim()) { const sg = $('#sug' + e.target.dataset.xi); if (sg) { sg.innerHTML = sugHTML(e.target.dataset.xi, ''); sg.hidden = false; } } });
document.addEventListener('focusin', e => { if (e.target.matches('.sr input')) setTimeout(() => { if (document.activeElement !== e.target) return; /* select() devolve o foco e reabriria o teclado */ try { e.target.select(); } catch (x) { } }, 30); });
/* ---------- campos de carga e repetições com o teclado aberto ----------
   Regra: na página, quem posiciona o campo é só o celular. O iPhone já rola sozinho ao focar; qualquer rolagem do app aqui
   briga com a dele (a tela sobe e desce a cada toque). Não usar scrollBy/scrollIntoView na página para estes campos. */
const CAMPO_SERIE = '.sr input, .eh-r input, .sp-r input';
/* dentro de uma folha (Editar treino) a folha encolhe quando o teclado abre: ali o app garante o campo à vista, medindo só a própria folha */
function serieNaFolha() {
  const t = document.activeElement, folha = t && t.matches && t.matches(CAMPO_TEXTO) && t.closest('#sheet .panel'); if (!folha) return;
  const r = (t.closest('.sr, .eh-r, .sp-r') || t).getBoundingClientRect(), f = folha.getBoundingClientRect();
  const d = r.bottom > f.bottom - 24 ? r.bottom - f.bottom + 24 : r.top < f.top + 8 ? r.top - f.top - 8 : 0;
  if (Math.abs(d) > 1) folha.scrollTop += d;
}
let serieT = 0;
const serieDepois = ms => { clearTimeout(serieT); serieT = setTimeout(serieNaFolha, ms); };
if (window.visualViewport) visualViewport.addEventListener('resize', () => serieDepois(80));
/* tocar num campo que já está à vista: foca sem rolar. Vale com o teclado aberto (o dedo acabou de tocar nele, então está visível)
   e na primeira vez, se o campo está na metade de cima da tela, onde o teclado não chega */
let tq = null;
document.addEventListener('touchstart', e => { const t = e.target, p = e.touches[0]; tq = e.touches.length === 1 && t.matches && t.matches(CAMPO_SERIE) ? { t, x: p.clientX, y: p.clientY, em: Date.now() } : null; }, { passive: true });
document.addEventListener('touchmove', e => { const p = e.touches[0]; if (tq && (Math.abs(p.clientX - tq.x) > 8 || Math.abs(p.clientY - tq.y) > 8)) tq = null; }, { passive: true });
document.addEventListener('touchcancel', () => { tq = null; }, { passive: true });
document.addEventListener('touchend', e => {
  const q = tq; tq = null; if (!q || e.target !== q.t || Date.now() - q.em > 500 || document.activeElement === q.t || q.t.disabled || !e.cancelable) return;
  const a = document.activeElement, aberto = !!(a && a.matches && a.matches('input:not([type=checkbox]):not([type=radio]):not([type=range]), textarea'));
  if (!aberto && q.t.getBoundingClientRect().bottom > innerHeight * .5) return;
  e.preventDefault(); q.t.focus({ preventScroll: true });
}, { passive: false });
const toque = matchMedia('(pointer: coarse)').matches;
let kbT = 0;
document.addEventListener('focusin', e => {
  const t = e.target; if (!toque || !t.matches || !t.matches('input:not([type=checkbox]):not([type=file]):not([type=radio]):not([type=range]), textarea')) return;
  clearTimeout(kbT); document.body.classList.add('kb');
  serieDepois(350);
});
document.addEventListener('focusout', () => { clearTimeout(kbT); kbT = setTimeout(() => { const a = document.activeElement; if (!a || !a.matches || !a.matches('input, textarea')) document.body.classList.remove('kb'); }, 120); });
/* o teclado do iPhone empurra a janela inteira; ao fechar, ela volta para o lugar (quem rola é #tela, então isto não mexe no conteúdo) */
if (rolaTela) {
  const assenta = () => { const a = document.activeElement; if (document.body.classList.contains('kb') || (a && a.matches && a.matches('input:not([type=checkbox]):not([type=radio]):not([type=range]), textarea, select'))) return; if (document.documentElement.scrollTop || document.body.scrollTop || (window.visualViewport && visualViewport.offsetTop > 0)) rolaTela.janela(0, 0); };
  document.addEventListener('focusout', () => [150, 400, 900].forEach(ms => setTimeout(assenta, ms)));
  if (window.visualViewport) { visualViewport.addEventListener('resize', () => setTimeout(assenta, 60)); visualViewport.addEventListener('scroll', () => setTimeout(assenta, 60)); }
}
if (sb) sb.auth.onAuthStateChange((ev, ses) => {
  if (ev === 'SIGNED_OUT') paraSync();
  if (ev === 'SIGNED_OUT' && ui.view !== 'login') { ui.view = 'login'; render(); return; }
  /* outra aba deste navegador entrou com outra conta: a sessão é compartilhada, então esta aba recarrega na conta certa */
  if (ses && ses.user) contaTrocada(ses.user.id);
});
let trocouConta = false;
function contaTrocada(uid) { if (trocouConta || !ME.user || !uid || uid === ME.user.id) return; trocouConta = true; toast('Outra conta entrou neste navegador. Recarregando…'); setTimeout(() => location.reload(), 900); }
window.addEventListener('storage', e => { if (!e.key || !/^sb-.*-auth-token$/.test(e.key)) return; if (!e.newValue) return location.reload(); try { const j = JSON.parse(e.newValue); contaTrocada(j && j.user && j.user.id); } catch (er) { } });
document.addEventListener('visibilitychange', async () => { if (document.visibilityState !== 'visible' || !sb || !ME.user) return; try { const { data } = await sb.auth.getSession(); contaTrocada(data && data.session && data.session.user && data.session.user.id); } catch (e) { } });

boot();

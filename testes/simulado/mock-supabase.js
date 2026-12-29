// Supabase falso, só para gravar o tutorial: o app real roda com uma aluna fictícia,
// sem rede e sem nenhum dado de aluno de verdade. Carregado via window.SUPA_LIB.
const DAY = 864e5, now = Date.now();
const iso = t => new Date(t).toISOString();
const at = (daysAgo, h, m = 0) => { const d = new Date(now - daysAgo * DAY); d.setHours(h, m, 0, 0); return d.getTime(); };
const uid = () => 'id-' + Math.random().toString(36).slice(2, 10);

const USER = { id: 'demo-user', email: 'ana.demo@exemplo.com' };
const ALUNO = { id: 'demo-aluno', user_id: USER.id, nome: 'Ana Demo', email: USER.email, ativo: true, trocar_senha: !window.__MOCK_LOGADO, objetivo: 'Hipertrofia e condicionamento', criado_em: iso(now - 60 * DAY) };

const sp = (n, reps, kg, extra = {}) => Array.from({ length: n }, (_, i) => ({ reps: String(reps), kg: String(kg), m: 'normal', md: '', ...(typeof extra === 'function' ? extra(i) : {}) }));
const ex = (name, g, n, reps, kg, rest, ori, extra) => ({ id: uid(), name, g, g2: /^(Agach|Leg)/.test(name) ? 'Glúteos' : '', sets: n, reps: String(reps), kg: String(kg), rest, ori, m: 'normal', md: '', mAll: false, sp: sp(n, reps, kg, extra), gif: '' });

const PLANOS = [
  { id: 'pA', name: 'Treino A', ex: [
    ex('Agachamento livre', 'Quadríceps', 4, 10, 40, 90, 'Desça até a coxa ficar paralela ao chão, coluna neutra.', i => i === 0 ? { m: 'aquec', kg: '20', reps: '15' } : {}),
    ex('Leg press 45°', 'Quadríceps', 3, 12, 120, 90, 'Pés na largura do quadril. Não trave os joelhos no alto.'),
    ex('Cadeira extensora', 'Quadríceps', 3, 12, 35, 60, '', i => i === 2 ? { m: 'drop', md: 'Reduza 30% da carga e siga até a falha' } : {}),
    ex('Mesa flexora', 'Posteriores', 3, 12, 30, 60, ''),
    ex('Elevação pélvica', 'Glúteos', 4, 10, 60, 90, 'Segure 1 segundo no alto contraindo o glúteo.'),
    ex('Panturrilha em pé', 'Panturrilhas', 4, 15, 40, 45, ''),
  ] },
  { id: 'pB', name: 'Treino B', ex: [
    ex('Supino reto com halteres', 'Peito', 3, 10, 12, 90, ''),
    ex('Puxada frontal', 'Costas', 3, 12, 35, 75, 'Puxe a barra até a parte alta do peito.'),
    ex('Remada baixa', 'Costas', 3, 12, 30, 75, ''),
    ex('Desenvolvimento com halteres', 'Ombros', 3, 10, 8, 75, ''),
    ex('Elevação lateral', 'Ombros', 3, 15, 4, 45, ''),
    ex('Rosca direta', 'Bíceps', 3, 12, 10, 45, ''),
    ex('Tríceps na polia', 'Tríceps', 3, 12, 20, 45, ''),
  ] },
];
const CARDIO = { modelo: 'queima', passos: 0, obs: '', sessoes: [
  { id: 'c1', nome: 'Caminhada inclinada', mod: 'Esteira', min: 30, zona: 'Z2', vezes: 2, desc: 'Inclinação de 8 a 12% e velocidade de 5 a 6 km/h. Não apoie as mãos nas barras.', obs: '' },
  { id: 'c2', nome: 'Bike moderada', mod: 'Bike', min: 25, zona: 'Z2–Z3', vezes: 1, desc: 'Cadência constante, esforço moderado.', obs: '' },
] };

// histórico: 6 semanas alternando A e B, com cargas subindo devagar
const sessoes = [];
const doneSets = (n, reps, kg) => Array.from({ length: n }, () => ({ kg, reps }));
for (let w = 6; w >= 0; w--) {
  const prog = 6 - w; // 0..6
  const days = w === 0 ? [3, 1] : [w * 7 + 4, w * 7 + 2];
  days.forEach((d, k) => {
    const A = k === 0, s = at(d, 18, 10), dur = (52 + ((d * 7) % 13)) * 60e3;
    const exs = A ? [
      { name: 'Agachamento livre', g: 'Quadríceps', sets: doneSets(3, 10, 30 + prog * 2.5) },
      { name: 'Leg press 45°', g: 'Quadríceps', sets: doneSets(3, 12, 100 + prog * 5) },
      { name: 'Cadeira extensora', g: 'Quadríceps', sets: doneSets(3, 12, 30 + prog) },
      { name: 'Mesa flexora', g: 'Posteriores', sets: doneSets(3, 12, 25 + prog) },
      { name: 'Elevação pélvica', g: 'Glúteos', sets: doneSets(4, 10, 40 + prog * 5) },
    ] : [
      { name: 'Supino reto com halteres', g: 'Peito', sets: doneSets(3, 10, 10 + Math.floor(prog / 2)) },
      { name: 'Puxada frontal', g: 'Costas', sets: doneSets(3, 12, 30 + prog) },
      { name: 'Remada baixa', g: 'Costas', sets: doneSets(3, 12, 25 + prog) },
      { name: 'Desenvolvimento com halteres', g: 'Ombros', sets: doneSets(3, 10, 6 + Math.floor(prog / 3)) },
      { name: 'Rosca direta', g: 'Bíceps', sets: doneSets(3, 12, 8 + Math.floor(prog / 3)) },
    ];
    const vol = exs.reduce((a, e) => a + e.sets.reduce((b, x) => b + x.kg * x.reps, 0), 0);
    sessoes.push({ id: uid(), aluno_id: ALUNO.id, plano_id: A ? 'pA' : 'pB', nome: A ? PLANOS[0].name : PLANOS[1].name, inicio: iso(s), fim: iso(s + dur), exercicios: exs, volume: Math.round(vol), recordes: 0 });
  });
}

const DB = {
  treinadores: [],
  alunos: [ALUNO],
  planos: [{ aluno_id: ALUNO.id, dados: { meta: 4, planos: PLANOS, cardio: CARDIO } }],
  aluno_estado: [],
  sessoes,
  exercicios_lib: [], metodos_lib: [],
  cardio_logs: [
    { id: uid(), aluno_id: ALUNO.id, sessao_id: 'c1', nome: 'Caminhada inclinada', modalidade: 'Esteira', feito_em: iso(at(2, 7, 30)), minutos: 30, distancia_km: 2.6, fc_media: 128, rpe: 5, nota: '' },
  ],
  mensagens: [
    { id: uid(), aluno_id: ALUNO.id, autor: 'treinador', texto: 'Bem-vinda ao time, Ana! Qualquer dúvida sobre os exercícios, é só mandar por aqui.', criado_em: iso(at(20, 10, 4)), lida_aluno: true, lida_treinador: true },
    { id: uid(), aluno_id: ALUNO.id, autor: 'aluno', texto: 'Obrigada! No agachamento posso usar o banco como referência de profundidade?', criado_em: iso(at(5, 19, 12)), lida_aluno: true, lida_treinador: true },
    { id: uid(), aluno_id: ALUNO.id, autor: 'treinador', texto: 'Pode sim. Encoste de leve e suba, sem sentar.', criado_em: iso(at(5, 20, 1)), lida_aluno: true, lida_treinador: true },
  ],
  anamneses: [{ id: uid(), aluno_id: ALUNO.id, criado_em: iso(at(40, 9)), dados: { objetivo: 'Hipertrofia', sexo: 'Feminino' } }],
  avaliacoes_fotos: [], avaliacoes_medidas: [],
};
if (window.__MOCK_MUITOS) { /* vários alunos com os quatro alertas */
  ['Alan Demo', 'Aline Demo', 'Angela Demo', 'Bruno Demo', 'Carol Demo', 'Fabrício Demo', 'Maria Eduarda Albuquerque Demo'].forEach((nome, i) => DB.alunos.push({ ...ALUNO, id: 'demo-' + i, user_id: 'u' + i, nome }));
  window.__RESUMO = DB.alunos.map((a, i) => ({ aluno_id: a.id, meta: 4, treinos_7d: i % 3, treinos_7d_ant: 4, ultimo_treino: i % 4 ? iso(at(i + 1, 9)) : null, recordes_hoje: i === 1 ? 2 : 0, anamnese: i % 2 === 0, ficha_em: window.__MOCK_MUITOS > 3 ? iso(at(60, 9)) : iso(at(5, 9)) }));
}
/* fichas com bi-set e tri-set: __MOCK_BLOCOS = { indice: método } aplicado ao Treino A; 'outro' aparece como Tri-set, como na conta real */
if (window.__MOCK_BLOCOS) { DB.metodos_lib.push({ id: 'mx1', base: 'outro', nome: 'Tri-set', descricao: 'Emende com os 2 próximos exercícios sem descanso.' }); Object.entries(window.__MOCK_BLOCOS).forEach(([i, x]) => { const e = PLANOS[0].ex[i], n = Math.max(1, +e.sets || 3); e.sp = Array.from({ length: n }, () => ({ reps: '10', kg: '', m: x.m, md: x.md || '' })); if (x.rest) e.rest = x.rest; }); }
if (window.__MOCK_TREINADOR) { DB.treinadores.push({ user_id: USER.id, nome: 'Bruno Mantovani' }); DB.cardio_logs.push({ id: uid(), aluno_id: ALUNO.id, sessao_id: 'c2', nome: 'Bike moderada', modalidade: 'Bike', feito_em: iso(at(9, 7, 10)), minutos: 25, distancia_km: 9.4, fc_media: 135, rpe: 6, nota: '' }); }
window.__DB = DB;

class Q {
  constructor(t) { this.t = t; this.f = []; this.op = 'select'; this.one = 0; this.ord = []; this.lim = 0; this.val = null; }
  select() { return this; }
  eq(k, v) { this.f.push(r => r[k] === v); return this; }
  neq(k, v) { this.f.push(r => r[k] !== v); return this; }
  in(k, v) { this.f.push(r => v.includes(r[k])); return this; }
  gte(k, v) { this.f.push(r => r[k] >= v); return this; }
  lte(k, v) { this.f.push(r => r[k] <= v); return this; }
  lt(k, v) { this.f.push(r => r[k] < v); return this; }
  gt(k, v) { this.f.push(r => r[k] > v); return this; }
  is(k, v) { this.f.push(r => (r[k] ?? null) === v); return this; }
  match(o) { Object.entries(o).forEach(([k, v]) => this.eq(k, v)); return this; }
  contains() { return this; } filter() { return this; } or() { return this; } not() { return this; } ilike() { return this; }
  order(k, o) { this.ord.push([k, !o || o.ascending !== false]); return this; }
  limit(n) { this.lim = n; return this; } range() { return this; }
  maybeSingle() { this.one = 1; return this; } single() { this.one = 2; return this; }
  insert(v) { this.op = 'insert'; this.val = v; return this; }
  upsert(v) { this.op = 'upsert'; this.val = v; return this; }
  update(v) { this.op = 'update'; this.val = v; return this; }
  delete() { this.op = 'delete'; return this; }
  run() {
    const T = DB[this.t] || (DB[this.t] = []), m = r => this.f.every(f => f(r));
    if (this.op === 'insert' || this.op === 'upsert') { [].concat(this.val).forEach(v => { const i = v.id ? T.findIndex(r => r.id === v.id) : (v.aluno_id && this.t !== 'sessoes' && this.t !== 'cardio_logs' && this.t !== 'mensagens' ? T.findIndex(r => r.aluno_id === v.aluno_id) : -1); if (i >= 0) T[i] = { ...T[i], ...v }; else T.push({ ...v }); }); return { data: [].concat(this.val), error: null }; }
    if (this.op === 'update') { T.filter(m).forEach(r => Object.assign(r, this.val)); return { data: null, error: null }; }
    if (this.op === 'delete') { DB[this.t] = T.filter(r => !m(r)); return { data: null, error: null }; }
    let rows = T.filter(m).map(r => JSON.parse(JSON.stringify(r)));
    this.ord.slice().reverse().forEach(([k, asc]) => rows.sort((a, b) => (a[k] > b[k] ? 1 : a[k] < b[k] ? -1 : 0) * (asc ? 1 : -1)));
    if (this.lim) rows = rows.slice(0, this.lim);
    if (this.one) return { data: rows[0] || null, error: null };
    return { data: rows, error: null };
  }
  then(res, rej) { return Promise.resolve(this.run()).then(res, rej); }
}
const chan = () => { const c = { on: () => c, subscribe: () => c, unsubscribe: () => { } }; return c; };
let session = window.__MOCK_LOGADO ? { user: USER } : null;
export function createClient() {
  return {
    from: t => new Q(t),
    rpc: async (n) => ({ data: n === 'tem_treinador' ? true : n === 'resumo_alunos' ? (window.__RESUMO || []) : null, error: null }),
    channel: chan, removeChannel: () => { },
    functions: { invoke: async () => ({ data: null, error: null }) },
    storage: { from: () => ({ upload: async () => ({ data: {}, error: null }), getPublicUrl: () => ({ data: { publicUrl: '' } }), createSignedUrls: async () => ({ data: [], error: null }), remove: async () => ({ data: null, error: null }) }) },
    auth: {
      getSession: async () => ({ data: { session } }),
      signInWithPassword: async () => { session = { user: USER }; return { data: { session, user: USER }, error: null }; },
      signOut: async () => { session = null; return { error: null }; },
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() { } } } }),
      updateUser: async () => ({ data: {}, error: null }), signUp: async () => ({ data: {}, error: null }),
    },
  };
}

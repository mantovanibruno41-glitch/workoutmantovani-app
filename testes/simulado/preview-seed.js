// Prévia: dados de exemplo em memória (não usa o Supabase real)
(function () {
  const ls = (() => { try { const t = '__t'; localStorage.setItem(t, '1'); localStorage.removeItem(t); return localStorage; } catch (e) { const m = {}; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; } }; } })();
  window.__ls = ls;
  const VER = 'demo-v4';
  const T_ID = '11111111-0000-4000-8000-000000000001', A_UID = '22222222-0000-4000-8000-000000000002', A_ID = '33333333-0000-4000-8000-000000000003';

  function photo(pose, phase) {
    const c = document.createElement('canvas'); c.width = 360; c.height = 480; const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 0, 480); bg.addColorStop(0, '#3a3a3e'); bg.addColorStop(1, '#1d1d20'); g.fillStyle = bg; g.fillRect(0, 0, 360, 480);
    g.fillStyle = phase ? '#c9a68c' : '#c29c84'; const w = phase ? 1.0 : 1.12, side = pose === 'esquerda' || pose === 'direita';
    g.beginPath(); g.arc(180, 90, 34, 0, 7); g.fill();
    g.beginPath(); g.ellipse(180, 230, (side ? 42 : 72) * w, 110, 0, 0, 7); g.fill();
    g.fillRect(side ? 160 : 130 * 1, 320, side ? 40 : 40, 140); if (!side) g.fillRect(190, 320, 40, 140);
    if (!side) { g.fillRect(180 - 110 * w, 150, 26, 150); g.fillRect(180 + 84 * w, 150, 26, 150); }
    g.fillStyle = 'rgba(255,255,255,.7)'; g.font = '600 16px sans-serif'; g.fillText('foto de exemplo', 14, 470);
    return c.toDataURL('image/jpeg', .8);
  }

  function seed() {
    const now = Date.now(), day = 864e5;
    const mk = (name, sets, reps, rest, extra = {}) => ({ id: Math.random().toString(36).slice(2, 10), name, rest, ori: '', g: '', gif: '', sets, reps, kg: '', m: 'normal', md: '', mAll: false, sp: reps.map((r, i) => ({ reps: String(r), kg: '', m: (extra.m && extra.m[i]) || 'normal', md: (extra.md && extra.md[i]) || '' })), ...(extra.ori ? { ori: extra.ori } : {}) });
    const planos = [
      { id: 'a', name: 'Treino A', focus: 'Peito, ombro e tríceps', ex: [mk('Supino reto com barra', 4, [12, 10, 8, 8], 90, { m: ['aquec', 'normal', 'normal', 'drop'], md: ['', '', '', '2 drops de 20%'], ori: 'Escápulas encaixadas, descer em 3s.' }), mk('Supino inclinado com halteres', 3, [10, 10, 10], 90), mk('Crucifixo na máquina', 3, [15, 12, 12], 60), mk('Elevação lateral', 4, [15, 15, 12, 12], 60, { m: ['normal', 'normal', 'normal', 'rest'], md: ['', '', '', '3 pausas de 15s'] }), mk('Tríceps na polia', 3, [12, 12, 10], 60)] },
      { id: 'b', name: 'Treino B', focus: 'Costas e bíceps', ex: [mk('Puxada frontal', 4, [12, 10, 10, 8], 90), mk('Remada curvada', 4, [10, 10, 8, 8], 90), mk('Remada baixa', 3, [12, 12, 10], 75), mk('Rosca direta', 3, [12, 10, 10], 60), mk('Rosca martelo', 3, [12, 12, 12], 60)] },
      { id: 'c', name: 'Treino C', focus: 'Pernas e glúteos', ex: [mk('Agachamento livre', 4, [12, 10, 8, 6], 120, { m: ['aquec', 'normal', 'normal', 'normal'] }), mk('Leg press 45°', 4, [12, 12, 10, 10], 90), mk('Cadeira extensora', 3, [15, 12, 12], 60), mk('Mesa flexora', 3, [12, 12, 10], 60), mk('Elevação pélvica', 3, [12, 10, 10], 90), mk('Panturrilha em pé', 4, [15, 15, 12, 12], 45)] }
    ];
    const base = { 'Supino reto com barra': 50, 'Supino inclinado com halteres': 18, 'Crucifixo na máquina': 35, 'Elevação lateral': 7, 'Tríceps na polia': 22, 'Puxada frontal': 45, 'Remada curvada': 40, 'Remada baixa': 40, 'Rosca direta': 22, 'Rosca martelo': 10, 'Agachamento livre': 60, 'Leg press 45°': 140, 'Cadeira extensora': 40, 'Mesa flexora': 35, 'Elevação pélvica': 60, 'Panturrilha em pé': 50 };
    const ws = (() => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); })();
    const sessoes = []; let k = 0;
    const dias = []; for (let w = 6; w >= 1; w--) [0, 2, 4].forEach(d => dias.push(ws - w * 7 * day + d * day + 18 * 36e5));
    const hoje = Math.floor((now - ws) / day); [0, 2].filter(d => d <= hoje).forEach(d => dias.push(ws + d * day + 7 * 36e5));
    dias.forEach((t, i) => {
      const p = planos[i % 3], prog = 1 + i * 0.012;
      const ex = p.ex.map(e => ({ name: e.name, sets: e.sp.map((s, si) => { const o = { kg: Math.round(base[e.name] * prog * (s.m === 'aquec' ? .6 : 1) * 2) / 2, reps: Math.max(5, num(s.reps) - (si > 1 && i % 2 ? 1 : 0)) }; if (s.m !== 'normal') o.m = s.m; return o; }) }));
      const vol = ex.reduce((a, e) => a + e.sets.reduce((b, s) => b + s.kg * s.reps, 0), 0);
      sessoes.push({ id: 'ses' + (k++), aluno_id: A_ID, plano_id: p.id, nome: p.name, inicio: new Date(t).toISOString(), fim: new Date(t + 62 * 6e4).toISOString(), exercicios: ex, volume: Math.round(vol), recordes: i > 3 && i % 4 === 0 ? 1 : 0 });
    });
    function num(v) { return parseFloat(v) || 0; }
    const ymd = t => new Date(t).toISOString().slice(0, 10);
    const db = {
      users: [{ id: T_ID, email: 'bruno@demo.com', password: 'demo123' }, { id: A_UID, email: 'ana@demo.com', password: 'demo123' }],
      treinadores: [{ user_id: T_ID, nome: 'Bruno Mantovani' }],
      alunos: [{ id: A_ID, treinador_id: T_ID, user_id: A_UID, nome: 'Ana Lima', email: 'ana@demo.com', objetivo: 'Hipertrofia', telefone: '11999998888', ativo: true, trocar_senha: false, criado_em: new Date(now - 50 * day).toISOString() }],
      planos: [{ aluno_id: A_ID, dados: { meta: 3, planos } }],
      aluno_estado: [{ aluno_id: A_ID, notas: { 'supino reto com barra': { ajuste: 'Banco no furo 4, pegada um pouco mais aberta que os ombros' } }, ativo: null }],
      sessoes,
      anamneses: [{ id: 'an1', aluno_id: A_ID, criado_em: new Date(now - 45 * day).toISOString(), dados: { nasc: '1994-03-18', sexo: 'Feminino', altura: '165', peso: '64', profissao: 'Designer, 8h sentada', objetivo: 'Hipertrofia', objetivo_det: 'Ganhar massa nas pernas e glúteos, melhorar a postura', prazo: 'Verão', treina: 'Parei há menos de 6 meses', tempo_treino: '1 ano e meio', nivel: 'Intermediário', dias: '3', duracao: '60 min', local: 'Academia completa', horario: '18h', q1: 'Não', q2: 'Não', q3: 'Não', q4: 'Não', q5: 'Não', q6: 'Sim', q7: 'Não', condicoes: ['Condromalácia'], lesoes: 'Condromalácia patelar no joelho direito (2022)', dores: 'Joelho direito 2/10 ao descer escada', sono_h: '6 a 7h', sono_q: '3', estresse: '4', passos: 'Pouco ativo (5 a 7,5 mil)', alimentacao: 'Acompanhada por nutricionista', agua: '2 a 3 L', suplementos: 'Creatina, whey', fumo: 'Não', alcool: 'Socialmente', cintura: '72', quadril: '98' } }],
      avaliacoes_fotos: [
        { id: 'av1', aluno_id: A_ID, data: ymd(now - 42 * day), peso: 64, obs: 'Início', fotos: { frente: 'av1/frente.jpg', esquerda: 'av1/esquerda.jpg', direita: 'av1/direita.jpg', costas: 'av1/costas.jpg' }, consentimento: true, criado_em: new Date(now - 42 * day).toISOString() },
        { id: 'av2', aluno_id: A_ID, data: ymd(now - 2 * day), peso: 62.4, obs: '', fotos: { frente: 'av2/frente.jpg', esquerda: 'av2/esquerda.jpg', direita: 'av2/direita.jpg', costas: 'av2/costas.jpg' }, consentimento: true, criado_em: new Date(now - 2 * day).toISOString() }
      ]
    };
    ls.setItem('mockdb', JSON.stringify(db)); ls.setItem('mockver', VER);
  }
  if (ls.getItem('mockver') !== VER) { seed(); ls.setItem('mocksess', JSON.stringify({ user: { id: A_UID, email: 'ana@demo.com' } })); }
  // fotos de exemplo (geradas na hora)
  const B = window.__blobs = window.__blobs || {};
  ['av1', 'av2'].forEach((a, i) => ['frente', 'esquerda', 'direita', 'costas'].forEach(p => { B[a + '/' + p + '.jpg'] = photo(p, i); }));

  // barra da prévia
  function bar() {
    const s = JSON.parse(ls.getItem('mocksess') || 'null'), who = s && s.user && s.user.id === A_UID ? 'aluno' : s ? 'treinador' : '';
    const el = document.createElement('div'); el.id = 'demoBar';
    el.innerHTML = `<span>Prévia</span><button data-who="treinador" class="${who === 'treinador' ? 'on' : ''}">Treinador</button><button data-who="aluno" class="${who === 'aluno' ? 'on' : ''}">Aluno</button><button data-who="reset" title="Recomeçar a prévia">↺</button>`;
    el.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.who === 'reset') { ls.removeItem('mockver'); ['mt:' + T_ID, 'mt:' + A_UID].forEach(k => ls.removeItem(k)); }
      else ls.setItem('mocksess', JSON.stringify({ user: b.dataset.who === 'aluno' ? { id: A_UID, email: 'ana@demo.com' } : { id: T_ID, email: 'bruno@demo.com' } }));
      location.reload();
    });
    document.body.appendChild(el);
  }
  
})();

// Cardio: planejamento semanal montado pelo treinador (3 modelos) e registro das sessões pelo aluno
import { I } from './icones.js';
export const MODALIDADES = ['Caminhada', 'Esteira', 'Corrida', 'Bike', 'Elíptico', 'Escada', 'Remo', 'Natação', 'Outro'];
export const ZONAS = [
  ['Z1', 'Muito leve', 50, 60, 'Recuperação, respiração tranquila'],
  ['Z2', 'Leve', 60, 70, 'Dá para conversar em frases inteiras'],
  ['Z3', 'Moderado', 70, 80, 'Conversa em frases curtas'],
  ['Z4', 'Forte', 80, 90, 'Fala só palavras soltas'],
  ['Z5', 'Máximo', 90, 100, 'Não dá para falar'],
];
const ZOPTS = ['Z1', 'Z1–Z2', 'Z2', 'Z2–Z3', 'Z3', 'Z4', 'Z5', 'Intervalado'];

export const MODELOS = {
  resistencia: {
    nome: 'Ganho de resistência', curto: 'Resistência',
    desc: 'Base aeróbia com sessões leves e longas e um estímulo intervalado por semana. Cerca de 80% do volume em intensidade leve.',
    freq: 4, passos: 0,
    sessoes: [
      { nome: 'Contínuo leve', mod: 'Corrida', min: 40, zona: 'Z2', desc: 'Ritmo em que dá para conversar. Se não conseguir correr nesse ritmo, intercale com caminhada rápida.' },
      { nome: 'Intervalado 4×4', mod: 'Corrida', min: 38, zona: 'Intervalado', desc: 'Aqueça 8 min leve. Faça 4 tiros de 4 min forte (Z4) com 3 min leve entre eles. Desaqueça 5 min.' },
      { nome: 'Contínuo leve', mod: 'Bike', min: 45, zona: 'Z2', desc: 'Cadência constante, esforço confortável do início ao fim.' },
      { nome: 'Longão', mod: 'Corrida', min: 60, zona: 'Z2', desc: 'Sessão mais longa da semana, sempre confortável. Aumente de 5 a 10 min por semana.' },
    ],
  },
  queima: {
    nome: 'Queima de gordura', curto: 'Queima de gordura',
    desc: 'Aumenta o gasto calórico da semana sem atrapalhar a recuperação da musculação. A perda de gordura depende do déficit calórico; o cardio ajuda no gasto.',
    freq: 4, passos: 0,
    sessoes: [
      { nome: 'Caminhada inclinada', mod: 'Esteira', min: 40, zona: 'Z2', desc: 'Inclinação de 8 a 12% e velocidade de 5 a 6 km/h. Não apoie as mãos nas barras.' },
      { nome: 'Bike moderada', mod: 'Bike', min: 35, zona: 'Z2–Z3', desc: 'Cadência constante, esforço moderado.' },
      { nome: 'Intervalado curto', mod: 'Bike', min: 25, zona: 'Intervalado', desc: 'Aqueça 5 min. Faça 10 tiros de 30 s forte com 90 s leve. Desaqueça 3 min. Evite na véspera do treino de pernas.' },
      { nome: 'Caminhada ao ar livre', mod: 'Caminhada', min: 45, zona: 'Z1–Z2', desc: 'Passo acelerado e confortável.' },
    ],
  },
  livre: {
    nome: 'Livre', curto: 'Livre',
    desc: 'Você monta as sessões do seu jeito: modalidade, duração e intensidade.',
    freq: 3, passos: 0,
    sessoes: [{ nome: 'Caminhada inclinada', mod: 'Esteira', min: 30, zona: 'Z2', vezes: 2, desc: 'Inclinação de 8 a 12% e velocidade de 5 a 6 km/h. Não apoie as mãos nas barras.', obs: 'Comece com inclinação menor nas primeiras semanas e aumente aos poucos.' }],
  },
};

const MODELOS_OBS = {
  'Z1': 'Ritmo de recuperação. Deve ser fácil do começo ao fim.',
  'Z1–Z2': 'Mantenha um ritmo em que dá para conversar.',
  'Z2': 'Mantenha um ritmo em que dá para conversar em frases inteiras. Se a respiração apertar, reduza.',
  'Z2–Z3': 'Esforço moderado: dá para falar frases curtas.',
  'Z3': 'Esforço moderado a puxado. Mantenha a técnica e a postura.',
  'Z4': 'Esforço forte. Faça depois de aquecer bem.',
  'Z5': 'Esforço máximo e curto. Só com liberação e bem aquecido.',
  'Intervalado': 'Aqueça antes dos tiros. Evite fazer na véspera do treino de pernas.',
};
export const TEMPLATES = [
  { nome: 'Caminhada inclinada', mod: 'Esteira', min: 40, zona: 'Z2', desc: 'Inclinação de 8 a 12% e velocidade de 5 a 6 km/h. Não apoie as mãos nas barras.', obs: 'Comece com inclinação menor nas primeiras semanas e aumente aos poucos.' },
  { nome: 'Bike moderada', mod: 'Bike', min: 35, zona: 'Z2–Z3', desc: 'Cadência entre 70 e 90 rpm, carga que permita falar frases curtas.', obs: 'Ajuste o banco na altura do quadril, com o joelho levemente flexionado embaixo.' },
  { nome: 'Corrida leve', mod: 'Corrida', min: 30, zona: 'Z2', desc: 'Ritmo em que dá para conversar. Se precisar, intercale 4 min correndo com 1 min caminhando.', obs: 'Use tênis de corrida e aumente o tempo no máximo 10% por semana.' },
  { nome: 'Intervalado 4×4', mod: 'Corrida', min: 38, zona: 'Intervalado', desc: 'Aqueça 8 min leve. Faça 4 tiros de 4 min forte (Z4) com 3 min leve entre eles. Desaqueça 5 min.', obs: 'Evite na véspera do treino de pernas.' },
  { nome: 'Intervalado curto na bike', mod: 'Bike', min: 25, zona: 'Intervalado', desc: 'Aqueça 5 min. Faça 10 tiros de 30 s forte com 90 s leve. Desaqueça 3 min.', obs: 'Evite na véspera do treino de pernas.' },
  { nome: 'Elíptico contínuo', mod: 'Elíptico', min: 30, zona: 'Z2', desc: 'Ritmo constante, usando também os braços. Postura ereta.', obs: 'Boa opção para quem sente impacto nos joelhos.' },
  { nome: 'Escada', mod: 'Escada', min: 20, zona: 'Z2–Z3', desc: 'Ritmo constante, sem apoiar o peso do corpo nas barras.', obs: 'Comece com 10 a 15 min e aumente aos poucos.' },
  { nome: 'Remo', mod: 'Remo', min: 20, zona: 'Z2–Z3', desc: 'Empurre com as pernas primeiro, depois puxe com os braços. Cerca de 22 a 26 remadas por minuto.', obs: 'Mantenha a lombar neutra durante todo o movimento.' },
  { nome: 'Caminhada ao ar livre', mod: 'Caminhada', min: 45, zona: 'Z1–Z2', desc: 'Passo acelerado e confortável.', obs: 'Pode ser dividida em duas caminhadas menores no dia.' },
  { nome: 'Natação', mod: 'Natação', min: 30, zona: 'Z2', desc: 'Nado contínuo em ritmo confortável. Descanse 30 s a cada 100 m se precisar.', obs: '' },
];

export function makeCardio(ctx) {
  const { esc, num, fmt, sb, ok, toast, sheet, closeSheet, ui, uuid } = ctx;
  const rid = () => Math.random().toString(36).slice(2, 10);
  const semana = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };
  const dataBR = t => new Date(t).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' });
  const hoje = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };

  const OBS_GERAL = 'Faça o cardio depois da musculação ou em outro horário do dia. Leve água e pare se sentir tontura, dor no peito ou falta de ar fora do normal.';
  function novoPlano(k) { const m = MODELOS[k]; return { modelo: k, passos: 0, obs: OBS_GERAL, sessoes: m.sessoes.map(s => ({ id: rid(), vezes: 1, obs: obsDe(s), ...s })) }; }
  const obsDe = s => (MODELOS_OBS[s.zona] || '');
  const vz = s => Math.max(1, Math.round(num(s.vezes) || 1));
  const totalSem = P => P.sessoes.reduce((a, s) => a + vz(s), 0);

  async function loadLogs(alunoId) { return (await ok(sb.from('cardio_logs').select('*').eq('aluno_id', alunoId).order('feito_em', { ascending: false }).limit(60))) || []; }

  function idade(anam) {
    const a = anam && anam[0] && (anam[0].dados || anam[0]); const n = a && a.nasc; if (!n) return null;
    const d = new Date(n); if (isNaN(d)) return null; const y = (Date.now() - d.getTime()) / (365.25 * 864e5); return y > 8 && y < 100 ? Math.floor(y) : null;
  }
  function zonasCard(anam) {
    const id = idade(anam), fcm = id ? Math.round(208 - 0.7 * id) : null;
    return `<div class="sec"><h2>Zonas de intensidade</h2>${fcm ? `<span class="muted sm" style="margin:0">FC máx. estimada ${fcm} bpm</span>` : ''}</div>
    <div class="card zn">${ZONAS.map(([z, n, a, b, t]) => `<div class="zn-r"><span class="zn-z">${z}</span><div class="zn-t"><b>${n}</b><span>${t}</span></div><span class="zn-v">${fcm ? `${Math.round(fcm * a / 100)}–${Math.round(fcm * b / 100)} bpm` : `${a}–${b}%`}</span></div>`).join('')}</div>
    <p class="note">${fcm ? 'Frequência cardíaca máxima estimada por 208 − 0,7 × idade. Se usar remédio que altera os batimentos, guie-se pela sensação descrita em cada zona.' : 'Preencha a data de nascimento na anamnese para ver os batimentos de cada zona. Enquanto isso, guie-se pela sensação descrita.'}</p>`;
  }
  function chips(s) { return `<div class="cd-meta"><span>${vz(s)}× por semana</span><span>${esc(s.mod || 'Cardio')}</span><span>${num(s.min)} min</span><span class="zc">${esc(s.zona || '')}</span></div>`; }
  function logRow(l, podeApagar) {
    const det = [num(l.minutos) + ' min', l.distancia_km ? fmt(num(l.distancia_km)) + ' km' : '', l.fc_media ? l.fc_media + ' bpm' : '', l.rpe ? 'esforço ' + l.rpe + '/10' : ''].filter(Boolean).join(' · ');
    return `<div class="exr cd-log"><span><b>${esc(l.nome)}</b><small>${esc(dataBR(Date.parse(l.feito_em)))}${l.modalidade ? ' · ' + esc(l.modalidade) : ''}</small>${l.nota ? `<small class="cd-nota">${esc(l.nota)}</small>` : ''}</span><span>${det}${podeApagar ? `<button class="link mute" data-act="cdDelLog" data-id="${esc(l.id)}">Excluir</button>` : ''}</span></div>`;
  }
  function resumoSemana(plan, logs) {
    const ws = semana(), wk = (logs || []).filter(l => Date.parse(l.feito_em) >= ws);
    const cnt = {}; wk.forEach(l => { if (l.sessao_id) cnt[l.sessao_id] = (cnt[l.sessao_id] || 0) + 1; });
    return { feitas: wk.length, min: wk.reduce((a, l) => a + num(l.minutos), 0), cnt, alvo: totalSem(plan), prox: plan.sessoes.find(s => (cnt[s.id] || 0) < vz(s)) || null };
  }

  /* ---------- aluno ---------- */
  function vAluno(S) {
    const head = `<header class="ttl"><img class="mark" src="mark.png" alt="Mantovani Team"><h1>Cardio</h1></header>`;
    const P = S.cardio;
    if (!P || !P.sessoes || !P.sessoes.length) return head + `<div class="card empty"><h3>Cardio em montagem</h3><p class="muted sm">Seu treinador ainda não montou seu planejamento de cardio. Assim que ele publicar, aparece aqui.</p></div>${zonasCard(S.anam)}`;
    if (S.cardioLogs === undefined) return head + '<div class="sk-wrap" aria-busy="true" aria-label="Carregando"><div class="sk sk-card"></div><div class="sk sk-card sk-short"></div></div>';
    const r = resumoSemana(P, S.cardioLogs), pct = r.alvo ? Math.min(100, Math.round(r.feitas / r.alvo * 100)) : 0, M = MODELOS[P.modelo] || MODELOS.livre;
    const rr = 44, c = 2 * Math.PI * rr, o = c * (1 - pct / 100);
    const prox = r.prox;
    return head + `<section class="hero"><div><div class="eyebrow">${esc(M.nome)}</div><h2>Cardio da semana</h2><p>${r.feitas} de ${r.alvo} sessões · ${fmt(r.min)} min${P.passos ? ` · meta de ${fmt(P.passos)} passos por dia` : ''}</p><button class="btn pri" data-act="cdLog" data-id="${prox ? esc(prox.id) : ''}">Registrar cardio</button></div><div class="ring" role="img" aria-label="${pct}% das sessões da semana"><svg viewBox="0 0 96 96"><circle cx="48" cy="48" r="${rr}" fill="none" stroke="rgba(237,237,237,.08)" stroke-width="4"/><circle cx="48" cy="48" r="${rr}" fill="none" stroke="#ffde00" stroke-width="4" stroke-linecap="round" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${o.toFixed(2)}"/></svg><div><b>${r.feitas}/${r.alvo}</b><span>sessões</span></div></div></section>
    ${P.obs ? `<div class="card ori" style="margin-top:8px"><b>Orientações do treinador</b>${esc(P.obs)}</div>` : ''}
    <div class="sec"><h2>Sessões</h2><span class="muted sm" style="margin:0">${r.alvo} por semana</span></div>
    <div class="list">${P.sessoes.map((s, i) => { const n = r.cnt[s.id] || 0, v = vz(s), feita = n >= v; return `<div class="card cd-s${prox && prox.id === s.id ? ' now' : ''}${feita ? ' feita' : ''}"><div class="cd-h"><span class="exnum">${String(i + 1).padStart(2, '0')}</span><div style="flex:1"><h3>${esc(s.nome)}</h3>${chips(s)}</div></div>${s.desc ? `<p class="cd-d">${esc(s.desc)}</p>` : ''}${s.obs ? `<p class="cd-d cd-o"><b>Observação</b> ${esc(s.obs)}</p>` : ''}<div class="cd-a">${feita ? `<span class="cd-ok">${v > 1 ? `${n} de ${v} feitas` : 'Feita esta semana'}</span>` : `<span class="cd-n">${n} de ${v} esta semana</span>`}<button class="btn ghost small" data-act="cdLog" data-id="${esc(s.id)}">${feita ? 'Registrar de novo' : 'Registrar'}</button></div></div>`; }).join('')}</div>
    ${zonasCard(S.anam)}
    <div class="sec"><h2>Histórico</h2><button class="link mute" data-act="cdLog" data-id="">Registrar avulso</button></div>
    ${S.cardioLogs.length ? `<div class="card sess-b" style="padding-top:4px">${S.cardioLogs.slice(0, 15).map(l => logRow(l, true)).join('')}</div>` : '<div class="card empty">Nenhum cardio registrado ainda.</div>'}`;
  }

  function logSheet(S, sid) {
    const P = S.cardio || { sessoes: [] }, s = P.sessoes.find(x => x.id === sid) || null;
    ui.cdDraft = { sessao_id: s ? s.id : null, nome: s ? s.nome : 'Cardio avulso', modalidade: s ? s.mod : 'Esteira', data: hoje(), minutos: s ? String(s.min) : '30', distancia_km: '', fc_media: '', rpe: '', nota: '' };
    const D = ui.cdDraft;
    sheet(`<h2>Registrar cardio</h2><p class="muted sm">${s ? esc(s.nome) + ' · ' + esc(s.zona || '') : 'Sessão fora do planejamento'}</p>
    <div class="fields" style="margin-top:16px">
      ${s ? '' : `<label class="f">Nome<input data-cl="nome" value="${esc(D.nome)}"></label>`}
      <div class="g2f"><label class="f">Data<input type="date" data-cl="data" value="${D.data}"></label><label class="f">Modalidade<select data-cl="modalidade">${MODALIDADES.map(m => `<option${m === D.modalidade ? ' selected' : ''}>${m}</option>`).join('')}</select></label></div>
      <div class="g2f"><label class="f">Duração (min)<input inputmode="numeric" data-cl="minutos" value="${esc(D.minutos)}"></label><label class="f">Distância (km)<input inputmode="decimal" data-cl="distancia_km" placeholder="opcional"></label></div>
      <div class="g2f"><label class="f">FC média (bpm)<input inputmode="numeric" data-cl="fc_media" placeholder="opcional"></label><label class="f">Esforço (0 a 10)<select data-cl="rpe"><option value="">—</option>${Array.from({ length: 11 }, (_, i) => `<option>${i}</option>`).join('')}</select></label></div>
      <label class="f">Como foi<textarea data-cl="nota" rows="2" placeholder="Opcional"></textarea></label>
    </div><div class="stack"><button class="btn pri" data-act="cdSalvar">Salvar</button><button class="btn ghost" data-act="close">Cancelar</button></div>`);
  }

  /* ---------- treinador ---------- */
  function vTreinador(c) {
    const P = c.dados.cardio;
    const modelos = `<div class="cd-mods">${Object.entries(MODELOS).map(([k, m]) => `<button class="mopt${P && P.modelo === k ? ' on' : ''}" data-act="cdModelo" data-v="${k}"><b>${m.nome}</b><span>${m.desc}</span></button>`).join('')}</div>`;
    if (!P) return `<div class="sec" style="margin-top:8px"><h2>Escolha um modelo</h2></div><p class="muted sm" style="margin:-4px 0 12px">O modelo cria as sessões iniciais. Depois você ajusta tudo.</p>${modelos}`;
    const logs = c.cardioLogs;
    return `<div class="sec" style="margin-top:8px"><h2>Modelo</h2></div>${modelos}
    <div class="card" style="margin-top:8px"><div class="g2f"><div class="f">Sessões por semana<div class="cd-tot">${totalSem(P)}<small>soma das sessões abaixo</small></div></div><label class="f">Meta de passos por dia<input inputmode="numeric" data-cd="passos" value="${esc(P.passos || 0)}"></label></div>
    <label class="f" style="margin-top:16px">Orientações gerais<textarea data-cd="obs" rows="2" placeholder="Ex.: faça o cardio depois da musculação ou em outro horário">${esc(P.obs || '')}</textarea></label></div>
    <div class="sec"><h2>Sessões</h2></div>
    <div class="list">${P.sessoes.map((s, i) => `<div class="card exe"><label class="f">Sessão ${i + 1}<input value="${esc(s.nome)}" data-cs="nome" data-ci="${i}"></label>
      <div class="g2f"><label class="f">Modalidade<select data-cs="mod" data-ci="${i}">${MODALIDADES.map(m => `<option${m === s.mod ? ' selected' : ''}>${m}</option>`).join('')}</select></label><label class="f">Minutos<input inputmode="numeric" value="${esc(s.min)}" data-cs="min" data-ci="${i}"></label></div>
      <label class="f">Intensidade<select data-cs="zona" data-ci="${i}">${ZOPTS.map(z => `<option value="${z}"${z === s.zona ? ' selected' : ''}>${z === 'Intervalado' ? 'Intervalado (alterna forte e leve)' : z + ' · ' + (ZONAS.find(x => x[0] === z.slice(0, 2)) || [, ''])[1].toLowerCase() + (z.length > 2 ? ' a ' + (ZONAS.find(x => x[0] === z.slice(-2)) || [, ''])[1].toLowerCase() : '')}</option>`).join('')}</select></label>
      <div class="f">Vezes por semana<div class="stepper"><button class="icon" data-act="cdVz" data-ci="${i}" data-v="-1" aria-label="Menos">${I("menos", 20)}</button><b>${vz(s)}</b><button class="icon" data-act="cdVz" data-ci="${i}" data-v="1" aria-label="Mais">${I("mais", 20)}</button></div></div>
      <label class="f">Como fazer<textarea rows="2" data-cs="desc" data-ci="${i}" placeholder="Ex.: inclinação 10%, 5,5 km/h">${esc(s.desc || '')}</textarea></label>
      <label class="f">Observações<textarea rows="2" data-cs="obs" data-ci="${i}" placeholder="Cuidados ou ajustes para esta sessão">${esc(s.obs || '')}</textarea></label>
      <div class="exe-a"><button class="icon" data-act="cdMv" data-ci="${i}" data-v="-1" aria-label="Subir">${I("subir", 18)}</button><button class="icon" data-act="cdMv" data-ci="${i}" data-v="1" aria-label="Descer">${I("descer", 18)}</button><span style="flex:1"></span><button class="btn ghost small" data-act="cdDupS" data-ci="${i}">Duplicar</button><button class="btn danger small" data-act="cdDelS" data-ci="${i}">Excluir</button></div></div>`).join('')}</div>
    <button class="btn ghost wide" style="margin-top:16px" data-act="cdAddS">Adicionar sessão</button>
    <div class="sec"><h2>Registros do aluno</h2></div>
    ${logs === undefined ? '<div class="sk-wrap" aria-busy="true" aria-label="Carregando"><div class="sk sk-card"></div><div class="sk sk-card sk-short"></div></div>' : logs.length ? `<div class="card sess-b" style="padding-top:4px">${logs.slice(0, 20).map(l => logRow(l, true)).join('')}</div>` : '<div class="card empty">O aluno ainda não registrou cardio.</div>'}
    <button class="link mute" style="margin-top:16px" data-act="cdRemover">Remover planejamento de cardio</button>`;
  }

  /* ---------- eventos ---------- */
  function onInput(t) {
    const d = t.dataset || {};
    if (d.cl && ui.cdDraft) { ui.cdDraft[d.cl] = t.value; return true; }
    if (d.cd || d.cs) {
      const c = ctx.T().cur; if (!c || !c.dados.cardio) return true; const P = c.dados.cardio;
      if (d.cd) P[d.cd] = d.cd === 'obs' ? t.value : num(t.value);
      else { const s = P.sessoes[+d.ci]; if (s) s[d.cs] = d.cs === 'min' ? num(t.value) : t.value; }
      ctx.savePlanos(); return true;
    }
    return false;
  }
  const actions = {
    cdLog: d => logSheet(ctx.S(), d.id),
    cdSalvar: async () => {
      const D = ui.cdDraft, al = ctx.aluno(); if (!D || !al || D.busy) return;
      if (!(num(D.minutos) > 0)) return toast('Informe a duração em minutos.');
      const dt = new Date(D.data + 'T12:00:00'); const quando = isNaN(dt) || D.data === hoje() ? new Date() : dt;
      const row = { id: uuid(), aluno_id: al.id, sessao_id: D.sessao_id, nome: (D.nome || 'Cardio').trim(), modalidade: D.modalidade, feito_em: quando.toISOString(), minutos: num(D.minutos), distancia_km: D.distancia_km ? num(D.distancia_km) : null, fc_media: D.fc_media ? Math.round(num(D.fc_media)) : null, rpe: D.rpe !== '' ? +D.rpe : null, nota: (D.nota || '').trim() || null };
      D.busy = true;
      try { await ok(sb.from('cardio_logs').insert(row)); const S = ctx.S(); S.cardioLogs = [row, ...(S.cardioLogs || [])].sort((a, b) => Date.parse(b.feito_em) - Date.parse(a.feito_em)); ui.cdDraft = null; closeSheet(); ctx.render(); toast('Cardio registrado.'); }
      catch (e) { D.busy = false; toast('Não consegui salvar. Confira a internet e tente de novo.'); }
    },
    cdDelLog: d => sheet(`<h2>Excluir registro</h2><p class="muted">Este registro de cardio será apagado.</p><div class="stack"><button class="btn pri" data-act="cdDelLogOk" data-id="${esc(d.id)}">Excluir</button><button class="btn ghost" data-act="close">Cancelar</button></div>`),
    cdDelLogOk: async d => {
      try { await ok(sb.from('cardio_logs').delete().eq('id', d.id)); const S = ctx.S(), c = ctx.T().cur; if (S && S.cardioLogs) S.cardioLogs = S.cardioLogs.filter(l => l.id !== d.id); if (c && c.cardioLogs) c.cardioLogs = c.cardioLogs.filter(l => l.id !== d.id); closeSheet(); ctx.render(); toast('Registro excluído.'); }
      catch (e) { toast('Não consegui excluir.'); }
    },
    cdModelo: d => {
      const c = ctx.T().cur; const P = c.dados.cardio;
      if (P && P.modelo === d.v) return;
      if (P && P.sessoes && P.sessoes.length) return sheet(`<h2>Trocar para ${esc(MODELOS[d.v].nome)}</h2><p class="muted">As sessões atuais serão substituídas pelas do novo modelo.</p><div class="stack"><button class="btn pri" data-act="cdModeloOk" data-v="${d.v}">Trocar modelo</button><button class="btn ghost" data-act="close">Cancelar</button></div>`);
      actions.cdModeloOk(d);
    },
    cdModeloOk: d => { const c = ctx.T().cur; c.dados.cardio = novoPlano(d.v); ctx.savePlanos(); closeSheet(); ctx.render(); },
    cdAddS: () => sheet(`<h2>Adicionar sessão</h2><p class="muted sm">Escolha um tipo. Como fazer e observações já vêm preenchidos, e você ajusta depois.</p><div class="pk-l">${TEMPLATES.map((t, i) => `<button class="pk-i" data-act="cdAddT" data-i="${i}"><span class="ph">${esc(t.mod.slice(0, 1))}</span><span><span>${esc(t.nome)}</span><small>${esc(t.mod)} · ${t.min} min · ${esc(t.zona)}</small></span></button>`).join('')}</div><div class="stack"><button class="btn ghost" data-act="close">Cancelar</button></div>`),
    cdAddT: d => { const P = ctx.T().cur.dados.cardio, t = TEMPLATES[+d.i]; P.sessoes.push({ id: rid(), vezes: 1, ...t }); ctx.savePlanos(); closeSheet(); ctx.keepRender(); toast('Sessão adicionada no fim da lista.'); },
    cdVz: d => { const P = ctx.T().cur.dados.cardio, s = P.sessoes[+d.ci]; if (!s) return; s.vezes = Math.min(7, Math.max(1, vz(s) + +d.v)); ctx.savePlanos(); ctx.keepRender(); },
    cdDupS: d => { const P = ctx.T().cur.dados.cardio, i = +d.ci, o = P.sessoes[i]; if (!o) return; P.sessoes.splice(i + 1, 0, { ...o, id: rid() }); ctx.savePlanos(); ctx.keepRender(); toast('Sessão duplicada. A cópia está logo abaixo.'); },
    cdDelS: d => { const P = ctx.T().cur.dados.cardio; P.sessoes.splice(+d.ci, 1); ctx.savePlanos(); ctx.keepRender(); },
    cdMv: d => { const P = ctx.T().cur.dados.cardio, i = +d.ci, j = i + +d.v; if (j < 0 || j >= P.sessoes.length) return; [P.sessoes[i], P.sessoes[j]] = [P.sessoes[j], P.sessoes[i]]; ctx.savePlanos(); ctx.keepRender(); },
    cdRemover: () => sheet(`<h2>Remover cardio</h2><p class="muted">O aluno deixa de ver o planejamento de cardio. Os registros que ele já fez continuam salvos.</p><div class="stack"><button class="btn pri" data-act="cdRemoverOk">Remover</button><button class="btn ghost" data-act="close">Cancelar</button></div>`),
    cdRemoverOk: () => { const c = ctx.T().cur; delete c.dados.cardio; ctx.savePlanos(); closeSheet(); ctx.render(); },
  };
  /* painel da Início */
  function painelHome(S) {
    const P = S.cardio; if (!P || !P.sessoes || !P.sessoes.length) return '';
    const r = resumoSemana(P, S.cardioLogs || []), pct = r.alvo ? Math.min(100, Math.round(r.feitas / r.alvo * 100)) : 0, M = MODELOS[P.modelo] || MODELOS.livre;
    const segs = Array.from({ length: r.alvo }, (_, i) => `<i class="${i < r.feitas ? 'on' : ''}"></i>`).join('');
    return `<div class="sec"><h2>Cardio</h2><button class="link mute" data-act="tab" data-v="cardio">Ver tudo</button></div>
    <div class="card cd-home"><div class="cd-hh"><div><div class="eyebrow">${esc(M.nome)}</div><div class="cd-big">${r.feitas}<small> de ${r.alvo} sessões</small></div><div class="muted sm" style="margin:2px 0 0">${fmt(r.min)} min nesta semana${P.passos ? ` · meta de ${fmt(P.passos)} passos por dia` : ''}</div></div><span class="cd-pct">${pct}%</span></div>
    <div class="cd-segs">${segs}</div>
    ${r.prox ? `<div class="cd-next"><div><span class="muted sm" style="margin:0">Próxima</span><b>${esc(r.prox.nome)}</b><small>${esc(r.prox.mod)} · ${num(r.prox.min)} min · ${esc(r.prox.zona || '')}</small></div><button class="btn ghost small" data-act="cdLog" data-id="${esc(r.prox.id)}">Registrar</button></div>` : `<div class="cd-next"><div><b>Cardio da semana completo</b><small>Todas as sessões registradas</small></div><button class="btn ghost small" data-act="cdLog" data-id="">Registrar avulso</button></div>`}</div>`;
  }
  return { MODELOS, loadLogs, vAluno, vTreinador, onInput, actions, painelHome };
}

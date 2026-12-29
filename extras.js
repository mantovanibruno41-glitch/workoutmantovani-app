// Fotos de evolução (antes e depois) e Anamnese
import { I } from './icones.js';
export const POSES = [['frente', 'Frente'], ['esquerda', 'Lado esquerdo'], ['direita', 'Lado direito'], ['costas', 'Costas']];

const PARQ = [
  ['q1', 'Algum médico já disse que você tem problema no coração ou pressão alta?'],
  ['q2', 'Sente dor no peito em repouso, nas atividades do dia a dia ou ao se exercitar?'],
  ['q3', 'Perdeu o equilíbrio por tontura ou desmaiou nos últimos 12 meses?'],
  ['q4', 'Tem diagnóstico de alguma outra doença crônica (além de coração ou pressão)?'],
  ['q5', 'Toma remédio de uso contínuo para alguma doença crônica?'],
  ['q6', 'Tem problema nos ossos, articulações ou músculos que pode piorar com exercício?'],
  ['q7', 'Algum médico disse que você só deve se exercitar com supervisão médica?']
];

export const ANAM = [
  { sec: 'Dados pessoais', f: [['nasc', 'Data de nascimento', 'date'], ['sexo', 'Sexo', 'sel', ['Feminino', 'Masculino', 'Prefiro não dizer']], ['altura', 'Altura (cm)', 'num', '175'], ['peso', 'Peso (kg)', 'num', '80'], ['profissao', 'Profissão e rotina de trabalho', 'text', 'Ex.: analista, 8h sentado']] },
  { sec: 'Objetivo', f: [['objetivo', 'Objetivo principal', 'sel', ['Hipertrofia', 'Emagrecimento', 'Condicionamento físico', 'Saúde e qualidade de vida', 'Força e performance', 'Reabilitação ou retorno']], ['objetivo_det', 'O que você quer alcançar?', 'area', 'Ex.: ganhar massa nas pernas, perder 6 kg'], ['prazo', 'Prazo ou evento importante', 'text', 'Ex.: casamento em março']] },
  { sec: 'Treino', f: [['treina', 'Treina atualmente?', 'sel', ['Sim', 'Parei há menos de 6 meses', 'Parei há mais de 6 meses', 'Nunca treinei']], ['tempo_treino', 'Tempo total de treino', 'text', 'Ex.: 2 anos'], ['nivel', 'Como você se considera', 'sel', ['Iniciante', 'Intermediário', 'Avançado']], ['dias', 'Dias disponíveis por semana', 'sel', ['2', '3', '4', '5', '6']], ['duracao', 'Tempo por treino', 'sel', ['30 min', '45 min', '60 min', '75 min', '90 min ou mais']], ['local', 'Onde vai treinar', 'sel', ['Academia completa', 'Academia de condomínio', 'Em casa', 'Ao ar livre']], ['horario', 'Horário em que costuma treinar', 'text', 'Ex.: 6h da manhã'], ['outras_ativ', 'Outras atividades físicas', 'text', 'Ex.: corrida 2x/semana, futebol'], ['gosta', 'Exercícios de que gosta', 'text'], ['nao_gosta', 'Exercícios de que não gosta ou não consegue fazer', 'text']] },
  { sec: 'Prontidão para exercício (PAR-Q)', note: 'Responda com sinceridade. Um “Sim” não impede de treinar, mas pode exigir liberação médica.', f: PARQ.map(([k, l]) => [k, l, 'yn']) },
  { sec: 'Histórico de saúde', f: [['condicoes', 'Condições diagnosticadas', 'multi', ['Hipertensão', 'Diabetes', 'Colesterol alto', 'Hipotireoidismo', 'Asma', 'Hérnia de disco', 'Condromalácia', 'Escoliose', 'Ansiedade ou depressão', 'Outra']], ['lesoes', 'Lesões atuais ou antigas', 'area', 'Ex.: lesão no ombro direito em 2023, já tratada'], ['cirurgias', 'Cirurgias', 'area'], ['dores', 'Sente alguma dor hoje? Onde e quanto (0 a 10)', 'area', 'Ex.: lombar 3/10 ao acordar'], ['medicamentos', 'Medicamentos em uso', 'area'], ['gestante', 'Gestante ou pós-parto (até 12 meses)?', 'sel', ['Não', 'Sim, gestante', 'Sim, pós-parto', 'Não se aplica']]] },
  { sec: 'Estilo de vida', f: [['sono_h', 'Horas de sono por noite', 'sel', ['Menos de 5h', '5 a 6h', '6 a 7h', '7 a 8h', 'Mais de 8h']], ['sono_q', 'Qualidade do sono', 'scale'], ['estresse', 'Nível de estresse', 'scale'], ['passos', 'Atividade no dia a dia', 'sel', ['Muito parado (menos de 5 mil passos)', 'Pouco ativo (5 a 7,5 mil)', 'Ativo (7,5 a 10 mil)', 'Muito ativo (mais de 10 mil)']], ['alimentacao', 'Alimentação', 'sel', ['Sem acompanhamento', 'Acompanhada por nutricionista', 'Faço dieta por conta própria']], ['agua', 'Água por dia', 'sel', ['Menos de 1 L', '1 a 2 L', '2 a 3 L', 'Mais de 3 L']], ['suplementos', 'Suplementos', 'text', 'Ex.: creatina, whey'], ['fumo', 'Fuma?', 'sel', ['Não', 'Sim', 'Ex-fumante']], ['alcool', 'Álcool', 'sel', ['Não bebo', 'Socialmente', '1 a 2x por semana', '3x ou mais por semana']]] },
  { sec: 'Medidas (opcional)', f: [['cintura', 'Cintura (cm)', 'num'], ['quadril', 'Quadril (cm)', 'num'], ['braco', 'Braço (cm)', 'num'], ['coxa', 'Coxa (cm)', 'num'], ['gordura', '% de gordura (se souber)', 'num']] },
  { sec: 'Observações', f: [['obs', 'Algo mais que seu treinador deve saber?', 'area']] }
];
const SCALE = ['1 · Muito ruim', '2 · Ruim', '3 · Regular', '4 · Bom', '5 · Muito bom'];
const SCALE_E = ['1 · Muito baixo', '2 · Baixo', '3 · Moderado', '4 · Alto', '5 · Muito alto'];

export function makeExtras(ctx) {
  const { esc, num, fmt, sb, ok, toast, sheet, closeSheet, keepRender, render, uuid } = ctx;
  const urlCache = {};

  /* ---------- URLs assinadas (fotos privadas) ---------- */
  async function hydrate() {
    const imgs = [...document.querySelectorAll('img[data-path]')].filter(i => !i.getAttribute('src'));
    const need = [...new Set(imgs.map(i => i.dataset.path).filter(p => p && !urlCache[p]))];
    if (need.length) { try { const { data } = await sb.storage.from('fotos').createSignedUrls(need, 3600); (data || []).forEach(d => { if (d && d.signedUrl) urlCache[d.path] = d.signedUrl; }); } catch (e) { } }
    imgs.forEach(i => { const u = urlCache[i.dataset.path]; if (u) i.src = u; else i.closest('.ph-img')?.classList.add('err'); });
  }
  const pimg = (path, alt) => path ? `<div class="ph-img"><img data-path="${esc(path)}" alt="${esc(alt)}" loading="lazy"></div>` : `<div class="ph-img vazio"><span>sem foto</span></div>`;
  const dBR = d => { if (!d) return ''; const [y, m, dd] = String(d).slice(0, 10).split('-'); return `${dd}/${m}/${y}`; };

  async function compress(file) {
    try {
      const bmp = await createImageBitmap(file);
      const max = 1600, sc = Math.min(1, max / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas'); c.width = Math.round(bmp.width * sc); c.height = Math.round(bmp.height * sc);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      return await new Promise(r => c.toBlob(b => r(b || file), 'image/jpeg', 0.85));
    } catch (e) { return file; }
  }

  async function loadFotos(alunoId) { return await ok(sb.from('avaliacoes_fotos').select('*').eq('aluno_id', alunoId).order('data', { ascending: false }).limit(200)) || []; }
  async function loadAnam(alunoId) { return await ok(sb.from('anamneses').select('*').eq('aluno_id', alunoId).order('criado_em', { ascending: false }).limit(30)) || []; }

  /* ---------- FOTOS ---------- */
  function comparador(list, st) {
    if (!list.length) return '';
    if (list.length < 2) return `<div class="card note-card">Quando houver uma segunda avaliação, a comparação de antes e depois aparece aqui.</div>`;
    const ids = list.map(a => a.id);
    if (!ids.includes(st.antes)) st.antes = list[list.length - 1].id;
    if (!ids.includes(st.depois)) st.depois = list[0].id;
    const A = list.find(a => a.id === st.antes), D = list.find(a => a.id === st.depois);
    const opt = sel => list.map(a => `<option value="${esc(a.id)}"${a.id === sel ? ' selected' : ''}>${esc(dBR(a.data))}</option>`).join('');
    const dias = Math.round((Date.parse(D.data) - Date.parse(A.data)) / 864e5);
    const dp = A.peso && D.peso ? num(D.peso) - num(A.peso) : null;
    const modo = st.modo || 'deslizar', pose = st.pose || 'frente';
    const fa = A.fotos && A.fotos[pose], fd = D.fotos && D.fotos[pose], pl = (POSES.find(x => x[0] === pose) || POSES[0])[1];
    const curto = { frente: 'Frente', esquerda: 'Esquerda', direita: 'Direita', costas: 'Costas' };
    const deslizar = `<div class="cmp-poses" role="tablist">${POSES.map(([k, l]) => `<button class="${k === pose ? 'on' : ''}" role="tab" aria-selected="${k === pose}" aria-label="${esc(l)}" data-act="cmpPose" data-v="${k}">${curto[k] || l}</button>`).join('')}</div>
      ${fa && fd ? `<div class="sld${st.dica ? '' : ' dica'}" style="--p:50%"><img class="sld-d" data-path="${esc(fd)}" alt="${esc(pl)} depois" draggable="false"><div class="sld-a"><img data-path="${esc(fa)}" alt="${esc(pl)} antes" draggable="false"></div><div class="sld-h" aria-hidden="true"><span><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="m9 7-5 5 5 5M15 7l5 5-5 5"/></svg></span></div><span class="sld-t sld-tl">Antes · ${esc(dBR(A.data))}</span><span class="sld-t sld-tr">Depois · ${esc(dBR(D.data))}</span><input class="sld-r" type="range" min="0" max="100" value="50" aria-label="Comparar antes e depois: arraste para os lados"></div><p class="note" style="text-align:center">Arraste para os lados para comparar</p>`
        : `<div class="card note-card">A pose ${esc(pl.toLowerCase())} não tem foto nas duas datas escolhidas.</div>`}`;
    const lado = POSES.map(([k, l]) => `<div class="cmp-row"><div class="cmp-l">${l}</div><div class="cmp-g"><div>${pimg(A.fotos && A.fotos[k], l + ' antes')}<span>${esc(dBR(A.data))}</span></div><div>${pimg(D.fotos && D.fotos[k], l + ' depois')}<span>${esc(dBR(D.data))}</span></div></div></div>`).join('');
    st.dica = true;
    return `<div class="sec"><h2>Antes e depois</h2></div><div class="card cmp">
      <div class="cmp-sel"><label class="f">Antes<select id="cmpA">${opt(st.antes)}</select></label><label class="f">Depois<select id="cmpD">${opt(st.depois)}</select></label></div>
      <p class="muted sm" style="margin:8px 0 12px">${dias >= 0 ? dias + ' dias entre as fotos' : 'A foto de “antes” é mais recente que a de “depois”'}${dp != null ? ` · peso ${dp > 0 ? '+' : ''}${fmt(dp)} kg` : ''}</p>
      <div class="seg cmp-mod"><button class="${modo === 'deslizar' ? 'on' : ''}" data-act="cmpModo" data-v="deslizar">Deslizar</button><button class="${modo === 'lado' ? 'on' : ''}" data-act="cmpModo" data-v="lado">Lado a lado</button></div>
      ${modo === 'deslizar' ? deslizar : lado}
    </div>`;
  }
  function listaAval(list, canDel) {
    return `<div class="sec" style="margin-top:24px"><h2>Avaliações</h2></div><div class="list">${list.map(a => `<div class="card aval"><div class="aval-h"><div><h3>${esc(dBR(a.data))}</h3><div class="muted sm">${a.peso ? fmt(num(a.peso)) + ' kg' : 'peso não informado'}${a.obs ? ' · ' + esc(a.obs) : ''}</div></div>${canDel ? `<button class="icon" data-act="fotoDel" data-id="${esc(a.id)}" aria-label="Excluir avaliação">${I("excluir", 18)}</button>` : ''}</div><div class="thumbs">${POSES.map(([k, l]) => `<div>${pimg(a.fotos && a.fotos[k], l)}<span>${l}</span></div>`).join('')}</div></div>`).join('')}</div>`;
  }
  function vFotosAluno(S, ui) {
    if (ui.nova) return vNova(ui.nova);
    const list = S.fotos || [];
    return `<header class="ttl"><img class="mark" src="mark.png" alt="Mantovani Team"><h1>Evolução</h1></header>${ctx.evoSeg ? ctx.evoSeg('fotos') : ''}
      <button class="btn pri wide" data-act="fotoNova">Nova avaliação de fotos</button>
      <p class="note" style="margin-bottom:24px">Suas fotos são privadas: só você e seu treinador conseguem ver.</p>
      ${S.fotosLoading ? '<div class="sk-wrap" aria-busy="true" aria-label="Carregando"><div class="sk sk-card"></div><div class="sk sk-card sk-short"></div></div>' : list.length ? comparador(list, ui.cmp) + listaAval(list, true) : `<div class="card empty" style="margin-top:16px">Registre as fotos de hoje para acompanhar sua evolução. Repita a cada 4 a 8 semanas, sempre no mesmo lugar e com a mesma luz.</div>`}`;
  }
  function vNova(n) {
    return `<div class="savebar"><button class="voltar" data-act="fotoCancel">${I("voltar", 18)}Fotos</button><span class="st">Nova avaliação</span></div>
      <h1 class="h1s" style="margin-bottom:16px">Nova avaliação</h1>
      <div class="g2f"><label class="f">Data<input type="date" id="fnData" value="${esc(n.data)}"></label><label class="f">Peso (kg)<input id="fnPeso" inputmode="decimal" value="${esc(n.peso || '')}" placeholder="opcional"></label></div>
      <div class="slots">${POSES.map(([k, l]) => `<label class="slot${n.prev[k] ? ' has' : ''}"><input type="file" accept="image/*" data-foto="${k}">${n.prev[k] ? `<img src="${esc(n.prev[k])}" alt="${l}">` : `<span class="sil sil-${k}"></span>`}<b>${l}</b><small>${n.prev[k] ? 'toque para trocar' : 'toque para foto'}</small></label>`).join('')}</div>
      <div class="card dicas"><b>Para comparar bem:</b> mesmo lugar e mesma luz, roupa de treino, celular na altura do peito, corpo inteiro no quadro e postura relaxada.</div>
      <label class="f" style="margin-top:12px">Observação<input id="fnObs" value="${esc(n.obs || '')}" placeholder="Ex.: início do cutting"></label>
      <label class="chk-line"><input type="checkbox" id="fnOk"${n.ok ? ' checked' : ''}><span>Autorizo guardar estas fotos para o acompanhamento com meu treinador. Elas ficam privadas e não serão divulgadas sem minha autorização.</span></label>
      <p class="err" id="fnErr"></p>
      <button class="btn pri wide" data-act="fotoSalvar"${n.busy ? ' disabled' : ''}>${n.busy ? 'Enviando fotos…' : 'Salvar avaliação'}</button>`;
  }
  function vFotosTreinador(c, ui) {
    if (c.fotos == null) return '<div class="sk-wrap" aria-busy="true" aria-label="Carregando"><div class="sk sk-card"></div><div class="sk sk-card sk-short"></div></div>';
    if (!c.fotos.length) return '<div class="card empty">O aluno ainda não enviou fotos. Ele faz isso em Evolução > Fotos, no app.</div>';
    return comparador(c.fotos, ui.cmp) + listaAval(c.fotos, false);
  }

  /* ---------- ANAMNESE ---------- */
  const idade = nasc => { if (!nasc) return null; const d = new Date(nasc + 'T12:00:00'), n = new Date(); let a = n.getFullYear() - d.getFullYear(); if (n < new Date(n.getFullYear(), d.getMonth(), d.getDate())) a--; return a >= 0 && a < 120 ? a : null; };
  function valTxt(f, v) {
    if (v == null || v === '' || (Array.isArray(v) && !v.length)) return '';
    if (f[2] === 'multi') return v.join(', ');
    if (f[2] === 'scale') return (f[0] === 'estresse' ? SCALE_E : SCALE)[num(v) - 1] || v;
    if (f[2] === 'date') return dBR(v);
    return String(v);
  }
  function alertas(d) {
    const out = [];
    const sim = PARQ.filter(([k]) => d[k] === 'Sim');
    if (sim.length) out.push(`<b>PAR-Q: ${sim.length === 1 ? '1 resposta “Sim”' : sim.length + ' respostas “Sim”'}.</b> Recomende avaliação e liberação médica antes de intensificar o treino.<ul>${sim.map(([, l]) => `<li>${esc(l)}</li>`).join('')}</ul>`);
    if (d.dores && d.dores.trim()) out.push(`<b>Dor relatada:</b> ${esc(d.dores)}`);
    if (d.lesoes && d.lesoes.trim()) out.push(`<b>Lesões:</b> ${esc(d.lesoes)}`);
    if (d.gestante && /Sim/.test(d.gestante)) out.push(`<b>${esc(d.gestante)}.</b> Ajuste o treino e peça liberação médica.`);
    return out;
  }
  function resumo(row) {
    const d = row.dados || {}; const id = idade(d.nasc), alt = num(d.altura), pe = num(d.peso); const imc = alt && pe ? pe / ((alt / 100) ** 2) : 0;
    const al = alertas(d);
    return `${al.length ? `<div class="card alerta">${al.map(x => `<div>${x}</div>`).join('')}</div>` : `<div class="card ok-card">PAR-Q sem respostas “Sim”.</div>`}
      <div class="card stats s3 kp">${[['Idade', id != null ? id + ' anos' : '—'], ['IMC', imc ? fmt(Math.round(imc * 10) / 10) : '—'], ['Objetivo', d.objetivo || '—']].map(([l, v]) => `<div class="stat"><div class="lb">${l}</div><div class="big" style="font-size:18px">${esc(v)}</div></div>`).join('')}</div>
      ${ANAM.map(s => { const rows = s.f.map(f => [f, valTxt(f, d[f[0]])]).filter(([, v]) => v); if (!rows.length) return ''; return `<div class="sec" style="margin-top:16px"><h2 style="font-size:20px">${esc(s.sec)}</h2></div><div class="card sess-b an-ro" style="padding-top:4px">${rows.map(([f, v]) => `<div class="exr"><span>${esc(f[1])}</span><span>${esc(v)}</span></div>`).join('')}</div>`; }).join('')}`;
  }
  function form(draft, busy) {
    const field = f => {
      const [k, l, t, o] = f, v = draft[k];
      if (t === 'sel') return `<label class="f">${esc(l)}<select data-an="${k}"><option value="">Selecione</option>${o.map(x => `<option${x === v ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select></label>`;
      if (t === 'scale') return `<label class="f">${esc(l)}<select data-an="${k}"><option value="">Selecione</option>${(k === 'estresse' ? SCALE_E : SCALE).map((x, i) => `<option value="${i + 1}"${String(i + 1) === String(v) ? ' selected' : ''}>${x}</option>`).join('')}</select></label>`;
      if (t === 'yn') return `<div class="yn"><p>${esc(l)}</p><div>${['Não', 'Sim'].map(x => `<button type="button" class="${v === x ? 'on' : ''}${x === 'Sim' ? ' s' : ''}" data-act="anYN" data-k="${k}" data-v="${x}">${x}</button>`).join('')}</div></div>`;
      if (t === 'multi') return `<div class="f">${esc(l)}<div class="chips">${o.map(x => `<label class="chip2"><input type="checkbox" data-anm="${k}" value="${esc(x)}"${Array.isArray(v) && v.includes(x) ? ' checked' : ''}><span>${esc(x)}</span></label>`).join('')}</div></div>`;
      if (t === 'area') return `<label class="f">${esc(l)}<textarea data-an="${k}" rows="2" placeholder="${esc(o || '')}">${esc(v || '')}</textarea></label>`;
      return `<label class="f">${esc(l)}<input data-an="${k}" ${t === 'date' ? 'type="date"' : t === 'num' ? 'inputmode="decimal"' : ''} value="${esc(v || '')}" placeholder="${esc(o || '')}"></label>`;
    };
    return `${ANAM.map(s => `<div class="sec" style="margin-top:20px"><h2 style="font-size:20px">${esc(s.sec)}</h2></div>${s.note ? `<p class="note" style="margin:-8px 0 12px">${esc(s.note)}</p>` : ''}<div class="card fields an-f">${s.f.map(field).join('')}</div>`).join('')}
      <label class="chk-line"><input type="checkbox" id="anOk"${draft._ok ? ' checked' : ''}><span>Declaro que as informações acima são verdadeiras.</span></label>
      <p class="err" id="anErr"></p><button class="btn pri wide" data-act="anSalvar"${busy ? ' disabled' : ''}>${busy ? 'Salvando…' : 'Salvar anamnese'}</button>`;
  }
  function versoes(list, sel) {
    if (list.length < 2) return '';
    return `<label class="f" style="margin:8px 0 16px">Versão<select id="anVer">${list.map((r, i) => `<option value="${esc(r.id)}"${r.id === sel ? ' selected' : ''}>${new Date(r.criado_em).toLocaleDateString('pt-BR')}${i === 0 ? ' (atual)' : ''}</option>`).join('')}</select></label>`;
  }
  function vAnamAluno(S, ui) {
    const list = S.anam || [];
    const head = `<button class="voltar" data-act="tab" data-v="perfil"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>Perfil</button><header class="ttl"><img class="mark" src="mark.png" alt="Mantovani Team"><h1>Anamnese</h1></header>`;
    if (S.anamLoading) return head + '<div class="sk-wrap" aria-busy="true" aria-label="Carregando"><div class="sk sk-card"></div><div class="sk sk-card sk-short"></div></div>';
    if (ui.anamEdit || !list.length) return head + `<p class="muted" style="margin:-8px 0 0">Essas informações ajudam seu treinador a montar um treino seguro e certo para você. Leva uns 5 minutos.</p>` + form(ui.anamDraft, ui.anamBusy);
    const cur = list.find(r => r.id === ui.anamVer) || list[0];
    return head + `<p class="muted sm" style="margin:-10px 0 12px">Atualizada em ${new Date(list[0].criado_em).toLocaleDateString('pt-BR')}</p>${versoes(list, cur.id)}<button class="btn ghost wide" data-act="anEditar">Atualizar anamnese</button><div style="height:16px"></div>` + resumo(cur);
  }
  function vAnamTreinador(c, ui) {
    if (c.anam == null) return '<div class="sk-wrap" aria-busy="true" aria-label="Carregando"><div class="sk sk-card"></div><div class="sk sk-card sk-short"></div></div>';
    if (!c.anam.length) return '<div class="card empty">O aluno ainda não preencheu a anamnese. Ela fica no Perfil do app dele.</div>';
    const cur = c.anam.find(r => r.id === ui.anamVer) || c.anam[0];
    return `<p class="muted sm" style="margin:0 0 8px">Preenchida em ${new Date(c.anam[0].criado_em).toLocaleDateString('pt-BR')} · ${c.anam.length} versão(ões)</p>${versoes(c.anam, cur.id)}` + resumo(cur);
  }

  /* ---------- ações ---------- */
  /* comparador deslizante: arrastar em qualquer ponto da foto move a linha */
  let sld = null;
  const moveSld = e => { const r = sld.getBoundingClientRect(), p = Math.min(100, Math.max(0, (e.clientX - r.left) / r.width * 100)); sld.classList.remove('dica'); sld.style.setProperty('--p', p.toFixed(1) + '%'); const i = sld.querySelector('.sld-r'); if (i) i.value = Math.round(p); };
  document.addEventListener('pointerdown', e => { const el = e.target.closest && e.target.closest('.sld'); if (!el) return; sld = el; el.classList.add('arr'); moveSld(e); try { el.setPointerCapture(e.pointerId); } catch (x) { } });
  document.addEventListener('pointermove', e => { if (sld) moveSld(e); });
  const soltaSld = () => { if (sld) sld.classList.remove('arr'); sld = null; };
  document.addEventListener('pointerup', soltaSld); document.addEventListener('pointercancel', soltaSld);
  document.addEventListener('input', e => { const t = e.target; if (t.classList && t.classList.contains('sld-r')) { const el = t.closest('.sld'); el.classList.remove('dica'); el.style.setProperty('--p', t.value + '%'); } });

  const actions = {
    cmpModo: d => { ctx.ui.cmp.modo = d.v; keepRender(); },
    cmpPose: d => { ctx.ui.cmp.pose = d.v; keepRender(); },
    fotoNova: () => { ctx.ui.nova = { data: new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10), peso: '', obs: '', files: {}, prev: {}, ok: false }; render(); scrollTo(0, 0); },
    fotoCancel: () => { const n = ctx.ui.nova; if (n) Object.values(n.prev).forEach(u => URL.revokeObjectURL(u)); ctx.ui.nova = null; render(); },
    fotoSalvar: async () => {
      const n = ctx.ui.nova, S = ctx.S(), al = ctx.aluno(); if (!n || n.busy) return;
      n.data = document.getElementById('fnData').value; n.peso = document.getElementById('fnPeso').value; n.obs = document.getElementById('fnObs').value; n.ok = document.getElementById('fnOk').checked;
      const err = m => { const e = document.getElementById('fnErr'); if (e) e.textContent = m; };
      if (!Object.keys(n.files).length) return err('Adicione pelo menos uma foto.');
      if (!n.ok) return err('Marque a autorização para guardar as fotos.');
      if (!n.data) return err('Informe a data.');
      n.busy = true; keepRender();
      const id = uuid(), fotos = {};
      try {
        for (const [k, f] of Object.entries(n.files)) {
          const blob = await compress(f), path = `${al.id}/${id}/${k}-${Date.now()}.jpg`;
          await ok(sb.storage.from('fotos').upload(path, blob, { contentType: 'image/jpeg', upsert: false }));
          fotos[k] = path;
        }
        await ok(sb.from('avaliacoes_fotos').insert({ id, aluno_id: al.id, data: n.data, peso: n.peso ? num(n.peso) : null, obs: n.obs.trim(), fotos, consentimento: true }));
        Object.values(n.prev).forEach(u => URL.revokeObjectURL(u)); ctx.ui.nova = null;
        S.fotos = await loadFotos(al.id); toast('Avaliação salva.'); render(); scrollTo(0, 0);
      } catch (e) {
        n.busy = false; keepRender(); err('Não consegui enviar: ' + ((e && e.message) || e) + '. Confira a internet e tente de novo.');
        const enviados = Object.values(fotos); if (enviados.length) sb.storage.from('fotos').remove(enviados).catch(() => { });
      }
    },
    fotoDel: d => sheet(`<h2>Excluir avaliação?</h2><p class="muted">As fotos desta data serão apagadas definitivamente.</p><div class="stack"><button class="btn danger" data-act="fotoDelOk" data-id="${esc(d.id)}">Excluir</button><button class="btn ghost" data-act="close">Cancelar</button></div>`),
    fotoDelOk: async d => {
      const S = ctx.S(), a = (S.fotos || []).find(x => x.id === d.id); if (!a) return closeSheet();
      try { await ok(sb.from('avaliacoes_fotos').delete().eq('id', a.id)); const paths = Object.values(a.fotos || {}); if (paths.length) await sb.storage.from('fotos').remove(paths); S.fotos = S.fotos.filter(x => x.id !== a.id); closeSheet(); render(); toast('Avaliação excluída.'); }
      catch (e) { toast('Algo falhou: ' + ((e && e.message) || e)); }
    },
    anYN: d => { ctx.ui.anamDraft[d.k] = d.v; document.querySelectorAll(`[data-act="anYN"][data-k="${d.k}"]`).forEach(b => b.classList.toggle('on', b.dataset.v === d.v)); },
    anEditar: () => { const S = ctx.S(); ctx.ui.anamDraft = JSON.parse(JSON.stringify((S.anam && S.anam[0] && S.anam[0].dados) || {})); delete ctx.ui.anamDraft._ok; ctx.ui.anamEdit = true; render(); scrollTo(0, 0); },
    anSalvar: async () => {
      const S = ctx.S(), al = ctx.aluno(), dr = ctx.ui.anamDraft; const err = m => { const e = document.getElementById('anErr'); if (e) e.textContent = m; };
      if (!document.getElementById('anOk').checked) return err('Marque a declaração para salvar.');
      if (!dr.objetivo) return err('Escolha o objetivo principal.');
      const faltam = PARQ.filter(([k]) => !dr[k]).length; if (faltam) return err(faltam === 1 ? 'Falta responder 1 pergunta do PAR-Q.' : `Faltam ${faltam} perguntas do PAR-Q para responder.`);
      ctx.ui.anamBusy = true; keepRender();
      try {
        const dados = { ...dr }; delete dados._ok;
        await ok(sb.from('anamneses').insert({ aluno_id: al.id, dados }));
        S.anam = await loadAnam(al.id); ctx.ui.anamEdit = false; ctx.ui.anamVer = null; toast('Anamnese salva. Seu treinador já pode ver.');
        render(); scrollTo(0, 0);
      } catch (e) { err('Não consegui salvar: ' + ((e && e.message) || e)); }
      ctx.ui.anamBusy = false; keepRender();
    }
  };

  function onInput(t) {
    const d = t.dataset, dr = ctx.ui.anamDraft;
    if (d.an != null && dr) { dr[d.an] = t.value; return true; }
    if (d.anm != null && dr) { const arr = Array.isArray(dr[d.anm]) ? dr[d.anm] : []; dr[d.anm] = t.checked ? [...new Set([...arr, t.value])] : arr.filter(x => x !== t.value); return true; }
    if (t.id === 'anOk' && dr) { dr._ok = t.checked; return true; }
    if (['fnData', 'fnPeso', 'fnObs'].includes(t.id) && ctx.ui.nova) { ctx.ui.nova[{ fnData: 'data', fnPeso: 'peso', fnObs: 'obs' }[t.id]] = t.value; return true; }
    if (t.id === 'fnOk' && ctx.ui.nova) { ctx.ui.nova.ok = t.checked; return true; }
    return false;
  }
  function onChange(t) {
    if (t.dataset && t.dataset.foto && t.files && t.files[0] && ctx.ui.nova) {
      const n = ctx.ui.nova, k = t.dataset.foto; if (n.prev[k]) URL.revokeObjectURL(n.prev[k]);
      n.files[k] = t.files[0]; n.prev[k] = URL.createObjectURL(t.files[0]); keepRender(); return true;
    }
    if (t.id === 'cmpA' || t.id === 'cmpD') { ctx.ui.cmp[t.id === 'cmpA' ? 'antes' : 'depois'] = t.value; keepRender(); return true; }
    if (t.id === 'anVer') { ctx.ui.anamVer = t.value; keepRender(); return true; }
    return false;
  }

  return { hydrate, loadFotos, loadAnam, vFotosAluno, vFotosTreinador, vAnamAluno, vAnamTreinador, actions, onInput, onChange };
}

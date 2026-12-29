// Avaliação física: perimetria (circunferências) e adipometria (dobras cutâneas)
import { I } from './icones.js';
export const PERI = [
  ['pescoco', 'Pescoço'], ['ombro', 'Ombros'], ['torax', 'Tórax'], ['cintura', 'Cintura'], ['abdome', 'Abdome'], ['quadril', 'Quadril'],
  ['braco_d', 'Braço relaxado D'], ['braco_e', 'Braço relaxado E'], ['bracoc_d', 'Braço contraído D'], ['bracoc_e', 'Braço contraído E'],
  ['antebraco_d', 'Antebraço D'], ['antebraco_e', 'Antebraço E'], ['coxa_d', 'Coxa D'], ['coxa_e', 'Coxa E'], ['pant_d', 'Panturrilha D'], ['pant_e', 'Panturrilha E']
];
export const DOBRAS = [['peitoral', 'Peitoral'], ['axilar', 'Axilar média'], ['triceps', 'Tríceps'], ['subescapular', 'Subescapular'], ['abdominal', 'Abdominal'], ['suprailiaca', 'Suprailíaca'], ['coxa', 'Coxa']];
const PROT = {
  jp7: { nome: 'Jackson & Pollock, 7 dobras', sitios: () => DOBRAS.map(d => d[0]) },
  jp3: { nome: 'Jackson & Pollock, 3 dobras', sitios: s => s === 'M' ? ['peitoral', 'abdominal', 'coxa'] : ['triceps', 'suprailiaca', 'coxa'] }
};

export function makeMedidas(ctx) {
  const { esc, num, fmt, sb, ok, toast, sheet, closeSheet, keepRender, render } = ctx;
  const dBR = d => { if (!d) return ''; const [y, m, dd] = String(d).slice(0, 10).split('-'); return `${dd}/${m}/${y}`; };
  const hoje = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const n1 = v => fmt(Math.round(v * 10) / 10);
  const val = v => { const x = num(v); return x > 0 ? x : null; };
  const SK = '<div class="sk-wrap" aria-busy="true" aria-label="Carregando"><div class="sk sk-card"></div><div class="sk sk-card sk-short"></div></div>';

  async function load(alunoId) { return await ok(sb.from('avaliacoes_medidas').select('*').eq('aluno_id', alunoId).order('data', { ascending: false }).order('criado_em', { ascending: false }).limit(100)) || []; }

  /* ---------- cálculos ---------- */
  function calc(m) {
    const r = {}, p = m.perimetria || {}, d = m.dobras || {}, peso = val(m.peso), alt = val(m.altura), idade = val(m.idade);
    if (peso && alt) r.imc = peso / ((alt / 100) ** 2);
    if (val(p.cintura) && val(p.quadril)) r.rcq = val(p.cintura) / val(p.quadril);
    if (val(p.cintura) && alt) r.rce = val(p.cintura) / alt;
    const pr = PROT[m.protocolo];
    if (pr && (m.sexo === 'M' || m.sexo === 'F')) {
      const sit = pr.sitios(m.sexo), vs = sit.map(k => val(d[k]));
      if (vs.every(x => x != null)) {
        const S = vs.reduce((a, b) => a + b, 0); r.soma = S;
        if (idade) {
          let D;
          if (m.protocolo === 'jp7') D = m.sexo === 'M' ? 1.112 - 0.00043499 * S + 0.00000055 * S * S - 0.00028826 * idade : 1.097 - 0.00046971 * S + 0.00000056 * S * S - 0.00012828 * idade;
          else D = m.sexo === 'M' ? 1.10938 - 0.0008267 * S + 0.0000016 * S * S - 0.0002574 * idade : 1.0994921 - 0.0009929 * S + 0.0000023 * S * S - 0.0001392 * idade;
          const g = 495 / D - 450; // Siri
          if (g > 0 && g < 70) { r.dens = D; r.gord = g; if (peso) { r.mg = peso * g / 100; r.mm = peso - r.mg; } }
        }
      } else r.faltam = sit.filter((k, i) => vs[i] == null).map(k => (DOBRAS.find(x => x[0] === k) || [k, k])[1]);
    }
    return r;
  }
  function resCard(m) {
    const r = calc(m), it = [
      ['% de gordura', r.gord != null ? n1(r.gord) + '<small>%</small>' : '—'],
      ['Massa magra', r.mm != null ? n1(r.mm) + '<small>kg</small>' : '—'],
      ['Massa gorda', r.mg != null ? n1(r.mg) + '<small>kg</small>' : '—'],
      ['Soma das dobras', r.soma != null ? n1(r.soma) + '<small>mm</small>' : '—'],
      ['Cintura / quadril', r.rcq != null ? fmt(Math.round(r.rcq * 100) / 100) : '—'],
      ['IMC', r.imc != null ? n1(r.imc) : '—']
    ];
    let aviso = '';
    if (r.faltam && r.faltam.length) aviso = `Para calcular o % de gordura, preencha: ${esc(r.faltam.join(', '))}.`;
    else if (PROT[m.protocolo] && r.soma != null && !val(m.idade)) aviso = 'Informe a idade para calcular o % de gordura.';
    else if (PROT[m.protocolo] && m.sexo !== 'M' && m.sexo !== 'F') aviso = 'Escolha o sexo para calcular o % de gordura.';
    return `<div class="card stats md-res">${it.map(([l, v]) => `<div class="stat"><div class="lb">${l}</div><div class="big">${v}</div></div>`).join('')}</div>${aviso ? `<p class="note">${aviso}</p>` : ''}`;
  }

  /* ---------- comparação ---------- */
  function linhas(A, D) {
    const ra = calc(A), rd = calc(D), out = [];
    const add = (l, a, d, u, casas = 1, menorMelhor = false) => { if (a == null && d == null) return; out.push({ l, a, d, u, casas, menorMelhor }); };
    add('Peso', val(A.peso), val(D.peso), 'kg');
    add('% de gordura', ra.gord, rd.gord, '%', 1, true);
    add('Massa magra', ra.mm, rd.mm, 'kg');
    add('Massa gorda', ra.mg, rd.mg, 'kg', 1, true);
    add('Soma das dobras', ra.soma, rd.soma, 'mm', 1, true);
    PERI.forEach(([k, l]) => add(l, val((A.perimetria || {})[k]), val((D.perimetria || {})[k]), 'cm'));
    DOBRAS.forEach(([k, l]) => add('Dobra ' + l.toLowerCase(), val((A.dobras || {})[k]), val((D.dobras || {})[k]), 'mm', 1, true));
    return out;
  }
  const f = (v, c) => v == null ? '—' : fmt(Math.round(v * 10 ** c) / 10 ** c);
  function comparar(list, st) {
    if (list.length < 2) return `<div class="card note-card">Quando houver uma segunda avaliação, a comparação entre as datas aparece aqui.</div>`;
    const ids = list.map(a => a.id);
    if (!ids.includes(st.mA)) st.mA = list[list.length - 1].id;
    if (!ids.includes(st.mD)) st.mD = list[0].id;
    const A = list.find(a => a.id === st.mA), D = list.find(a => a.id === st.mD);
    const opt = sel => list.map(a => `<option value="${esc(a.id)}"${a.id === sel ? ' selected' : ''}>${esc(dBR(a.data))}</option>`).join('');
    const dias = Math.round((Date.parse(D.data) - Date.parse(A.data)) / 864e5);
    const rows = linhas(A, D).map(x => {
      let dif = '', cls = '';
      if (x.a != null && x.d != null) { const v = x.d - x.a, r = Math.round(v * 10) / 10; dif = (r > 0 ? '+' : '') + f(r, 1); if (r !== 0 && x.menorMelhor) cls = r < 0 ? ' bom' : ' ruim'; }
      return `<tr><th scope="row">${esc(x.l)} <small>${x.u}</small></th><td>${f(x.a, x.casas)}</td><td>${f(x.d, x.casas)}</td><td class="df${cls}">${dif || '—'}</td></tr>`;
    }).join('');
    return `<div class="sec"><h2>Comparar avaliações</h2></div><div class="card cmp">
      <div class="cmp-sel"><label class="f">Antes<select id="mdA">${opt(st.mA)}</select></label><label class="f">Depois<select id="mdD">${opt(st.mD)}</select></label></div>
      <p class="muted sm" style="margin:8px 0 12px">${dias >= 0 ? dias + ' dias entre as avaliações' : 'A avaliação de “antes” é mais recente que a de “depois”'}</p>
      <div class="md-tw"><table class="md-t"><thead><tr><th scope="col">Medida</th><th scope="col">Antes</th><th scope="col">Depois</th><th scope="col">Dif.</th></tr></thead><tbody>${rows}</tbody></table></div>
    </div>`;
  }
  function detalhe(m) {
    const p = m.perimetria || {}, d = m.dobras || {};
    const pr = PERI.filter(([k]) => val(p[k]) != null), dr = DOBRAS.filter(([k]) => val(d[k]) != null);
    const grid = (arr, src, u) => `<div class="md-kv">${arr.map(([k, l]) => `<div><span>${esc(l)}</span><b>${f(val(src[k]), 1)} ${u}</b></div>`).join('')}</div>`;
    return `${pr.length ? `<h4 class="md-h4">Perimetria</h4>${grid(pr, p, 'cm')}` : ''}${dr.length ? `<h4 class="md-h4">Dobras cutâneas${PROT[m.protocolo] ? ' · ' + esc(PROT[m.protocolo].nome) : ''}</h4>${grid(dr, d, 'mm')}` : ''}${m.obs ? `<p class="muted sm" style="margin:12px 0 0">${esc(m.obs)}</p>` : ''}`;
  }
  function lista(list, podeEditar, st) {
    return `<div class="sec" style="margin-top:24px"><h2>Avaliações</h2></div><div class="list">${list.map(m => {
      const r = calc(m), aberto = st.mOpen === m.id;
      const resumo = [val(m.peso) ? n1(val(m.peso)) + ' kg' : '', r.gord != null ? n1(r.gord) + '% de gordura' : '', r.mm != null ? n1(r.mm) + ' kg de massa magra' : ''].filter(Boolean).join(' · ') || 'Só medidas';
      return `<div class="card aval"><div class="aval-h"><button class="md-tg" data-act="mdOpen" data-id="${esc(m.id)}" aria-expanded="${aberto}"><h3>${esc(dBR(m.data))}</h3><div class="muted sm">${esc(resumo)}</div></button>${podeEditar ? `<div class="md-ac"><button class="btn ghost small" data-act="mdEdit" data-id="${esc(m.id)}">Editar</button><button class="icon" data-act="mdDel" data-id="${esc(m.id)}" aria-label="Excluir avaliação">${I("excluir", 18)}</button></div>` : ''}</div>${aberto ? resCard(m) + detalhe(m) : ''}</div>`;
    }).join('')}</div>`;
  }

  /* ---------- formulário (treinador) ---------- */
  function form(n) {
    const pr = PROT[n.protocolo], sit = pr ? (n.protocolo === 'jp3' && n.sexo !== 'M' && n.sexo !== 'F' ? [] : pr.sitios(n.sexo)) : [];
    const campo = (grp, k, l, u) => `<label class="f">${esc(l)} <small class="muted">${u}</small><input data-md="${grp}" data-k="${k}" inputmode="decimal" value="${esc(n[grp][k] != null ? String(n[grp][k]) : '')}"></label>`;
    return `<div class="savebar"><button class="voltar" data-act="mdCancel">${I("voltar", 18)}Medidas</button><span class="st">${n.id ? 'Editar avaliação' : 'Nova avaliação'}</span></div>
      <h1 class="h1s" style="margin-bottom:16px">${n.id ? 'Editar avaliação física' : 'Nova avaliação física'}</h1>
      <div class="card fields">
        <div class="g2f"><label class="f">Data<input type="date" data-mb="data" value="${esc(n.data)}"></label><label class="f">Sexo<select data-mb="sexo"><option value="">Selecione</option><option value="F"${n.sexo === 'F' ? ' selected' : ''}>Feminino</option><option value="M"${n.sexo === 'M' ? ' selected' : ''}>Masculino</option></select></label></div>
        <div class="g3f"><label class="f">Idade<input data-mb="idade" inputmode="numeric" value="${esc(n.idade || '')}"></label><label class="f">Peso (kg)<input data-mb="peso" inputmode="decimal" value="${esc(n.peso || '')}"></label><label class="f">Altura (cm)<input data-mb="altura" inputmode="decimal" value="${esc(n.altura || '')}"></label></div>
      </div>
      <div class="sec" style="margin-top:20px"><h2 style="font-size:20px">Perimetria</h2></div>
      <p class="note" style="margin:-8px 0 12px">Em centímetros. Preencha só o que você mediu.</p>
      <div class="card fields md-g">${PERI.map(([k, l]) => campo('perimetria', k, l, 'cm')).join('')}</div>
      <div class="sec" style="margin-top:20px"><h2 style="font-size:20px">Adipometria</h2></div>
      <label class="f">Protocolo<select data-mb="protocolo"><option value="jp7"${n.protocolo === 'jp7' ? ' selected' : ''}>Jackson & Pollock, 7 dobras</option><option value="jp3"${n.protocolo === 'jp3' ? ' selected' : ''}>Jackson & Pollock, 3 dobras</option><option value=""${!n.protocolo ? ' selected' : ''}>Sem adipometria</option></select></label>
      ${pr ? (sit.length ? `<p class="note" style="margin:4px 0 12px">Em milímetros, lado direito do corpo. O % de gordura usa a densidade corporal do protocolo e a equação de Siri.</p><div class="card fields md-g">${sit.map(k => campo('dobras', k, (DOBRAS.find(x => x[0] === k) || [k, k])[1], 'mm')).join('')}</div>` : `<p class="note">Escolha o sexo para ver as dobras deste protocolo.</p>`) : ''}
      <div class="sec" style="margin-top:20px"><h2 style="font-size:20px">Resultado</h2></div>
      <div id="mdRes">${resCard(n)}</div>
      <label class="f" style="margin-top:12px">Observação<input data-mb="obs" value="${esc(n.obs || '')}" placeholder="Ex.: avaliação em jejum, pela manhã"></label>
      <p class="err" id="mdErr"></p>
      <button class="btn pri wide" data-act="mdSalvar"${n.busy ? ' disabled' : ''}>${n.busy ? 'Salvando…' : 'Salvar avaliação'}</button>`;
  }

  /* ---------- telas ---------- */
  function vTreinador(c, ui) {
    if (ui.md) return form(ui.md);
    if (c.medidas == null) return SK;
    const list = c.medidas;
    return `<button class="btn pri wide" data-act="mdNova">Nova avaliação física</button><div style="height:16px"></div>
      ${list.length ? `<div class="sec"><h2>Última avaliação · ${esc(dBR(list[0].data))}</h2></div>${resCard(list[0])}` + comparar(list, ui.cmp) + lista(list, true, ui.cmp) : '<div class="card empty">Nenhuma avaliação física ainda. Registre perimetria e dobras cutâneas para acompanhar a composição corporal do aluno.</div>'}`;
  }
  function vAluno(S, ui) {
    if (S.medidasLoading || S.medidas === undefined) return SK;
    const list = S.medidas || [];
    if (!list.length) return '<div class="card empty">Seu treinador ainda não registrou uma avaliação física. Quando ele registrar suas medidas e dobras cutâneas, os resultados aparecem aqui.</div>';
    return `<div class="sec"><h2>Última avaliação · ${esc(dBR(list[0].data))}</h2></div>${resCard(list[0])}` + comparar(list, ui.cmp) + lista(list, false, ui.cmp);
  }

  /* ---------- ações ---------- */
  function prefill(c) {
    const last = (c.medidas || [])[0], an = (c.anam || [])[0], d = (an && an.dados) || {};
    let idade = '';
    if (d.nasc) { const b = new Date(d.nasc + 'T12:00:00'), t = new Date(); let a = t.getFullYear() - b.getFullYear(); if (t < new Date(t.getFullYear(), b.getMonth(), b.getDate())) a--; if (a > 4 && a < 111) idade = String(a); }
    if (!idade && last && last.idade) idade = String(last.idade);
    const sexo = last && last.sexo ? last.sexo : d.sexo === 'Feminino' ? 'F' : d.sexo === 'Masculino' ? 'M' : '';
    const altura = last && last.altura ? String(last.altura).replace('.', ',') : d.altura || '';
    return { id: null, data: hoje(), sexo, idade, peso: '', altura, protocolo: last ? (last.protocolo || '') : 'jp7', perimetria: {}, dobras: {}, obs: '' };
  }
  const T = () => ctx.cur();
  const actions = {
    mdNova: async () => {
      const c = T(); if (!c) return;
      if (c.anam == null && ctx.loadAnam) { try { c.anam = await ctx.loadAnam(c.aluno.id); } catch (e) { } }
      ctx.ui.md = prefill(c); render(); scrollTo(0, 0);
    },
    mdEdit: d => {
      const c = T(), m = c && (c.medidas || []).find(x => x.id === d.id); if (!m) return;
      ctx.ui.md = { id: m.id, data: String(m.data).slice(0, 10), sexo: m.sexo || '', idade: m.idade != null ? String(m.idade) : '', peso: m.peso != null ? String(m.peso).replace('.', ',') : '', altura: m.altura != null ? String(m.altura).replace('.', ',') : '', protocolo: m.protocolo || '', perimetria: { ...(m.perimetria || {}) }, dobras: { ...(m.dobras || {}) }, obs: m.obs || '' };
      render(); scrollTo(0, 0);
    },
    mdCancel: () => { ctx.ui.md = null; render(); scrollTo(0, 0); },
    mdOpen: d => { ctx.ui.cmp.mOpen = ctx.ui.cmp.mOpen === d.id ? null : d.id; keepRender(); },
    mdSalvar: async () => {
      const n = ctx.ui.md, c = T(); if (!n || n.busy || !c) return;
      const err = m => { const e = document.getElementById('mdErr'); if (e) e.textContent = m; };
      if (!n.data) return err('Informe a data.');
      const limpa = o => { const r = {}; Object.entries(o).forEach(([k, v]) => { const x = val(v); if (x != null && x < 400) r[k] = x; }); return r; };
      const perimetria = limpa(n.perimetria), sit = PROT[n.protocolo] ? PROT[n.protocolo].sitios(n.sexo) : [];
      const dobras = {}; Object.entries(limpa(n.dobras)).forEach(([k, v]) => { if (sit.includes(k)) dobras[k] = v; });
      const idade = val(n.idade), peso = val(n.peso), altura = val(n.altura);
      if (!Object.keys(perimetria).length && !Object.keys(dobras).length && !peso) return err('Preencha pelo menos uma medida.');
      if (idade != null && (idade < 5 || idade > 110)) return err('Confira a idade.');
      if (altura != null && (altura < 60 || altura > 250)) return err('A altura vai em centímetros, por exemplo 175.');
      if (peso != null && peso > 350) return err('Confira o peso.');
      const row = { aluno_id: c.aluno.id, data: n.data, sexo: n.sexo || null, idade: idade != null ? Math.round(idade) : null, peso, altura, perimetria, dobras, protocolo: Object.keys(dobras).length ? n.protocolo : null, obs: (n.obs || '').trim() };
      n.busy = true; keepRender();
      try {
        if (n.id) await ok(sb.from('avaliacoes_medidas').update(row).eq('id', n.id));
        else await ok(sb.from('avaliacoes_medidas').insert(row));
        c.medidas = await load(c.aluno.id); ctx.ui.md = null; ctx.ui.cmp.mD = null; render(); scrollTo(0, 0); toast('Avaliação salva. O aluno já vê os resultados no app.');
      } catch (e) { n.busy = false; keepRender(); err('Não consegui salvar: ' + ((e && e.message) || e)); }
    },
    mdDel: d => sheet(`<h2>Excluir avaliação?</h2><p class="muted">As medidas desta data serão apagadas definitivamente.</p><div class="stack"><button class="btn danger" data-act="mdDelOk" data-id="${esc(d.id)}">Excluir</button><button class="btn ghost" data-act="close">Cancelar</button></div>`),
    mdDelOk: async d => {
      const c = T(); if (!c) return closeSheet();
      try { await ok(sb.from('avaliacoes_medidas').delete().eq('id', d.id)); c.medidas = (c.medidas || []).filter(x => x.id !== d.id); closeSheet(); render(); toast('Avaliação excluída.'); }
      catch (e) { toast('Algo falhou: ' + ((e && e.message) || e)); }
    }
  };

  function onInput(t) {
    const n = ctx.ui.md, d = t.dataset; if (!n) return false;
    if (d.md) { n[d.md][d.k] = t.value; const r = document.getElementById('mdRes'); if (r) r.innerHTML = resCard(n); return true; }
    if (d.mb && ['data', 'idade', 'peso', 'altura', 'obs'].includes(d.mb)) { n[d.mb] = t.value; const r = document.getElementById('mdRes'); if (r) r.innerHTML = resCard(n); return true; }
    return false;
  }
  function onChange(t) {
    const d = t.dataset;
    if (ctx.ui.md && (d.mb === 'sexo' || d.mb === 'protocolo')) { ctx.ui.md[d.mb] = t.value; keepRender(); return true; }
    if (t.id === 'mdA' || t.id === 'mdD') { ctx.ui.cmp[t.id === 'mdA' ? 'mA' : 'mD'] = t.value; keepRender(); return true; }
    return false;
  }

  return { load, vTreinador, vAluno, actions, onInput, onChange, calc };
}

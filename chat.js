// Dúvidas: chat aluno <-> treinador (texto, foto, vídeo) com avisos de mensagem nova
import { I } from './icones.js';
const MAX_VIDEO = 50 * 1024 * 1024;
const TOPICOS = ['Dúvida de execução', 'Dúvida sobre o treino', 'Senti dor ou desconforto', 'Carga ou repetições'];

export function makeChat(ctx) {
  const { esc, sb, ok, toast, sheet, closeSheet, uuid, ui } = ctx;
  const C = { msgs: {}, unread: {}, unreadAluno: 0, last: {}, channel: null, poll: null, sending: false };
  const urlCache = {};

  const role = () => ctx.role();
  const meuAluno = () => ctx.aluno();
  const fmtHora = t => new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const dia = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); const h = new Date(); h.setHours(0, 0, 0, 0); const n = Math.round((h - d) / 864e5); return n === 0 ? 'Hoje' : n === 1 ? 'Ontem' : d.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' }); };
  const preview = m => m.midia_tipo === 'video' ? 'Vídeo' + (m.texto ? ' · ' + m.texto : '') : m.midia_tipo === 'imagem' ? 'Foto' + (m.texto ? ' · ' + m.texto : '') : m.texto;

  /* ---------- dados ---------- */
  async function loadConversa(alunoId) {
    const rows = await ok(sb.from('mensagens').select('*').eq('aluno_id', alunoId).order('criado_em', { ascending: true }).limit(500)) || [];
    C.msgs[alunoId] = rows; return rows;
  }
  async function refreshUnread() {
    try {
      if (role() === 'treinador') {
        const rows = await ok(sb.from('mensagens').select('aluno_id,autor,texto,midia_tipo,criado_em,lida_treinador').order('criado_em', { ascending: false }).limit(1000)) || [];
        const un = {}, last = {};
        rows.forEach(m => { if (!last[m.aluno_id]) last[m.aluno_id] = m; if (m.autor === 'aluno' && !m.lida_treinador) un[m.aluno_id] = (un[m.aluno_id] || 0) + 1; });
        C.unread = un; C.last = last;
      } else if (role() === 'aluno' && meuAluno()) {
        const rows = await ok(sb.from('mensagens').select('id').eq('aluno_id', meuAluno().id).eq('autor', 'treinador').eq('lida_aluno', false)) || [];
        C.unreadAluno = rows.length;
      }
    } catch (e) { }
    paintBadges();
  }
  const totalUnread = () => role() === 'treinador' ? Object.values(C.unread).reduce((a, b) => a + b, 0) : C.unreadAluno;
  function paintBadges() {
    const n = totalUnread();
    document.querySelectorAll('[data-badge]').forEach(el => { const k = el.dataset.badge; const v = k === 'total' ? n : (C.unread[k] || 0); el.textContent = v > 9 ? '9+' : String(v); el.hidden = !v; });
    try { document.title = (n ? `(${n}) ` : '') + 'Mantovani Team · Treino'; if (navigator.setAppBadge) n ? navigator.setAppBadge(n).catch(() => { }) : navigator.clearAppBadge().catch(() => { }); } catch (e) { }
  }
  async function marcarLidas(alunoId) {
    try { await ok(sb.rpc('marcar_lidas', { p_aluno: alunoId })); } catch (e) { }
    if (role() === 'treinador') { delete C.unread[alunoId]; (C.msgs[alunoId] || []).forEach(m => { if (m.autor === 'aluno') m.lida_treinador = true; }); }
    else { C.unreadAluno = 0; (C.msgs[alunoId] || []).forEach(m => { if (m.autor === 'treinador') m.lida_aluno = true; }); }
    paintBadges();
  }

  /* ---------- tempo real + reserva ---------- */
  function start() {
    syncPush();
    stop(); refreshUnread();
    try {
      C.channel = sb.channel('mensagens-' + Math.random().toString(36).slice(2))
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'mensagens' }, p => onNova(p.new))
        .subscribe();
    } catch (e) { C.channel = null; }
    C.poll = setInterval(() => { if (document.visibilityState === 'visible') { refreshUnread(); const a = abertaId(); if (a) sync(a); } }, 25000);
    document.addEventListener('visibilitychange', onVis);
  }
  function stop() {
    if (C.channel) { try { sb.removeChannel(C.channel); } catch (e) { } C.channel = null; }
    if (C.poll) { clearInterval(C.poll); C.poll = null; }
    document.removeEventListener('visibilitychange', onVis);
    C.msgs = {}; C.unread = {}; C.unreadAluno = 0; C.last = {};
  }
  function onVis() { if (document.visibilityState === 'visible') { refreshUnread(); const a = abertaId(); if (a) sync(a); } }
  const abertaId = () => role() === 'aluno' ? (ui.view === 'duvidas' && meuAluno() ? meuAluno().id : null) : (ui.view === 'chat' ? ui.chatAluno : null);
  async function sync(alunoId) {
    const antes = (C.msgs[alunoId] || []).length;
    try { await loadConversa(alunoId); } catch (e) { return; }
    if ((C.msgs[alunoId] || []).length !== antes) { await marcarLidas(alunoId); ctx.rerenderChat(); }
  }
  function onNova(m) {
    if (!m || !m.aluno_id) return;
    const lista = C.msgs[m.aluno_id];
    if (lista && !lista.some(x => x.id === m.id)) lista.push(m);
    C.last[m.aluno_id] = m;
    const minha = (role() === 'treinador' && m.autor === 'treinador') || (role() === 'aluno' && m.autor === 'aluno');
    if (minha) return;
    if (abertaId() === m.aluno_id && document.visibilityState === 'visible') { marcarLidas(m.aluno_id); ctx.rerenderChat(); return; }
    if (role() === 'treinador') { C.unread[m.aluno_id] = (C.unread[m.aluno_id] || 0) + 1; const nome = ctx.nomeAluno(m.aluno_id) || 'Aluno'; avisar(`Nova dúvida de ${nome}`, preview(m)); }
    else { C.unreadAluno++; avisar('Seu treinador respondeu', preview(m)); }
    paintBadges(); if (['alunos', 'inbox', 'aluno'].includes(ui.view)) ctx.rerenderChat();
  }
  function avisar(titulo, corpo) {
    toast(titulo + (corpo ? ': ' + corpo.slice(0, 60) : ''));
    try { if (navigator.vibrate) navigator.vibrate(80); } catch (e) { }
    try { if (pushEstado() !== 'ativo' && document.visibilityState !== 'visible' && 'Notification' in window && Notification.permission === 'granted') new Notification(titulo, { body: corpo || '', icon: 'icon-192.png', tag: 'duvidas' }); } catch (e) { }
  }
  /* ---------- notificações push (chegam com o app fechado) ---------- */
  const VAPID = 'BNyUYr5J0x30DRT6RgggBQRqfIGkktHTB7iZ1doYCnXHgIiKxWrtURlyELZULXc-uP9GBK4L-dsVYSEc-yL2CC8';
  const PK = () => 'mt:push:' + (ctx.uid() || 'x');
  const pushOk = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
  const instalado = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  const b64u = s => { const p = '='.repeat((4 - s.length % 4) % 4), b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, c => c.charCodeAt(0)); };
  function pushEstado() {
    if (!pushOk()) return isIOS() && !instalado() ? 'instalar' : 'sem';
    if (Notification.permission === 'denied') return 'negado';
    return Notification.permission === 'granted' && localStorage.getItem(PK()) ? 'ativo' : 'pedir';
  }
  async function inscrever() {
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(VAPID) });
    const j = sub.toJSON();
    await ok(sb.rpc('salvar_push', { p_endpoint: j.endpoint, p_sub: j }));
    localStorage.setItem(PK(), '1');
  }
  async function pedirNotificacao() {
    try {
      const st = pushEstado();
      if (st === 'instalar') return sheet(`<h2>Notificações no iPhone</h2><p class="muted">O iPhone só envia notificações para apps adicionados à Tela de Início.</p><ol class="muted sm" style="line-height:24px;padding-left:20px"><li>Abra este endereço no <b>Safari</b></li><li>Toque em <b>Compartilhar</b> e depois em <b>Adicionar à Tela de Início</b></li><li>Abra o app pelo ícone e toque em <b>Ativar</b> nas notificações</li></ol><div class="stack"><button class="btn pri" data-act="close">Entendi</button></div>`);
      if (st === 'sem') return toast('Este navegador não recebe notificações. Os avisos aparecem dentro do app.');
      const r = await Notification.requestPermission();
      if (r !== 'granted') { toast('Notificações não autorizadas. Dá para liberar depois nos ajustes do aparelho.'); return ctx.rerenderChat(); }
      await inscrever();
      toast('Notificações ativadas neste aparelho.');
      ctx.rerenderChat();
    } catch (e) { toast('Não foi possível ativar as notificações: ' + ((e && e.message) || e)); }
  }
  async function syncPush() { try { if (pushOk() && Notification.permission === 'granted' && localStorage.getItem(PK())) await inscrever(); } catch (e) { } }
  function cartaoPush() {
    const st = pushEstado();
    if (st === 'ativo' || st === 'sem') return '';
    if (st === 'negado') return `<div class="card avisos"><div><h3 aria-level="2">Notificações bloqueadas</h3><p class="muted sm">Para receber avisos de mensagem, libere as notificações deste app nos ajustes do aparelho.</p></div></div>`;
    const quem = role() === 'treinador' ? 'quando um aluno mandar dúvida' : 'quando o treinador responder';
    return `<div class="card avisos now"><div><h3 aria-level="2">Notificações no celular</h3><p class="muted sm">Receba um aviso ${quem}, mesmo com o app fechado.</p></div><button class="btn pri small" data-act="chatNotif">Ativar</button></div>`;
  }

  /* ---------- mídia privada ---------- */
  async function hydrate() {
    const els = [...document.querySelectorAll('[data-cpath]')].filter(el => !el.getAttribute('src'));
    const need = [...new Set(els.map(e => e.dataset.cpath).filter(p => p && !urlCache[p]))];
    if (need.length) { try { const { data } = await sb.storage.from('chat').createSignedUrls(need, 3600); (data || []).forEach(d => { if (d && d.signedUrl) urlCache[d.path] = d.signedUrl; }); } catch (e) { } }
    els.forEach(el => { const u = urlCache[el.dataset.cpath]; if (u) el.src = u; else el.closest('.bm')?.classList.add('err'); });
  }
  async function compress(file) {
    try {
      const bmp = await createImageBitmap(file); const max = 1600, sc = Math.min(1, max / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas'); c.width = Math.round(bmp.width * sc); c.height = Math.round(bmp.height * sc);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      return await new Promise(r => c.toBlob(b => r(b || file), 'image/jpeg', 0.85));
    } catch (e) { return file; }
  }

  /* ---------- telas ---------- */
  function bolhas(lista, eu) {
    if (!lista.length) return '';
    let out = '', dAnt = '';
    lista.forEach(m => {
      const d = dia(m.criado_em); if (d !== dAnt) { out += `<div class="cd">${esc(d)}</div>`; dAnt = d; }
      const mine = m.autor === eu, quem = m.autor === 'treinador' ? 'Treinador' : (ctx.nomeAluno(m.aluno_id) || 'Aluno').split(' ')[0];
      const midia = m.midia ? `<div class="bm">${m.midia_tipo === 'video' ? `<video data-cpath="${esc(m.midia)}" controls playsinline preload="metadata"></video>` : `<img data-cpath="${esc(m.midia)}" alt="Foto enviada" loading="lazy">`}</div>` : '';
      const lido = mine ? (eu === 'aluno' ? m.lida_treinador : m.lida_aluno) : false;
      out += `<div class="b ${mine ? 'me' : 'them'}${m._env ? ' env' : ''}">${mine ? '' : `<span class="bq">${esc(quem)}</span>`}${midia}${m.texto ? `<p>${esc(m.texto)}</p>` : ''}<span class="bt">${m._env ? 'enviando…' : fmtHora(m.criado_em)}${mine && !m._env ? (lido ? ' · visto' : '') : ''}</span></div>`;
    });
    return out;
  }
  function composer() {
    const a = ui.chatAnexo;
    return `<div class="cmp-bar"><div class="cmp-in">
      ${a ? `<div class="anx">${a.tipo === 'video' ? '<span class="anx-v">Vídeo</span>' : `<img src="${esc(a.prev)}" alt="">`}<span class="anx-n">${esc(a.nome)}</span><button class="icon" data-act="chatTiraAnexo" aria-label="Remover anexo">✕</button></div>` : ''}
      <div class="cmp-row"><label class="clip" aria-label="Anexar foto ou vídeo"><input type="file" id="chatFile" accept="image/*,video/*"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5 12.5 20a5 5 0 0 1-7-7l8.5-8.5a3.3 3.3 0 0 1 4.7 4.7L10.2 17.7a1.7 1.7 0 0 1-2.4-2.4L15.5 7.6"/></svg></label>
      <textarea id="chatTxt" rows="1" placeholder="Mensagem" maxlength="4000">${esc(ui.chatDraft || '')}</textarea>
      <button class="send" data-act="chatEnviar" aria-label="Enviar"${C.sending ? ' disabled' : ''}><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M3.4 20.4 21 12 3.4 3.6 3.3 10l12.6 2-12.6 2z"/></svg></button></div></div></div>`;
  }
  function vAluno() {
    const al = meuAluno(), lista = (al && C.msgs[al.id]) || null;
    const head = `<header class="ttl"><img class="mark" src="mark.png" alt="Mantovani Team"><h1>Dúvidas</h1></header>`;
    if (!lista) return head + '<div class="card empty">Carregando conversa…</div>';
    const vazio = !lista.length ? `<div class="card chat-vazio"><h3 aria-level="2">Fale com seu treinador</h3><p class="muted sm">Mande sua dúvida por texto, uma foto ou um vídeo curto da execução. Ele responde por aqui.</p><div class="chips">${TOPICOS.map(t => `<button class="chip3" data-act="chatTopico" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div></div>` : '';
    return head + cartaoPush() + `<div class="chat" id="chatBox">${vazio}${bolhas(lista, 'aluno')}</div>` + composer();
  }
  function vTreinador() {
    const id = ui.chatAluno, lista = C.msgs[id] || null, nome = ctx.nomeAluno(id) || 'Aluno';
    const head = `<header class="top"><button class="voltar" data-act="chatVoltar">${I("voltar", 18)}${ui.chatDe === 'aluno' ? esc(nome.split(' ')[0]) : 'Dúvidas'}</button><button class="btn ghost small" data-act="openAluno" data-id="${esc(id)}">Ver aluno</button></header><h1 class="h1s" style="margin-bottom:16px">${esc(nome)}</h1>`;
    if (!lista) return head + '<div class="card empty">Carregando conversa…</div>';
    return head + `<div class="chat" id="chatBox">${lista.length ? '' : '<div class="card empty">Nenhuma mensagem ainda. Você pode puxar o assunto.</div>'}${bolhas(lista, 'treinador')}</div>` + composer();
  }
  function vInbox(alunos) {
    const rows = alunos.filter(a => C.last[a.id]).sort((a, b) => Date.parse(C.last[b.id].criado_em) - Date.parse(C.last[a.id].criado_em));
    const semConversa = alunos.filter(a => !C.last[a.id] && a.ativo);
    return `<header class="top"><button class="voltar" data-act="backAlunos">${I("voltar", 18)}Alunos</button></header><h1>Dúvidas</h1>
      ${cartaoPush()}
      <div class="list alist">${rows.map(a => { const m = C.last[a.id], n = C.unread[a.id] || 0; return `<button class="card${n ? ' novo' : ''}" data-act="chatAbrir" data-id="${esc(a.id)}"><div class="av">${esc((a.nome || '?').charAt(0).toUpperCase())}</div><div style="flex:1;min-width:0"><h3 class="dsp">${esc(a.nome)}</h3><div class="meta pv1">${m.autor === 'treinador' ? 'Você: ' : ''}${esc(preview(m) || '')}</div></div><div class="ib-r"><span class="muted sm" style="margin:0">${esc(dia(m.criado_em) === 'Hoje' ? fmtHora(m.criado_em) : dia(m.criado_em))}</span>${n ? `<span class="bd2">${n}</span>` : ''}</div></button>`; }).join('') || '<div class="card empty">Nenhuma dúvida ainda. Quando um aluno mandar mensagem, ela aparece aqui e o app te avisa.</div>'}</div>
      ${semConversa.length ? `<div class="sec" style="margin-top:24px"><h2 style="font-size:20px">Iniciar conversa</h2></div><div class="list alist">${semConversa.map(a => `<button class="card" data-act="chatAbrir" data-id="${esc(a.id)}"><div class="av">${esc((a.nome || '?').charAt(0).toUpperCase())}</div><div style="flex:1"><h3 class="dsp">${esc(a.nome)}</h3></div><span class="chev">›</span></button>`).join('')}</div>` : ''}`;
  }
  function afterRender() {
    hydrate();
    const box = document.getElementById('chatBox');
    if (box && ui.chatScroll !== false) { requestAnimationFrame(() => { window.scrollTo(0, (document.querySelector('html.rola #tela') || document.documentElement).scrollHeight); }); }
    const ta = document.getElementById('chatTxt'); if (ta) autoGrow(ta);
  }
  function autoGrow(ta) { ta.style.height = 'auto'; ta.style.height = Math.min(140, ta.scrollHeight) + 'px'; }

  /* ---------- envio ---------- */
  async function enviar() {
    if (C.sending) return;
    const ta = document.getElementById('chatTxt'); const texto = (ta ? ta.value : ui.chatDraft || '').trim(); const anexo = ui.chatAnexo;
    if (!texto && !anexo) { if (ta) ta.focus(); return; }
    const eu = role(), alunoId = eu === 'aluno' ? meuAluno().id : ui.chatAluno;
    const temp = { id: 'tmp' + uuid(), aluno_id: alunoId, autor: eu, texto, midia: null, midia_tipo: anexo ? anexo.tipo : null, criado_em: new Date().toISOString(), _env: true };
    (C.msgs[alunoId] = C.msgs[alunoId] || []).push(temp);
    C.sending = true; ui.chatDraft = ''; ui.chatAnexo = null; ctx.rerenderChat();
    try {
      let path = null;
      if (anexo) {
        const blob = anexo.tipo === 'imagem' ? await compress(anexo.file) : anexo.file;
        const ext = anexo.tipo === 'imagem' ? 'jpg' : ((anexo.file.name.split('.').pop() || 'mp4').toLowerCase().replace(/[^a-z0-9]/g, '') || 'mp4');
        path = `${alunoId}/${uuid()}.${ext}`;
        await ok(sb.storage.from('chat').upload(path, blob, { contentType: anexo.tipo === 'imagem' ? 'image/jpeg' : (anexo.file.type || 'video/mp4'), upsert: false }));
      }
      const row = { id: uuid(), aluno_id: alunoId, autor: eu, texto, midia: path, midia_tipo: anexo ? anexo.tipo : null };
      await ok(sb.from('mensagens').insert(row));
      const lista = C.msgs[alunoId]; const i = lista.indexOf(temp);
      const real = { ...row, criado_em: temp.criado_em, lida_aluno: false, lida_treinador: false };
      if (i >= 0) { if (lista.some(x => x.id === row.id)) lista.splice(i, 1); else lista[i] = real; }
      C.last[alunoId] = real;
      if (anexo && anexo.prev) URL.revokeObjectURL(anexo.prev);
    } catch (e) {
      const lista = C.msgs[alunoId]; const i = lista.indexOf(temp); if (i >= 0) lista.splice(i, 1);
      ui.chatDraft = texto; ui.chatAnexo = anexo;
      toast('Não foi enviada: ' + ((e && e.message) || 'sem conexão') + '. Tente de novo.');
    }
    C.sending = false; ctx.rerenderChat();
  }

  const actions = {
    chatEnviar: () => enviar(),
    chatTopico: d => { ui.chatDraft = d.v + ': '; ctx.rerenderChat(); const ta = document.getElementById('chatTxt'); if (ta) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); } },
    chatTiraAnexo: () => { if (ui.chatAnexo && ui.chatAnexo.prev) URL.revokeObjectURL(ui.chatAnexo.prev); ui.chatAnexo = null; ctx.rerenderChat(); },
    chatNotif: () => pedirNotificacao(),
    chatAbrir: async d => { ui.chatDe = ui.view === 'aluno' ? 'aluno' : 'inbox'; ui.chatAluno = d.id; ui.view = 'chat'; ui.chatDraft = ''; ui.chatAnexo = null; ctx.render(); try { await loadConversa(d.id); await marcarLidas(d.id); } catch (e) { toast('Não consegui abrir a conversa.'); } ctx.render(); },
    chatVoltar: () => { if (ui.chatDe === 'aluno' && ctx.openAluno) ctx.openAluno(ui.chatAluno, 'treinos'); else { ui.view = 'inbox'; ctx.render(); refreshUnread().then(() => ctx.render()); } },
    abrirInbox: async () => { ui.view = 'inbox'; ctx.render(); await refreshUnread(); ctx.render(); }
  };
  function onInput(t) {
    if (t.id === 'chatTxt') { ui.chatDraft = t.value; autoGrow(t); return true; }
    return false;
  }
  function onChange(t) {
    if (t.id === 'chatFile' && t.files && t.files[0]) {
      const f = t.files[0], tipo = (f.type || '').startsWith('video') ? 'video' : (f.type || '').startsWith('image') ? 'imagem' : null;
      if (!tipo) { toast('Envie uma foto ou um vídeo.'); return true; }
      if (tipo === 'video' && f.size > MAX_VIDEO) { toast('Vídeo muito grande (máx. 50 MB). Grave um trecho mais curto, de até 1 minuto.'); return true; }
      if (ui.chatAnexo && ui.chatAnexo.prev) URL.revokeObjectURL(ui.chatAnexo.prev);
      ui.chatAnexo = { file: f, tipo, nome: f.name || (tipo === 'video' ? 'vídeo' : 'foto'), prev: tipo === 'imagem' ? URL.createObjectURL(f) : '' };
      ctx.rerenderChat(); return true;
    }
    return false;
  }
  async function abrirAluno() { const al = meuAluno(); if (!al) return; if (!C.msgs[al.id]) { try { await loadConversa(al.id); } catch (e) { C.msgs[al.id] = []; toast('Não consegui carregar a conversa.'); } } await marcarLidas(al.id); }

  return { C, notifEstado: pushEstado, start, stop, refreshUnread, paintBadges, totalUnread, vAluno, vTreinador, vInbox, afterRender, actions, onInput, onChange, abrirAluno, onKey: e => { if (e.target && e.target.id === 'chatTxt' && e.key === 'Enter' && !e.shiftKey && window.matchMedia('(hover:hover)').matches) { e.preventDefault(); enviar(); return true; } return false; } };
}

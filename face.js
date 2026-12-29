/* Mantovani Team · entrada com Face ID, Touch ID ou biometria do aparelho (chave de acesso / passkey).
   O rosto nunca sai do celular: o servidor guarda só a chave pública da conta.
   Os botões aparecem quando o aparelho tem biometria e o recurso está ligado no Supabase (Authentication → Passkeys). */
const UA = navigator.userAgent;
const NOME = /iphone/i.test(UA) ? 'Face ID' : /ipad|macintosh/i.test(UA) ? 'Face ID ou Touch ID' : /windows/i.test(UA) ? 'Windows Hello' : 'biometria';
const IC = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M9 9.5v1M15 9.5v1M12 9.5v3h-.8M9 15.2c1.8 1.4 4.2 1.4 6 0"/></svg>';

export function makeFace({ sb, url, key, esc, sheet, closeSheet, toast, errMsg, enter, ui, me }) {
  const ler = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const gravar = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { } };
  let ligado = false, ocupado = false;

  const pronto = (async () => {
    try {
      const PK = window.PublicKeyCredential;
      if (!sb || !PK || !sb.auth.registerPasskey || !PK.isUserVerifyingPlatformAuthenticatorAvailable) return;
      if (!await PK.isUserVerifyingPlatformAuthenticatorAvailable()) return;
      const r = await fetch(url + '/auth/v1/settings', { headers: { apikey: key } });
      ligado = r.ok && !!(await r.json()).passkeys_enabled;
      if (ligado && ui.view === 'login') mostrar();
    } catch (e) { }
  })();

  /* coloca o botão sem redesenhar a tela, para não apagar o que a pessoa já digitou */
  function mostrar() { const el = document.getElementById('faceBox'); if (el && !el.innerHTML) el.innerHTML = botao(); }
  const botao = () => ligado ? `<button class="btn ${ler('mt:face') ? 'pri' : 'ghost'} wide face-b" type="button" data-act="faceEntrar">${IC}Entrar com ${NOME}</button><span class="face-ou">ou use e-mail e senha</span>` : '';
  const cancelou = e => /NotAllowed|Abort/i.test(((e && e.name) || '') + ' ' + ((e && e.code) || '') + ' ' + ((e && e.originalError && e.originalError.name) || '')) || /not allowed|timed out|aborted|cancel/i.test((e && e.message) || '');
  const explica = e => {
    const c = (e && e.code) || '';
    if (c === 'too_many_passkeys') return 'Esta conta já tem o máximo de aparelhos. Remova um deles e tente de novo.';
    if (c === 'webauthn_credential_not_found') return `Este ${NOME} não está mais ligado a uma conta. Entre com a senha e ative de novo.`;
    if (c === 'passkey_disabled') return `A entrada com ${NOME} está desligada no momento. Use a senha.`;
    if (/^webauthn_/.test(c)) return 'Não deu para confirmar. Tente de novo.';
    return errMsg(e);
  };
  const quando = d => new Date(d).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' });

  async function ativar(b) {
    if (ocupado) return; ocupado = true; if (b) b.disabled = true;
    try {
      const { error } = await sb.auth.registerPasskey();
      if (error && !(error.code === 'webauthn_credential_exists' || /InvalidState|PREVIOUSLY_REGISTERED/i.test((error.name || '') + (error.code || '')))) throw error;
      gravar('mt:face', '1'); closeSheet(); toast(`Pronto. Da próxima vez, entre com ${NOME}.`);
    } catch (e) { const p = document.getElementById('faceErr'); if (p) p.textContent = cancelou(e) ? 'Ativação cancelada. Toque em Ativar para tentar de novo.' : explica(e); }
    finally { ocupado = false; if (b) b.disabled = false; }
  }

  async function configurar() {
    const { data, error } = await sb.auth.passkey.list();
    if (error) return toast(explica(error));
    const L = data || [];
    sheet(`<h2>Entrar com ${NOME}</h2><p class="muted">Entre no app sem digitar e-mail e senha. Seu rosto ou digital fica só no aparelho, e a senha continua valendo.</p>
      ${L.length ? `<div class="face-l">${L.map(k => `<div class="pf-it st"><span><b>${esc(k.friendly_name || 'Aparelho')}</b><small>Ativado em ${quando(k.created_at)}${k.last_used_at ? ' · usado em ' + quando(k.last_used_at) : ''}</small></span><button class="btn ghost sm" data-act="faceTirar" data-id="${esc(k.id)}">Remover</button></div>`).join('')}</div>` : ''}
      <p class="err" id="faceErr" role="alert"></p><div class="stack"><button class="btn pri" data-act="faceAtivar">${L.length ? 'Ativar neste aparelho' : 'Ativar'}</button><button class="btn ghost" data-act="close">Fechar</button></div>`);
  }

  return {
    pronto, nome: NOME, ligado: () => ligado,
    login: () => `<div id="faceBox" class="face-x">${botao()}</div>`,
    /* linha do perfil do aluno */
    item: f => ligado && !me().presencial ? f('faceCfg', `Entrar com ${NOME}`, ler('mt:face') ? 'Ativado neste aparelho' : 'Sem digitar e-mail e senha') : '',
    link: () => ligado && !me().presencial ? `<button class="link mute al-sair" data-act="faceCfg">Entrar com ${NOME}</button>` : '',
    /* convite logo depois de entrar com a senha: uma vez por aparelho */
    async oferecer() {
      await pronto;
      if (!ligado || ler('mt:face') || ler('mt:face-nao') || !['home', 'alunos'].includes(ui.view)) return;
      setTimeout(() => { if (!['home', 'alunos'].includes(ui.view) || !document.getElementById('sheet').hidden) return;
        sheet(`<div class="face-h">${IC}</div><h2>Entrar com ${NOME}?</h2><p class="muted">Na próxima vez, você entra sem digitar e-mail e senha. Seu rosto ou digital fica só no aparelho.</p><p class="err" id="faceErr" role="alert"></p><div class="stack"><button class="btn pri" data-act="faceAtivar">Ativar</button><button class="btn ghost" data-act="faceNao">Agora não</button></div>`); }, 900);
    },
    actions: {
      faceCfg: () => configurar().catch(e => toast(explica(e))),
      faceAtivar: (d, b) => ativar(b),
      faceNao: () => { gravar('mt:face-nao', '1'); closeSheet(); },
      faceTirar: async (d, b) => {
        b.disabled = true; const { error } = await sb.auth.passkey.delete({ passkeyId: d.id });
        if (error) { b.disabled = false; return toast(explica(error)); }
        const r = await sb.auth.passkey.list(); if (!r.error && !(r.data || []).length) gravar('mt:face', null);
        await configurar(); toast('Removido. Esse aparelho volta a pedir a senha.');
      },
      faceEntrar: async (d, b) => {
        if (ocupado) return; ocupado = true; b.disabled = true; const p = document.getElementById('lErr'); if (p) p.textContent = '';
        try {
          const { data, error } = await sb.auth.signInWithPasskey(); if (error) throw error;
          gravar('mt:face', '1'); ui.err = ''; await enter(data.user || data.session.user);
        } catch (e) {
          if (e && e.code === 'webauthn_credential_not_found') gravar('mt:face', null);
          const q = document.getElementById('lErr'); if (q) q.textContent = cancelou(e) ? `Não entrou com ${NOME}. Se ainda não ativou, entre com a senha e ative em seguida.` : explica(e);
        } finally { ocupado = false; b.disabled = false; }
      },
    },
  };
}

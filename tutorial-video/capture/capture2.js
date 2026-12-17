// parte 2: depois do treino concluído
module.exports = async ({ p, shot, tap, wait, scrollTo, scrollY, type }) => {
  await tap('#sheet .btn:text-is("Fechar")', { wait: 900 });
  await scrollY(0); await shot('home-depois');
  // evolução
  await tap('#tabs [data-v=hist]', { wait: 800 }); await shot('evolucao');
  await tap('.list details:nth-child(2) summary', { wait: 600 }); await shot('sessao');
  await scrollTo('.list details:nth-child(2)', 80); await shot('sessao2');
  await tap('.list details:nth-child(2) [data-act=addExHist]', { wait: 800 }); await shot('add-busca');
  await tap('#pkQ', { wait: 200 }); await type('#pkQ', 'abdominal'); await p.locator('#pkQ').dispatchEvent('input'); await wait(400); await shot('add-lista');
  await tap('#pkL .pk-i', { wait: 900 }); await shot('add-editor');
  await wait(3500); await shot('add-editor2');
  await tap('#sheet [data-eh=kg] >> nth=-1', { wait: 150 }); await p.locator('#sheet [data-eh=kg]').last().fill('0');
  await p.locator('#sheet [data-eh=reps]').last().fill('20'); await wait(200);
  await tap('#sheet [data-act=edHAdd] >> nth=-1', { wait: 300 }); await p.locator('#sheet [data-act=edHAdd]').last().click(); await wait(300);
  await p.locator('#sheet [data-act=edHSave]').scrollIntoViewIfNeeded(); await wait(300); await shot('add-preenchido');
  await tap('#sheet [data-act=edHSave]', { wait: 600 }); await shot('add-salvo');
  await wait(3000);
  const open = await p.locator('.list details:nth-child(2)').evaluate(d => d.open);
  if (!open) await p.locator('.list details:nth-child(2) summary').click(); await wait(400);
  await scrollTo('.list details:nth-child(2)', 80); await shot('add-final');
  // cargas
  await scrollY(0); await shot('evolucao2');
  await tap('[data-act=evo][data-v=prog]', { wait: 900 }); await shot('cargas');
  await scrollTo('#chart', 160); await shot('cargas2');
  // cardio
  await tap('#tabs [data-v=cardio]', { wait: 800 }); await scrollY(0); await shot('cardio');
  await tap('[data-act=cdLog]', { wait: 800 }); await shot('cardio-form');
  await tap('#sheet [data-cl=minutos]', { wait: 200 }); await type('#sheet [data-cl=minutos]', '30'); await p.locator('#sheet [data-cl=minutos]').dispatchEvent('input');
  await type('#sheet [data-cl=distancia_km]', '2,8'); await p.locator('#sheet [data-cl=distancia_km]').dispatchEvent('input'); await wait(300); await shot('cardio-form2');
  await tap('#sheet [data-act=cdSalvar]', { wait: 900 }); await shot('cardio-salvo'); await wait(3000); await shot('cardio-depois');
  // dúvidas
  await tap('#tabs [data-v=duvidas]', { wait: 900 }); await shot('duvidas');
  await tap('#chatTxt', { wait: 200 }); await type('#chatTxt', 'Bruno, hoje subi a carga do agachamento para 45 kg!'); await p.locator('#chatTxt').dispatchEvent('input'); await wait(300); await shot('duvidas-msg');
  await tap('[data-act=chatEnviar]', { wait: 900 }); await shot('duvidas-enviada');
  console.log('ok parte 2');
};

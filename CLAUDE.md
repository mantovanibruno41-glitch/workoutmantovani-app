# App Mantovani Team: regras de manutenção

## Antes de TODA publicação
1. Se a mudança puder afetar zoom, teclado, rolagem ou a tela de treino, rode `python3 testes/teclado.py` e só publique se todos os itens passarem. Em mudança que não toca nisso (texto, foto, cor), não precisa (pedido do Bruno em 29/12/2026).
2. Mudou o visual? Rode `python3 testes/layout.py`: nenhuma tela pode passar da borda de 320 a 430 px.
3. Suba o número da versão em `sw.js` (`const V`).
4. Publique (push em `main`) só com o aval do Bruno.

## Zoom e teclado ao marcar séries (não regredir)
O Bruno já pediu esta correção mais de uma vez. Causas e regras:
- **Letra menor que 16px em campo**: o iPhone amplia a tela ao tocar e não volta. Todo `input`, `select` e `textarea` tem 16px no toque.
- **Toque duplo rápido**: `touch-action: manipulation` na página inteira.
- **Tela recriada ao marcar a série**: com o teclado aberto, trocar o `innerHTML` remove o campo e a página pula. No treino use sempre `keepRender()`, que troca só o que mudou.
- **Rolagem pelo app**: não usar `scrollTo`, `scrollBy` nem `scrollIntoView` ao marcar séries ou tocar nos campos de reps, kg e tempo.
- **Foco**: nunca devolver o foco para um campo ao fechar folha ou vídeo, nem chamar `select()` em campo que já perdeu o foco. Isso reabre o teclado sozinho.
- **Menu solto no meio da tela**: no celular quem rola é `#tela`, nunca a página. O iPhone solta o que é `position:fixed` quando a página rola depois do teclado. Menu, cronômetro e folhas ficam fora de `#tela`. `scrollTo`, `scrollBy` e `scrollY` já falam com `#tela` (ver `rolaTela` no `app.js`).
- **Faixa vazia embaixo do menu**: no app instalado no iPhone, `100%` pode vir 59 px menor que a tela. O que é fixo no rodapé usa `bottom:calc(100% - 100vh)` nesse caso (ver o bloco `display-mode:standalone` no `styles.css`). Elemento fixo novo no rodapé entra nessa lista.
- **Folha some ao abrir o teclado**: com o teclado aberto a folha usa `top` e `height` de `visualViewport` (`html.tec`, ver `vvAjusta`). Nunca subtrair o teclado de `innerHeight` ou de um elemento: no iPhone instalado o valor já muda e a folha sobe duas vezes.
- Não bloquear a ampliação com dois dedos no Android (acessibilidade).

Mudou a tela de treino? Acrescente o caso novo em `testes/teclado.py`.

## Linhas e telas do treinador
- O iPhone do Bruno usa "Aumentar contraste" (`prefers-contrast: more`). Confira toda mudança visual também nesse modo: só o texto clareia, as linhas ficam suaves.
- Filtros e abas nunca ficam cortados na lateral nem dependem de rolagem horizontal: quebram em linhas.

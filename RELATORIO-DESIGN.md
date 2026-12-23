# Relatório do aluno — direção de design

Movimento: **Caderno de evolução**. Vale para todo PDF de dados e gráficos de evolução do aluno (relatorio.js).
Ao mexer no relatório, aplique também as skills canvas-design, frontend-design e ui-ux-pro-max:design.

## Filosofia
Um relatório de alto padrão parece feito à mão por alguém no topo do ofício: poucos elementos, cada um medido e alinhado com cuidado obsessivo.
O papel é branco e generoso; a tinta é quase preta; o cinza-névoa guarda tudo o que é secundário.
O amarelo da marca (#ffde00) é raro: aparece só para apontar o que importa (o melhor dia, o melhor mês, a meta batida, o recorde).
Números grandes e finos em Oswald carregam a informação; Barlow sussurra os rótulos. O texto é mínimo — o desenho explica.

## Regras
- **Sem quebras:** cada bloco (título + conteúdo) é medido antes de desenhar e vai inteiro para a próxima página se não couber.
- **Sem repetição:** cada número aparece uma vez. Recordes e evolução de carga são uma tabela só ("Cargas").
- **Menos poluição:** listas curtas (no máximo 12 linhas), sem tabelas que repetem o que o gráfico já mostra.
- **Hierarquia:** 4 indicadores no topo (treinos, volume, tempo, recordes) → séries por grupo → volume → evolução mês a mês → cargas → cardio em uma linha → comentário.
- **Recado do treinador** na primeira página, com rascunho editável a partir dos dados (pedido do Bruno).
- **Rodapé:** @workoutmantovani no canto inferior esquerdo, discreto e legível, clicável no PDF (pedido do Bruno).
- **Volume por treino:** 3 quadros por página, na largura toda, sem total em kg embaixo (pedido do Bruno).
- **Sem linha de total** em "Séries por grupo muscular" nem embaixo dos gráficos (pedido do Bruno).
- **Legenda em todo gráfico** que usa cor (preto com amarelo = destaque; cinza = demais).
- **Escala dos volumes:** o eixo começa sempre em zero (barras proporcionais, pedido do Bruno). A progressão aparece em % em cada treino (sobre o mesmo treino anterior) e do 1º ao último no topo do quadro.
- **Volume e séries** nunca contam aquecimento e reconhecimento.
- **Séries previstas entre datas:** séries da ficha × vezes que o aluno fez cada treino no período. Semanal e mensal usam a meta da semana. Exercício sem nome não entra na meta.
- Texto em maiúsculas, exceto o comentário do treinador (pedido do Bruno).

## Tokens
| Nome | Hex | Uso |
|---|---|---|
| tinta | #141415 | texto principal, barra de destaque |
| grafite | #3a3a3f | — |
| secundário | #55555c | texto de apoio |
| mudo | #8e8e96 | rótulos, legendas |
| névoa | #c9c9cf | barras secundárias |
| linha | #e6e6ea | réguas e trilhos |
| fundo | #f5f5f3 | cartões |
| acento | #ffde00 | destaque (uso raro) |
| sobe / desce | #167a4a / #b3261e | variações |

- **Tamanho das páginas:** canvas de 1240 × 1754 (escala 1). Em 1984 × 2806 o PDF salvo no iPhone abria em branco.
- **Leitura no celular:** números, datas e rótulos dos gráficos com 22 px ou mais (página de 1240 px).

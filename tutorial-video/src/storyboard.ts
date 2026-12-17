// Storyboard do tutorial: cada "beat" é uma tela real do app + o que a narração diz +
// onde o dedo toca + o que fica em destaque. Vídeo, legendas e roteiro de narração saem daqui.
//
// shot:      id da captura em public/shots (tela real, conta demonstrativa)
// say:       fala da narração (vira legenda e áudio)
// step:      texto curto na tela (o que fazer)
// focus:     marca da tela para onde a câmera aproxima; zoom: quanto (1 = celular inteiro)
// hl:        marcas destacadas com a fita amarela
// tap:       marca tocada no fim do beat (a próxima tela é o resultado do toque)
// enter:     como esta tela entra: 'fade' (padrão), 'scroll' (rolagem real) ou 'cut'

export type Beat = {
  id: string;
  chapter: number;
  shot: string;
  say: string;
  step?: string;
  focus?: string;
  zoom?: number;
  hl?: string[];
  tap?: string; // "marca" ou "shot:marca" (marca medida em outra tela, mesma posição)
  enter?: 'fade' | 'scroll' | 'cut';
};

export const CHAPTERS = [
  'Apresentação',
  'Primeiro acesso',
  'Tela inicial',
  'Sua ficha',
  'Os exercícios',
  'Registrar séries',
  'Evolução',
  'Cardio e dúvidas',
];

export const BEATS: Beat[] = [
  // 1 · Apresentação
  { id: 'intro', chapter: 0, shot: 'login', say: 'Olá! Seja bem-vindo ao app de treino do Bruno Mantovani. Neste guia, você vai aprender a entrar, treinar, registrar suas cargas e acompanhar sua evolução.' },
  { id: 'app', chapter: 0, shot: 'home', step: 'Seu treino no celular', say: 'O app abre direto no navegador do celular. Seu treinador monta a ficha, e você usa o app durante o treino, na academia.' },

  // 2 · Primeiro acesso
  { id: 'login', chapter: 1, shot: 'login', step: 'Digite seu e-mail', focus: 'form', zoom: 1.45, hl: ['email'], tap: 'email', say: 'Para entrar, use o e-mail e a senha provisória que o seu treinador enviou. Toque no campo de e-mail e digite.' },
  { id: 'login2', chapter: 1, shot: 'login-email', step: 'Digite a senha provisória', focus: 'login:form', zoom: 1.45, hl: ['senha'], tap: 'senha', say: 'Depois, toque em Senha e digite a senha provisória.' },
  { id: 'login3', chapter: 1, shot: 'login-pass', step: 'Toque em Entrar', focus: 'login:form', zoom: 1.45, hl: ['entrar'], tap: 'entrar', say: 'Agora, toque em Entrar. Se um dia esquecer a senha, use Esqueci minha senha, logo abaixo.' },
  { id: 'senha', chapter: 1, shot: 'senha', step: 'Crie sua senha', focus: 'form', zoom: 1.4, hl: ['form'], tap: 'campos', say: 'No primeiro acesso, você cria uma senha só sua. Digite a nova senha duas vezes, com pelo menos seis caracteres.' },
  { id: 'senha2', chapter: 1, shot: 'senha-ok', step: 'Salvar e entrar', focus: 'senha:form', zoom: 1.4, hl: ['salvar'], tap: 'salvar', say: 'Toque em Salvar e entrar. Pronto, sua conta está ativa.' },

  // 3 · Tela inicial
  { id: 'home', chapter: 2, shot: 'senha-salva', step: 'O treino de hoje', focus: 'hoje', zoom: 1.35, hl: ['hoje'], say: 'Esta é a tela inicial. No topo fica o treino de hoje: o app já sugere o próximo treino da sua ficha, na sequência certa.' },
  { id: 'home2', chapter: 2, shot: 'home', step: 'Seu resumo da semana', focus: 'stats', zoom: 1.25, hl: ['stats'], say: 'O círculo mostra quanto você já cumpriu das séries da semana. Abaixo, o seu último treino, o volume e as séries feitas.' },
  { id: 'home3', chapter: 2, shot: 'home-meta', enter: 'scroll', step: 'Meta do mês', focus: 'meta', zoom: 1.3, hl: ['meta'], say: 'Rolando a tela, aparece a meta do mês, com os treinos feitos e as semanas em que você bateu a meta.' },
  { id: 'home4', chapter: 2, shot: 'home-cardio', enter: 'scroll', step: 'Cardio e meta de séries', hl: ['cardio', 'series'], say: 'Depois vêm o cardio da semana e a meta de séries de cada grupo muscular.' },
  { id: 'home5', chapter: 2, shot: 'home-treinos', enter: 'scroll', step: 'Seus treinos', focus: 'treinos', zoom: 1.2, hl: ['treinos', 'treinoB'], say: 'No fim estão todos os seus treinos. O do dia vem marcado em amarelo.' },
  { id: 'home6', chapter: 2, shot: 'home-top2', enter: 'scroll', step: 'Toque em Perfil', focus: 'perfil', zoom: 1.6, hl: ['perfil'], tap: 'perfil', say: 'No alto da tela, o botão Perfil guarda os seus dados.' },
  { id: 'perfil', chapter: 2, shot: 'perfil', step: 'Seu perfil', hl: ['anam', 'acoes'], tap: 'perfil-voltar', say: 'Ali você preenche a anamnese, troca a senha e atualiza os treinos.' },
  { id: 'menu', chapter: 2, shot: 'home-back', step: 'Toque em Treinar', focus: 'tabs', zoom: 1.5, hl: ['tabs'], tap: 'treinar', say: 'Embaixo fica o menu: Início, Treinar, Cardio, Evolução e Dúvidas. Toque em Treinar.' },

  // 4 · Sua ficha
  { id: 'ficha', chapter: 3, shot: 'treinar', step: 'Toque no play', focus: 'planA', zoom: 1.5, hl: ['planA'], tap: 'play', say: 'Aqui estão os treinos da sua ficha, montados pelo treinador. Para começar, toque no play do treino do dia.' },
  { id: 'treino', chapter: 3, shot: 'treino', step: 'O treino começou', focus: 'head', zoom: 1.5, hl: ['head'], say: 'O treino começa e o cronômetro dispara. A barra amarela mostra o seu progresso.' },

  // 5 · Os exercícios
  { id: 'ex', chapter: 4, shot: 'ex1', enter: 'scroll', step: 'Veja como executar', focus: 'card', zoom: 1.15, hl: ['titulo', 'gif'], say: 'Cada exercício mostra as séries, as repetições e o descanso, com a demonstração do movimento. Toque nela para ampliar.' },
  { id: 'metodo', chapter: 4, shot: 'ex1', step: 'Toque no número', focus: 'sets', zoom: 1.9, hl: ['metodo'], tap: 'metodo', say: 'Séries com um ponto no número têm um método especial. Toque no número para ver como fazer.' },
  { id: 'metodo2', chapter: 4, shot: 'metodo', step: 'Método da série', focus: 'painel', zoom: 1.4, hl: ['painel'], tap: 'metodo-ok', say: 'Aqui, a primeira série é de aquecimento: uma série leve, de preparação.' },
  { id: 'notas', chapter: 4, shot: 'ex1', step: 'Abra as Notas', focus: 'notas', zoom: 1.7, hl: ['notas'], tap: 'notas', say: 'Em Notas, você lê as orientações do treinador.' },
  { id: 'notas2', chapter: 4, shot: 'notas', step: 'Orientações e ajustes', focus: 'nbody', zoom: 1.35, hl: ['ori'], say: 'E anota o ajuste do aparelho, como o furo do banco. O app guarda para o próximo treino.' },

  // 6 · Registrar séries
  { id: 'series', chapter: 5, shot: 'ex1b', step: 'Confira a carga', focus: 'linha2', zoom: 1.9, hl: ['linha2'], tap: 'kg', say: 'A coluna Anterior mostra o que você fez no último treino, e a carga já vem preenchida. Se mudou, toque e corrija.' },
  { id: 'check', chapter: 5, shot: 'kg', step: 'Toque no check', focus: 'linha1', zoom: 1.9, hl: ['chk'], tap: 'chk', say: 'Terminou a série? Toque no check.' },
  { id: 'descanso', chapter: 5, shot: 'chk1', step: 'O descanso começa', focus: 'rest', zoom: 1.4, hl: ['linha1', 'rest'], say: 'A série fica amarela e o descanso começa a contar sozinho.' },
  { id: 'descanso2', chapter: 5, shot: 'descanso2', step: 'Ajuste ou pule', focus: 'rest', zoom: 1.8, hl: ['rest'], tap: 'pular', say: 'Ajuste quinze segundos para menos ou para mais, ou toque em Pular.' },
  { id: 'feito', chapter: 5, shot: 'ex1-feito', step: 'Exercício completo', focus: 'card', zoom: 1.1, hl: ['card'], say: 'Com todas as séries marcadas, o exercício fica completo. Siga assim até o fim do treino.' },
  { id: 'finalizar', chapter: 5, shot: 'finalizar', step: 'Finalizar treino', focus: 'botoes', zoom: 1.6, hl: ['finish'], tap: 'finish', say: 'No final, toque em Finalizar treino. Ele vai direto para o seu treinador.' },
  { id: 'concluido', chapter: 5, shot: 'concluido', step: 'Treino concluído', focus: 'painel', zoom: 1.3, hl: ['resumo', 'stories'], tap: 'fechar', say: 'Você vê o resumo, com duração, volume e séries, e pode compartilhar nos Stories.' },
  { id: 'atualizado', chapter: 5, shot: 'home-depois', step: 'Tudo atualizado', focus: 'stats', zoom: 1.2, hl: ['hoje', 'stats'], tap: 'evolucao', say: 'No início, tudo já está atualizado, e o próximo treino aparece no topo.' },

  // 7 · Evolução
  { id: 'evo', chapter: 6, shot: 'evolucao', step: 'Seus treinos feitos', focus: 'item', zoom: 1.3, hl: ['item'], tap: 'item', say: 'Em Evolução ficam todos os treinos que você já fez. Toque em um para ver os detalhes.' },
  { id: 'evo2', chapter: 6, shot: 'sessao2', enter: 'scroll', step: 'Cargas de cada série', focus: 'item', zoom: 1.2, hl: ['item'], say: 'Aparecem os exercícios, com carga e repetições de cada série.' },
  { id: 'add', chapter: 6, shot: 'sessao2', step: 'Toque em + Exercício', focus: 'acoes', zoom: 1.9, hl: ['add'], tap: 'add', say: 'Esqueceu de registrar um exercício? Toque em mais Exercício.' },
  { id: 'add2', chapter: 6, shot: 'add-busca', step: 'Busque pelo nome', focus: 'painel', zoom: 1.2, hl: ['busca'], tap: 'busca', say: 'Busque o exercício pelo nome.' },
  { id: 'add3', chapter: 6, shot: 'add-lista', step: 'Escolha na lista', focus: 'item', zoom: 1.6, hl: ['item'], tap: 'item', say: 'E toque nele na lista.' },
  { id: 'add4', chapter: 6, shot: 'add-editor2', step: 'Preencha as séries', focus: 'bloco', zoom: 1.35, hl: ['bloco'], tap: 'add-kg', say: 'Ele entra no fim do treino. Preencha carga e repetições, e use Adicionar série para incluir mais.' },
  { id: 'add5', chapter: 6, shot: 'add-preenchido', step: 'Salvar alterações', focus: 'salvar', zoom: 1.4, hl: ['salvar'], tap: 'salvar', say: 'Confira e toque em Salvar alterações.' },
  { id: 'add6', chapter: 6, shot: 'add-final', step: 'Exercício incluído', focus: 'linha', zoom: 1.7, hl: ['linha'], say: 'Pronto! O exercício entra no histórico, nos gráficos e no que o treinador vê.' },
  { id: 'cargas', chapter: 6, shot: 'evolucao2', enter: 'scroll', step: 'Toque em Cargas', focus: 'seg', zoom: 1.7, hl: ['cargas'], tap: 'cargas', say: 'Nas abas Fotos e Medidas ficam suas fotos e avaliações. Agora, toque em Cargas.' },
  { id: 'cargas2', chapter: 6, shot: 'cargas', step: 'Sua evolução de carga', focus: 'grafico', zoom: 1.15, hl: ['sel', 'grafico'], say: 'Escolha o treino e o exercício para ver sua maior carga em cada sessão.' },
  { id: 'cargas3', chapter: 6, shot: 'cargas2', enter: 'scroll', step: 'Recordes', focus: 'stats', zoom: 1.6, hl: ['stats'], tap: 'cardio-tab', say: 'Embaixo estão o seu recorde, a carga máxima estimada e o total de sessões.' },

  // 8 · Cardio e dúvidas
  { id: 'cardio', chapter: 7, shot: 'cardio', step: 'Seu cardio da semana', focus: 'hero', zoom: 1.35, hl: ['hero'], tap: 'registrar', say: 'Em Cardio está o plano semanal do treinador. Depois de fazer uma sessão, toque em Registrar cardio.' },
  { id: 'cardio2', chapter: 7, shot: 'cardio-form', step: 'Preencha a sessão', focus: 'painel', zoom: 1.25, hl: ['painel'], tap: 'minutos', say: 'Preencha a duração e, se quiser, a distância e como foi.' },
  { id: 'cardio3', chapter: 7, shot: 'cardio-form2', step: 'Toque em Salvar', focus: 'painel', zoom: 1.25, hl: ['salvar'], tap: 'salvar', say: 'Toque em Salvar.' },
  { id: 'cardio4', chapter: 7, shot: 'cardio-salvo', step: 'Semana atualizada', focus: 'hero', zoom: 1.35, hl: ['hero'], tap: 'duvidas-tab', say: 'A sessão entra na sua semana.' },
  { id: 'duvidas', chapter: 7, shot: 'duvidas', step: 'Fale com o treinador', hl: ['aviso', 'campo'], tap: 'campo', say: 'Em Dúvidas, você conversa direto com o treinador. Ative as notificações para saber quando ele responder.' },
  { id: 'duvidas2', chapter: 7, shot: 'duvidas-msg', step: 'Toque em enviar', focus: 'campo', zoom: 1.6, hl: ['enviar'], tap: 'enviar', say: 'Escreva e toque em enviar. Pelo clipe, você anexa fotos e vídeos.' },
  { id: 'duvidas3', chapter: 7, shot: 'duvidas-enviada', step: 'Mensagem enviada', focus: 'msg', zoom: 1.5, hl: ['msg'], say: 'A mensagem chega na hora para o seu treinador.' },
  { id: 'fim', chapter: 7, shot: 'home', say: 'Pronto! Agora você já sabe usar o app. Bons treinos!' },
];

// Toques medidos numa tela e usados em outra (mesma posição na tela).
export const TAP_ALIASES: Record<string, string> = {
  'perfil-voltar': 'perfil:.voltar',
  'metodo-ok': 'metodo:#sheet .btn',
  fechar: 'concluido:#sheet .btn:text-is("Fechar")',
  evolucao: 'home-depois:#tabs [data-v=hist]',
  'add-kg': 'add-editor2:#sheet [data-eh=kg] >> nth=-1',
  'cardio-tab': 'cargas2:#tabs [data-v=cardio]',
  'duvidas-tab': 'cardio-depois:#tabs [data-v=duvidas]',
  minutos: 'cardio-form:#sheet [data-cl=minutos]',
  salvar: '',
};

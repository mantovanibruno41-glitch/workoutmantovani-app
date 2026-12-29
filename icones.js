// Conjunto único de ícones do app: traço 1,75, pontas arredondadas, cor herdada do texto.
const P = {
  voltar: '<path d="m15 18-6-6 6-6"/>',
  ir: '<path d="m9 18 6-6-6-6"/>',
  subir: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  descer: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  fechar: '<path d="M6 6l12 12M18 6 6 18"/>',
  excluir: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  mais: '<path d="M12 5v14M5 12h14"/>',
  menos: '<path d="M5 12h14"/>',
  // conquistas
  treinos: '<path d="M7 5v14M17 5v14M3.5 8.5v7M20.5 8.5v7M7 12h10"/>',
  recordes: '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v1.5A3.5 3.5 0 0 0 7.4 11M17 6h3v1.5a3.5 3.5 0 0 1-3.4 3.5M12 14v3.5M8.5 20.5c0-2 1.5-3 3.5-3s3.5 1 3.5 3z"/>',
  semanas: '<path d="M4 6h16v14H4zM4 10.5h16M8 3.5V7M16 3.5V7M9 15.2l2.2 2.2 4-4.2"/>',
  toneladas: '<path d="M8.8 9.2a4 4 0 1 1 6.4 0M7 9.2h10l2.5 11h-15zM9.5 15h5"/>',
};
export const I = (nome, tam = 20) => `<svg viewBox="0 0 24 24" width="${tam}" height="${tam}" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[nome]}</svg>`;

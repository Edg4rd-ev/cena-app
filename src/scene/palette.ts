// Cores e ícones de cada opção da cena, usados nos cards das perguntas,
// nos pontinhos da barra lateral e nos cards da tela inicial.

export const ICON = {
  // eixos
  hora: 'M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z',
  ceu: 'M7 18a4 4 0 0 1 0-8 5 5 0 0 1 9.6-1.4A3.5 3.5 0 1 1 17 18H7',
  ar: 'M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h7',
  lugar: 'M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  humor: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
  // opções
  madrugada: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z',
  por: 'M3 18h18M7 18a5 5 0 0 1 10 0M12 6v3M5 10l2 1.5M19 10l-2 1.5',
  tarde: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M5 19l1.4-1.4M17.6 6.4L19 5',
  noite: 'M18 15.5A7 7 0 1 1 8.5 6a5.5 5.5 0 0 0 9.5 9.5zM17 3v3M15.5 4.5h3',
  chuva: 'M7 15a4 4 0 0 1 0-8 5 5 0 0 1 9.6-1.4A3.5 3.5 0 1 1 17 15H7M9 18l-1 3M13 18l-1 3M17 18l-1 3',
  limpo: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z',
  nublado: 'M7 18a4 4 0 0 1 0-8 5 5 0 0 1 9.6-1.4A3.5 3.5 0 1 1 17 18H7',
  tempestade: 'M7 14a4 4 0 0 1 0-8 5 5 0 0 1 9.6-1.4A3.5 3.5 0 1 1 17 14M13 12l-3 5h4l-3 5',
  neblina: 'M4 8h16M2 12h14M6 16h16M4 20h10',
  brisa: 'M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h7',
  abafado: 'M8 3c-2 3 2 5 0 8s2 5 0 8M14 3c-2 3 2 5 0 8s2 5 0 8M20 3c-2 3 2 5 0 8s2 5 0 8',
  ventania: 'M2 7h13a3 3 0 1 0-3-3M2 12h19a3 3 0 1 1-3 3M2 17h9a3 3 0 1 1-3 3',
  quarto: 'M5 21V10a7 7 0 0 1 14 0v11zM12 3v18M5 13h14',
  estrada: 'M8 21l2-18M16 21l-2-18M12 6v2M12 12v2M12 18v2',
  praia: 'M2 14c2.5-2 4.5-2 7 0s4.5 2 7 0 4.5-2 6 0M2 19c2.5-2 4.5-2 7 0s4.5 2 7 0 4.5-2 6 0M12 4a4 4 0 0 0-4 4h8a4 4 0 0 0-4-4z',
  cidade: 'M3 21V9h5v12M8 21V4h7v17M15 21v-8h6v8M2 21h20',
  melancolia: 'M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11z',
  esperanca: 'M12 3v4M5.6 5.6l2.8 2.8M18.4 5.6l-2.8 2.8M3 13h4M17 13h4M7 18a5 5 0 0 1 10 0',
  saudade: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
  euforia: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z',
} as const;

/** Degradê do card da opção (de, até) e cor do pontinho. */
export const OPTION_COLORS: Record<string, { a: string; b: string; dot: string }> = {
  madrugada: { a: '#262b4f', b: '#5a5f94', dot: '#8b88b6' },
  por: { a: '#6b4f86', b: '#eea58a', dot: '#eea58a' },
  tarde: { a: '#3f6fa6', b: '#9cc6e6', dot: '#9cc6e6' },
  noite: { a: '#12152c', b: '#3a3f6e', dot: '#7a80c0' },
  chuva: { a: '#3a4a66', b: '#7d93b5', dot: '#9fb3d6' },
  limpo: { a: '#2d5b8c', b: '#8fc1e8', dot: '#8fc1e8' },
  nublado: { a: '#4a4e5e', b: '#9a9eae', dot: '#b4b8c6' },
  tempestade: { a: '#2a2c44', b: '#6a6d9a', dot: '#f7d774' },
  neblina: { a: '#5d6274', b: '#b9bdc9', dot: '#c9ccd8' },
  brisa: { a: '#3f7d7a', b: '#9fd8c8', dot: '#9fd8c8' },
  abafado: { a: '#8a4a3a', b: '#f2a66b', dot: '#f2a66b' },
  ventania: { a: '#2f6a62', b: '#6fc3b2', dot: '#6fc3b2' },
  quarto: { a: '#3b3768', b: '#8f83c4', dot: '#b7aef0' },
  estrada: { a: '#3a3a4a', b: '#c9b48a', dot: '#e6d3a8' },
  praia: { a: '#2f6f73', b: '#f0c48f', dot: '#f0c48f' },
  cidade: { a: '#24234a', b: '#7a6aa6', dot: '#f7d774' },
  melancolia: { a: '#2e3f7a', b: '#6f87cf', dot: '#8fa2e8' },
  esperanca: { a: '#a8663a', b: '#f6c98a', dot: '#f7d774' },
  saudade: { a: '#3a4f9e', b: '#8fa2e8', dot: '#b7aef0' },
  euforia: { a: '#b8416a', b: '#f7a07a', dot: '#f08a8a' },
};

/** Céu do card da tela inicial para cada aba de hora. */
export const HOUR_TABS = [
  { id: 'todas', label: 'Todas', top: '#5a6a92', bottom: '#c3a9c7', icon: ICON.limpo },
  { id: 'madrugada', label: 'Madrugada', top: '#3a4270', bottom: '#8b88b6', icon: ICON.madrugada },
  { id: 'por', label: 'Pôr do sol', top: '#5d4f86', bottom: '#e0a28f', icon: ICON.por },
  { id: 'tarde', label: 'Tarde', top: '#46699a', bottom: '#9cbcd0', icon: ICON.tarde },
  { id: 'noite', label: 'Noite', top: '#262b4a', bottom: '#565b8c', icon: ICON.noite },
] as const;

/** Cor de destaque de uma trilha (traço colorido), puxada do humor. */
export function accentOf(humor?: string): string {
  const map: Record<string, string> = { melancolia: '#9fb3f0', esperanca: '#f7d774', saudade: '#86efc6', euforia: '#f08a8a' };
  return (humor && map[humor]) || '#b7aef0';
}

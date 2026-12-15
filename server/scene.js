// Valores válidos de cada eixo da cena. Mantenha em sincronia com src/scene/axes.ts.
export const AXES = {
  hora: ['madrugada', 'por', 'tarde', 'noite'],
  ceu: ['chuva', 'limpo', 'nublado', 'tempestade'],
  ar: ['neblina', 'brisa', 'abafado', 'ventania'],
  lugar: ['quarto', 'estrada', 'praia', 'cidade'],
  humor: ['melancolia', 'esperanca', 'saudade', 'euforia'],
};

export const LABELS = {
  madrugada: 'madrugada (por volta das 4h40)', por: 'pôr do sol', tarde: 'meio da tarde', noite: 'meia-noite',
  chuva: 'chuva', limpo: 'céu limpo', nublado: 'nublado', tempestade: 'tempestade com trovões',
  neblina: 'neblina', brisa: 'brisa leve', abafado: 'calor abafado', ventania: 'ventania',
  quarto: 'no quarto, na cama, janela aberta', estrada: 'na estrada, de carro, sem pressa', praia: 'na praia, pé na areia', cidade: 'na cidade, janelas acesas',
  melancolia: 'melancolia calma', esperanca: 'esperança leve', saudade: 'saudade', euforia: 'euforia',
};

/** Mantém só chaves e valores conhecidos. */
export function cleanScene(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [key, values] of Object.entries(AXES)) {
    if (values.includes(raw[key])) out[key] = raw[key];
  }
  return out;
}

export function describeScene(scene, extras) {
  const parts = Object.keys(AXES).map((k) => (scene[k] ? `- ${k}: ${LABELS[scene[k]]}` : `- ${k}: livre (você decide)`));
  if (extras) parts.push(`- detalhes que a pessoa escreveu: "${extras}"`);
  return parts.join('\n');
}

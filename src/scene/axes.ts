export type AxisKey = 'hora' | 'ceu' | 'ar' | 'lugar' | 'humor';
export type Scene = Partial<Record<AxisKey, string>>;

export interface Option {
  id: string;
  label: string;
  hint: string;
  swatch: string;
}

export interface Axis {
  key: AxisKey;
  question: string;
  pool: Option[];
}

// Mantenha os ids em sincronia com server/scene.js
export const AXES: Axis[] = [
  {
    key: 'hora',
    question: 'Que horas são na sua cena?',
    pool: [
      { id: 'madrugada', label: 'Madrugada', hint: '4h40, tudo quieto', swatch: '#2B3561' },
      { id: 'por', label: 'Pôr do sol', hint: 'o céu em laranja', swatch: '#E88A55' },
      { id: 'tarde', label: 'Meio da tarde', hint: 'luz clara, sem pressa', swatch: '#8DB6E0' },
      { id: 'noite', label: 'Meia-noite', hint: 'a cidade dormindo', swatch: '#121A38' },
    ],
  },
  {
    key: 'ceu',
    question: 'Como está o céu?',
    pool: [
      { id: 'chuva', label: 'Chuva', hint: 'gotas no vidro', swatch: '#7F8FB8' },
      { id: 'limpo', label: 'Céu limpo', hint: 'dá pra ver longe', swatch: '#BFD3FF' },
      { id: 'nublado', label: 'Nublado', hint: 'cinza e baixo', swatch: '#5A5E74' },
      { id: 'tempestade', label: 'Tempestade', hint: 'trovões ao longe', swatch: '#E8ECFF' },
    ],
  },
  {
    key: 'ar',
    question: 'E o ar, como está?',
    pool: [
      { id: 'neblina', label: 'Neblina', hint: 'tudo meio apagado', swatch: '#D9DCEB' },
      { id: 'brisa', label: 'Brisa', hint: 'vento entrando', swatch: '#9FE0D2' },
      { id: 'abafado', label: 'Abafado', hint: 'calor parado', swatch: '#FF9650' },
      { id: 'ventania', label: 'Ventania', hint: 'tudo se mexendo', swatch: '#6FC3B2' },
    ],
  },
  {
    key: 'lugar',
    question: 'Onde você está?',
    pool: [
      { id: 'quarto', label: 'Quarto', hint: 'na cama, janela aberta', swatch: '#2B2645' },
      { id: 'estrada', label: 'Estrada', hint: 'no carro, sem pressa', swatch: '#F2E6C9' },
      { id: 'praia', label: 'Praia', hint: 'pé na areia', swatch: '#1F3A5C' },
      { id: 'cidade', label: 'Cidade', hint: 'janelas acesas', swatch: '#FFCE8C' },
    ],
  },
  {
    key: 'humor',
    question: 'E como você se sente?',
    pool: [
      { id: 'melancolia', label: 'Melancolia', hint: 'calma, pensativa', swatch: '#4664B4' },
      { id: 'esperanca', label: 'Esperança', hint: 'leve, querendo mais', swatch: '#F2B66D' },
      { id: 'saudade', label: 'Saudade', hint: 'lembrando de alguém', swatch: '#9A5AC8' },
      { id: 'euforia', label: 'Euforia', hint: 'coração acelerado', swatch: '#FF5AA0' },
    ],
  },
];

export const LABEL: Record<string, string> = Object.fromEntries(
  AXES.flatMap((a) => a.pool.map((o) => [o.id, o.label.toLowerCase()])),
);

export function sceneChips(scene: Scene): string[] {
  return AXES.map((a) => scene[a.key]).filter((v): v is string => Boolean(v)).map((id) => LABEL[id]);
}

/** Sorteia uma dupla diferente da atual. */
export function rollPair(len: number, current: [number, number]): [number, number] {
  let a = 0;
  let b = 0;
  do {
    a = Math.floor(Math.random() * len);
    b = Math.floor(Math.random() * len);
  } while (a === b || (a === current[0] && b === current[1]) || (a === current[1] && b === current[0]));
  return [a, b];
}

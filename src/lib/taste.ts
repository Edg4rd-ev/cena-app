import type { TasteProfile } from './spotify';

export type Language = 'mix' | 'br' | 'intl';

export interface TastePrefs {
  /** 0 = só o que eu conheço, 100 = me surpreenda */
  discovery: number;
  /** 0 = só hits, 100 = bem lado B */
  obscurity: number;
  language: Language;
  /** Gêneros ou artistas que não podem aparecer */
  avoid: string;
}

/** O que vai para a IA junto com a cena. */
export interface TastePayload extends TastePrefs {
  artists: string[];
  tracks: string[];
}

const PREFS_KEY = 'cena.taste.prefs';
const PROFILE_KEY = 'cena.taste.profile';
export const PROFILE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

export const DEFAULT_PREFS: TastePrefs = { discovery: 50, obscurity: 50, language: 'mix', avoid: '' };

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* modo privado: fica só nesta sessão */
  }
}

/** null = a pessoa ainda não passou pelas perguntas. */
export function loadPrefs(): TastePrefs | null {
  const p = read<Partial<TastePrefs>>(PREFS_KEY);
  return p ? { ...DEFAULT_PREFS, ...p } : null; // preenche campos novos em prefs antigas
}
export const savePrefs = (p: TastePrefs) => write(PREFS_KEY, p);

export const loadProfile = () => read<TasteProfile>(PROFILE_KEY);
export const saveProfile = (p: TasteProfile) => write(PROFILE_KEY, p);
export function clearProfile() {
  try {
    localStorage.removeItem(PROFILE_KEY);
  } catch {
    /* ignore */
  }
}

export function tastePayload(prefs: TastePrefs | null, profile: TasteProfile | null): TastePayload | null {
  if (!prefs && !profile) return null;
  return { ...(prefs || DEFAULT_PREFS), artists: profile?.artists || [], tracks: profile?.tracks || [] };
}

export function obscurityLabel(o: number): string {
  if (o <= 15) return 'Só hits';
  if (o <= 40) return 'Mais conhecidas';
  if (o < 60) return 'Equilibrado';
  if (o < 85) return 'Mais lado B';
  return 'Bem lado B';
}

export function discoveryLabel(d: number): string {
  if (d <= 15) return 'Só o que eu conheço';
  if (d <= 40) return 'Mais do que eu já ouço';
  if (d < 60) return 'Meio a meio';
  if (d < 85) return 'Mais descobertas';
  return 'Me surpreenda';
}

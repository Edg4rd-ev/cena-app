import type { Scene } from '../scene/axes';

/** Uma trilha criada, guardada no navegador. */
export interface Trilha {
  id: string;
  createdAt: number;
  scene: Scene;
  extras: string;
  title: string;
  description: string;
  /** cover: capa do álbum, vem do Spotify quando a trilha é exportada */
  tracks: { title: string; artist: string; cover?: string }[];
  liked: number[];
  spotify?: { url: string; found: number; total: number };
}

const KEY = 'cena.library';
const MAX = 60;

export function loadLibrary(): Trilha[] {
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? (JSON.parse(raw) as Trilha[]) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function persist(list: Trilha[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX)));
  } catch {
    /* sem espaço ou modo privado: fica só nesta sessão */
  }
}

/** Insere ou atualiza (pelo id) e devolve a lista nova, mais recente primeiro. */
export function upsertTrilha(t: Trilha): Trilha[] {
  const list = [t, ...loadLibrary().filter((x) => x.id !== t.id)].sort((a, b) => b.createdAt - a.createdAt);
  persist(list);
  return list;
}

export function removeTrilha(id: string): Trilha[] {
  const list = loadLibrary().filter((x) => x.id !== id);
  persist(list);
  return list;
}

export const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

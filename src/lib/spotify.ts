// Spotify Web API com Authorization Code + PKCE, direto do navegador (sem client secret).
// Endpoints conferidos após as mudanças de fev/2026: POST /me/playlists e POST /playlists/{id}/items;
// /search aceita no máximo limit=10.

const CLIENT_ID = import.meta.env.VITE_SPOTIFY_CLIENT_ID as string | undefined;
/**
 * Para onde o Spotify devolve depois do login. O valor do .env só vale no mesmo domínio em que o
 * app está aberto: assim um VITE_SPOTIFY_REDIRECT_URI local (127.0.0.1) copiado para o deploy não
 * manda o usuário de volta para o computador de quem desenvolve. Fora disso: <domínio atual>/callback.
 * O endereço usado tem que estar cadastrado em Redirect URIs no dashboard do Spotify.
 */
const REDIRECT_URI = (() => {
  const fallback = `${location.origin}/callback`;
  const configured = import.meta.env.VITE_SPOTIFY_REDIRECT_URI as string | undefined;
  if (!configured) return fallback;
  try {
    return new URL(configured).origin === location.origin ? configured : fallback;
  } catch {
    return fallback;
  }
})();
const SCOPES = 'playlist-modify-private playlist-modify-public user-top-read user-read-recently-played';
const TASTE_SCOPES = ['user-top-read', 'user-read-recently-played'];
const API = 'https://api.spotify.com/v1';
const TOKEN_KEY = 'cena.spotify.token';
const VERIFIER_KEY = 'cena.spotify.verifier';
const STATE_KEY = 'cena.spotify.state';

interface Token {
  access_token: string;
  refresh_token?: string;
  expires_at: number;
  scope?: string;
}

export interface FoundTrack {
  uri: string;
  name: string;
  artist: string;
  /** capa do álbum (a menor com pelo menos 120px, para ficar nítida em tela retina) */
  image?: string;
  /** posição da faixa na trilha */
  index: number;
}

export const spotifyConfigured = Boolean(CLIENT_ID);

/** 403: em modo de desenvolvimento a conta não está entre as liberadas no dashboard do app. */
export class SpotifyForbidden extends Error {}

function b64url(bytes: ArrayBuffer | Uint8Array): string {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let s = '';
  arr.forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function randomString(bytes = 48): string {
  return b64url(crypto.getRandomValues(new Uint8Array(bytes)));
}

function readToken(): Token | null {
  try {
    const raw = localStorage.getItem(TOKEN_KEY);
    return raw ? (JSON.parse(raw) as Token) : null;
  } catch {
    return null;
  }
}

function saveToken(
  t: { access_token: string; refresh_token?: string; expires_in: number; scope?: string },
  previous?: Token | null,
) {
  const token: Token = {
    access_token: t.access_token,
    refresh_token: t.refresh_token || previous?.refresh_token,
    expires_at: Date.now() + (t.expires_in - 60) * 1000,
    scope: t.scope ?? previous?.scope,
  };
  try {
    localStorage.setItem(TOKEN_KEY, JSON.stringify(token));
  } catch {
    /* modo privado: segue só em memória nesta sessão */
  }
  memoryToken = token;
}

let memoryToken: Token | null = null;

export function isLoggedIn(): boolean {
  return Boolean(memoryToken || readToken());
}

/** true se o login atual já autorizou a leitura do que a pessoa ouve. */
export function canReadTaste(): boolean {
  const scope = (memoryToken || readToken())?.scope?.split(' ') || [];
  return TASTE_SCOPES.every((s) => scope.includes(s));
}

export function logout() {
  memoryToken = null;
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignore */
  }
}

export async function login(): Promise<void> {
  if (!CLIENT_ID) throw new Error('VITE_SPOTIFY_CLIENT_ID não configurado no .env');
  const verifier = randomString(64);
  const challenge = b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
  const state = randomString(16);
  sessionStorage.setItem(VERIFIER_KEY, verifier);
  sessionStorage.setItem(STATE_KEY, state);
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: CLIENT_ID,
    scope: SCOPES,
    redirect_uri: REDIRECT_URI,
    code_challenge_method: 'S256',
    code_challenge: challenge,
    state,
  });
  location.assign(`https://accounts.spotify.com/authorize?${params}`);
}

/** Chame quando a URL atual for o redirect. Devolve true se trocou o código por token. */
export async function handleCallback(): Promise<boolean> {
  const url = new URL(location.href);
  const code = url.searchParams.get('code');
  const error = url.searchParams.get('error');
  const state = url.searchParams.get('state');
  history.replaceState(null, '', '/');
  if (error) throw new Error(error === 'access_denied' ? 'Você cancelou o login no Spotify.' : `Spotify: ${error}`);
  if (!code) return false;
  if (state !== sessionStorage.getItem(STATE_KEY)) throw new Error('Login inválido (state não confere). Tente de novo.');
  const verifier = sessionStorage.getItem(VERIFIER_KEY);
  if (!verifier || !CLIENT_ID) throw new Error('Sessão de login perdida. Tente de novo.');

  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: REDIRECT_URI,
      client_id: CLIENT_ID,
      code_verifier: verifier,
    }),
  });
  if (!res.ok) throw new Error(`Falha no login do Spotify (${res.status}).`);
  saveToken(await res.json());
  sessionStorage.removeItem(VERIFIER_KEY);
  sessionStorage.removeItem(STATE_KEY);
  return true;
}

async function accessToken(): Promise<string> {
  const t = memoryToken || readToken();
  if (!t) throw new Error('NOT_LOGGED_IN');
  if (Date.now() < t.expires_at) return t.access_token;
  if (!t.refresh_token || !CLIENT_ID) throw new Error('NOT_LOGGED_IN');
  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: t.refresh_token, client_id: CLIENT_ID }),
  });
  if (!res.ok) {
    logout();
    throw new Error('NOT_LOGGED_IN');
  }
  saveToken(await res.json(), t);
  return (memoryToken as Token | null)?.access_token ?? '';
}

async function sp<T>(path: string, init: RequestInit = {}, retry = 2): Promise<T> {
  const token = await accessToken();
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...(init.headers || {}) },
  });
  if (res.status === 429 && retry > 0) {
    const wait = Number(res.headers.get('Retry-After') || '2');
    await new Promise((r) => setTimeout(r, Math.min(wait, 10) * 1000));
    return sp<T>(path, init, retry - 1);
  }
  if (res.status === 401) {
    logout();
    throw new Error('NOT_LOGGED_IN');
  }
  if (res.status === 403) {
    // Modo de desenvolvimento: só o dono + até 5 contas cadastradas em User Management no dashboard.
    throw new SpotifyForbidden('O Spotify recusou esta conta (403). O Cena ainda está em teste no Spotify e só funciona para contas liberadas pelo dono do app: peça para ser adicionado.');
  }
  if (!res.ok) throw new Error(`Spotify ${res.status} em ${path.split('?')[0]}`);
  return (res.status === 204 ? undefined : await res.json()) as T;
}

interface SearchResponse {
  tracks: { items: { uri: string; name: string; artists: { name: string }[]; album: { images: { url: string; width: number | null }[] } }[] };
}

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

function pickCover(images: { url: string; width: number | null }[]): string | undefined {
  const bySize = [...images].sort((a, b) => (a.width || 0) - (b.width || 0));
  return (bySize.find((i) => (i.width || 0) >= 120) || bySize.at(-1))?.url;
}

async function findOne(title: string, artist: string, index: number): Promise<FoundTrack | null> {
  const queries = [`track:${title} artist:${artist}`, `${title} ${artist}`];
  for (const q of queries) {
    const data = await sp<SearchResponse>(`/search?${new URLSearchParams({ q, type: 'track', limit: '5' })}`);
    const items = data.tracks?.items || [];
    const a = norm(artist);
    const hit = items.find((it) => it.artists.some((ar) => norm(ar.name).includes(a) || a.includes(norm(ar.name)))) || items[0];
    if (hit) {
      return { uri: hit.uri, name: hit.name, artist: hit.artists.map((x) => x.name).join(', '), image: pickCover(hit.album.images), index };
    }
  }
  return null;
}

/** Busca as faixas em lotes pequenos para não esbarrar no limite de requisições. */
export async function resolveTracks(
  tracks: { title: string; artist: string }[],
  onProgress?: (done: number, total: number) => void,
): Promise<FoundTrack[]> {
  const found: (FoundTrack | null)[] = new Array(tracks.length).fill(null);
  let done = 0;
  const batch = 4;
  for (let i = 0; i < tracks.length; i += batch) {
    await Promise.all(
      tracks.slice(i, i + batch).map(async (t, j) => {
        found[i + j] = await findOne(t.title, t.artist, i + j).catch((e: Error) => {
          if (e.message === 'NOT_LOGGED_IN' || e.message.startsWith('O Spotify recusou')) throw e;
          return null;
        });
        onProgress?.(++done, tracks.length);
      }),
    );
  }
  const seen = new Set<string>();
  return found.filter((t): t is FoundTrack => !!t && !seen.has(t.uri) && !!seen.add(t.uri));
}

export async function createPlaylist(name: string, description: string, uris: string[]): Promise<string> {
  const pl = await sp<{ id: string; external_urls: { spotify: string } }>('/me/playlists', {
    method: 'POST',
    body: JSON.stringify({ name, description: description.replace(/\s+/g, ' ').slice(0, 300), public: false }),
  });
  for (let i = 0; i < uris.length; i += 100) {
    await sp(`/playlists/${pl.id}/items`, { method: 'POST', body: JSON.stringify({ uris: uris.slice(i, i + 100) }) });
  }
  return pl.external_urls.spotify;
}

// ---------- Gosto musical ----------

export interface TasteProfile {
  artists: string[];
  /** foto de cada artista (só os que vieram dos rankings do Spotify; perfis antigos não têm) */
  photos?: Record<string, string>;
  tracks: string[];
  updatedAt: number;
}

interface Artist { name: string; images?: { url: string; width: number | null }[] }
interface Track { name: string; artists: Artist[] }

/** Lê top artistas/faixas (4 semanas, 6 meses, 1 ano) e as últimas tocadas, e resume num perfil curto. */
export async function fetchTasteProfile(): Promise<TasteProfile> {
  const top = <T>(type: 'artists' | 'tracks', range: string) =>
    sp<{ items: T[] }>(`/me/top/${type}?time_range=${range}&limit=50`).then((r) => r.items || []);
  const [aShort, aMed, aLong, tShort, tMed, recent] = await Promise.all([
    top<Artist>('artists', 'short_term'),
    top<Artist>('artists', 'medium_term'),
    top<Artist>('artists', 'long_term'),
    top<Track>('tracks', 'short_term'),
    top<Track>('tracks', 'medium_term'),
    sp<{ items: { track: Track }[] }>('/me/player/recently-played?limit=50').then((r) => (r.items || []).map((i) => i.track)),
  ]);

  // Pontua artistas: posição no ranking de cada período + aparições nas faixas
  const score = new Map<string, number>();
  const add = (name: string, pts: number) => name && score.set(name, (score.get(name) || 0) + pts);
  for (const [list, weight] of [[aShort, 1.2], [aMed, 1], [aLong, 0.8]] as const) {
    list.forEach((a, i) => add(a.name, weight * (50 - i)));
  }
  for (const t of [...tShort, ...tMed, ...recent]) add(t.artists[0]?.name, 8);
  const artists = [...score.entries()].sort((a, b) => b[1] - a[1]).map(([n]) => n).slice(0, 40);

  const seen = new Set<string>();
  const tracks: string[] = [];
  for (const t of [...tShort, ...tMed, ...recent]) {
    const line = `${t.name} — ${t.artists.map((a) => a.name).join(', ')}`;
    if (!seen.has(line)) {
      seen.add(line);
      tracks.push(line);
    }
  }
  // fotos: a menor com pelo menos 120px (o avatar tem 40px; nítido em tela retina)
  const photos: Record<string, string> = {};
  for (const a of [...aShort, ...aMed, ...aLong]) {
    if (photos[a.name] || !artists.slice(0, 10).includes(a.name)) continue;
    const url = pickCover(a.images || []);
    if (url) photos[a.name] = url;
  }
  return { artists, photos, tracks: tracks.slice(0, 25), updatedAt: Date.now() };
}

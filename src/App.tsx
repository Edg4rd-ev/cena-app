import { useCallback, useEffect, useRef, useState } from 'react';
import type { Scene } from './scene/axes';
import { curate } from './lib/api';
import * as spotify from './lib/spotify';
import { clearProfile, DEFAULT_PREFS, loadPrefs, loadProfile, PROFILE_MAX_AGE, savePrefs, saveProfile, tastePayload, type TastePrefs } from './lib/taste';
import { loadLibrary, newId, removeTrilha, upsertTrilha, type Trilha as TrilhaT } from './lib/library';
import { Home } from './screens/Home';
import { Build, randomScene, type BuildMode } from './screens/Build';
import { Trilha, type ExportState } from './screens/Trilha';
import { Filters, type FilterTab } from './Filters';

type View =
  | { name: 'home' }
  | { name: 'build'; mode: BuildMode; scene?: Scene; extras?: string; editId?: string; key: number }
  | { name: 'trilha'; id: string };

const PENDING_KEY = 'cena.pending';
const AFTER_LOGIN_KEY = 'cena.afterLogin';

export default function App() {
  const [library, setLibrary] = useState<TrilhaT[]>(loadLibrary);
  const [draft, setDraft] = useState<TrilhaT | null>(null);
  const [view, setView] = useState<View>({ name: 'home' });
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [failed, setFailed] = useState<{ id: string; message: string } | null>(null);
  const [exp, setExp] = useState<{ id: string; state: ExportState } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [prefs, setPrefs] = useState<TastePrefs | null>(loadPrefs);
  const [profile, setProfile] = useState(loadProfile);
  const [tasteBusy, setTasteBusy] = useState(false);
  const [filters, setFilters] = useState<FilterTab | null>(() => (loadPrefs() === null ? 'desc' : null));
  const autoExport = useRef(false);

  const go = (v: View) => {
    setView(v);
    window.scrollTo(0, 0);
  };
  const openBuild = (mode: BuildMode, scene?: Scene, extras?: string, editId?: string) => go({ name: 'build', mode, scene, extras, editId, key: Date.now() });

  // Erros somem sozinhos
  useEffect(() => {
    if (!error) return;
    const t = window.setTimeout(() => setError(null), 6000);
    return () => window.clearTimeout(t);
  }, [error]);

  const save = useCallback((t: TrilhaT) => setLibrary(upsertTrilha(t)), []);

  // ---------- Gosto ----------
  const refreshProfile = useCallback(async () => {
    setTasteBusy(true);
    try {
      const p = await spotify.fetchTasteProfile();
      saveProfile(p);
      setProfile(p);
    } catch (e) {
      const msg = (e as Error).message;
      setError(msg === 'NOT_LOGGED_IN' ? 'Entre no Spotify de novo para ler o seu gosto.' : msg);
    } finally {
      setTasteBusy(false);
    }
  }, []);

  const connectSpotify = useCallback(async () => {
    setError(null);
    if (spotify.isLoggedIn() && spotify.canReadTaste()) return refreshProfile();
    sessionStorage.setItem(AFTER_LOGIN_KEY, 'taste');
    await spotify.login();
  }, [refreshProfile]);

  useEffect(() => {
    const p = loadProfile();
    if (p && Date.now() - p.updatedAt > PROFILE_MAX_AGE && spotify.isLoggedIn() && spotify.canReadTaste()) {
      spotify.fetchTasteProfile().then((np) => { saveProfile(np); setProfile(np); }).catch(() => {});
    }
  }, []);

  // ---------- Curadoria ----------
  const startCurate = useCallback(async (scene: Scene, extras: string, keepId?: string) => {
    const prev = keepId ? loadLibrary().find((t) => t.id === keepId) : undefined;
    const base: TrilhaT = {
      id: prev?.id || newId(),
      createdAt: prev?.createdAt || Date.now(),
      scene, extras, title: '', description: '', tracks: [], liked: [],
    };
    setDraft(base);
    setFailed(null);
    setLoadingId(base.id);
    setExp(null);
    setError(null);
    go({ name: 'trilha', id: base.id });
    try {
      const c = await curate(scene, extras, tastePayload(prefs, profile));
      const full: TrilhaT = { ...base, title: c.title, description: c.description, tracks: c.tracks };
      save(full);
      setDraft(null);
    } catch (e) {
      setFailed({ id: base.id, message: (e as Error).message });
    } finally {
      setLoadingId(null);
    }
  }, [prefs, profile, save]);

  // ---------- Spotify ----------
  const exportToSpotify = useCallback(async (t: TrilhaT) => {
    setError(null);
    const set = (state: ExportState) => setExp({ id: t.id, state });
    if (!spotify.isLoggedIn()) {
      sessionStorage.setItem(PENDING_KEY, t.id);
      await spotify.login();
      return;
    }
    try {
      set({ status: 'resolving', done: 0, total: t.tracks.length });
      const found = await spotify.resolveTracks(t.tracks, (done, total) => set({ status: 'resolving', done, total }));
      if (!found.length) throw new Error('Nenhuma faixa encontrada no Spotify.');
      set({ status: 'creating' });
      const url = await spotify.createPlaylist(t.title, t.description, found.map((x) => x.uri));
      set({ status: 'done', url, found: found.length, total: t.tracks.length });
      const covers = new Map(found.map((x) => [x.index, x.image]));
      save({
        ...t,
        tracks: t.tracks.map((x, i) => ({ ...x, cover: covers.get(i) ?? x.cover })),
        spotify: { url, found: found.length, total: t.tracks.length },
      });
    } catch (e) {
      const msg = (e as Error).message;
      if (msg === 'NOT_LOGGED_IN') {
        sessionStorage.setItem(PENDING_KEY, t.id);
        await spotify.login();
        return;
      }
      set({ status: 'error', message: msg });
    }
  }, [save]);

  // Volta do login do Spotify
  useEffect(() => {
    if (location.pathname !== '/callback') return;
    (async () => {
      try {
        const ok = await spotify.handleCallback();
        if (sessionStorage.getItem(AFTER_LOGIN_KEY) === 'taste') {
          sessionStorage.removeItem(AFTER_LOGIN_KEY);
          setFilters('sp');
          if (ok) refreshProfile();
          return;
        }
        const id = sessionStorage.getItem(PENDING_KEY);
        sessionStorage.removeItem(PENDING_KEY);
        const t = id && loadLibrary().find((x) => x.id === id);
        if (!t) return;
        go({ name: 'trilha', id: t.id });
        if (ok && !autoExport.current) {
          autoExport.current = true;
          exportToSpotify(t);
        }
      } catch (e) {
        setError((e as Error).message);
      }
    })();
  }, [exportToSpotify, refreshProfile]);

  const current = view.name === 'trilha' ? library.find((t) => t.id === view.id) || (draft?.id === view.id ? draft : null) : null;

  return (
    <div className="app">
      {view.name === 'home' && (
        <Home
          library={library}
          onOpen={(id) => { setExp(null); go({ name: 'trilha', id }); }}
          onNew={() => openBuild('escolher')}
          onDescribe={() => openBuild('descrever')}
          onSurprise={() => openBuild('escolher', randomScene())}
          onFilters={(tab) => setFilters((tab as FilterTab) || 'desc')}
        />
      )}

      {view.name === 'build' && (
        <Build
          key={view.key}
          initialScene={view.scene}
          initialExtras={view.extras}
          initialMode={view.mode}
          onBack={() => go(view.editId ? { name: 'trilha', id: view.editId } : { name: 'home' })}
          onDone={(scene, extras) => startCurate(scene, extras, view.editId)}
          onError={setError}
        />
      )}

      {view.name === 'trilha' && current && (
        <Trilha
          key={current.id}
          trilha={current}
          loading={loadingId === current.id}
          failed={failed?.id === current.id && !current.tracks.length ? failed.message : null}
          exp={exp?.id === current.id ? exp.state : { status: 'idle' }}
          onBack={() => go({ name: 'home' })}
          onExport={() => exportToSpotify(current)}
          onRegenerate={() => startCurate(current.scene, current.extras, current.id)}
          onEditScene={() => openBuild('escolher', current.scene, current.extras, current.id)}
          onFilters={() => setFilters('desc')}
          onDelete={() => { setLibrary(removeTrilha(current.id)); go({ name: 'home' }); }}
          onLike={(i) => save({ ...current, liked: current.liked.includes(i) ? current.liked.filter((x) => x !== i) : [...current.liked, i] })}
        />
      )}
      {view.name === 'trilha' && !current && (
        <div className="screen center-msg">
          <p className="q-sub">Essa trilha não existe mais.</p>
          <button className="white-pill" onClick={() => go({ name: 'home' })}>Voltar</button>
        </div>
      )}

      {filters && (
        <Filters
          initialTab={filters}
          prefs={prefs}
          profile={profile}
          spotifyBusy={tasteBusy}
          spotifyAvailable={spotify.spotifyConfigured}
          onConnect={connectSpotify}
          onForget={() => { clearProfile(); setProfile(null); }}
          onApply={(p) => { savePrefs(p); setPrefs(p); setFilters(null); }}
          onClose={() => {
            if (!prefs) { savePrefs(DEFAULT_PREFS); setPrefs(DEFAULT_PREFS); }
            setFilters(null);
          }}
        />
      )}

      {error && (
        <div className="toast err top enter" role="alert">
          <span>{error}</span>
          <button className="toast-x" aria-label="Fechar aviso" onClick={() => setError(null)}>×</button>
        </div>
      )}
    </div>
  );
}

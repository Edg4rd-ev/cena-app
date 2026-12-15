import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { DEFAULT_PREFS, type Language, type TastePrefs } from './lib/taste';
import type { TasteProfile } from './lib/spotify';
import { I, Icon } from './ui';

export type FilterTab = 'desc' | 'pop' | 'lang' | 'avoid' | 'sp';

interface Props {
  initialTab: FilterTab;
  prefs: TastePrefs | null;
  profile: TasteProfile | null;
  spotifyBusy: boolean;
  spotifyAvailable: boolean;
  onConnect: () => void;
  onForget: () => void;
  onApply: (p: TastePrefs) => void;
  onClose: () => void;
}

const TABS: { id: FilterTab; label: string; sub: string; icon: string }[] = [
  { id: 'desc', label: 'Descoberta', sub: 'Quanto da trilha vem de quem você já ouve.', icon: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15.5 8.5l-2 5-5 2 2-5z' },
  { id: 'pop', label: 'Popularidade', sub: 'Hits que todo mundo canta ou o lado B.', icon: 'M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-6 1-9z' },
  { id: 'lang', label: 'Idioma', sub: 'De onde vêm as músicas.', icon: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9s1-6.5 3.5-9z' },
  { id: 'avoid', label: 'Nunca tocar', sub: 'Gêneros ou artistas que ficam de fora.', icon: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM5.6 5.6l12.8 12.8' },
  { id: 'sp', label: 'Seu Spotify', sub: 'De onde a IA tira o seu gosto.', icon: I.note },
];

const STOPS: Record<'desc' | 'pop', [string, string][]> = {
  desc: [['Só o que eu conheço', 'seus artistas, do começo ao fim'], ['Mais do que eu ouço', 'poucas novidades'], ['Meio a meio', 'metade conhecida, metade nova'], ['Mais descobertas', 'gente parecida com você'], ['Me surpreenda', 'quase tudo novo']],
  pop: [['Só hits', 'as mais tocadas'], ['Mais conhecidas', 'poucas surpresas'], ['Equilibrado', 'um pouco de cada'], ['Mais lado B', 'faixas de álbum'], ['Bem lado B', 'raridades e nichos']],
};

const LANGS: { id: Language; label: string; hint: string; icon: string }[] = [
  { id: 'br', label: 'Mais BR', hint: 'pelo menos 2 de cada 3', icon: 'M4 21V4M4 4h12l-2 4 2 4H4' },
  { id: 'mix', label: 'Misturado', hint: 'o que a cena pedir', icon: 'M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5' },
  { id: 'intl', label: 'Mais gringa', hint: 'pelo menos 2 de cada 3', icon: 'M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20' },
];

const toIdx = (v: number) => Math.min(4, Math.max(0, Math.round(v / 25)));
const splitAvoid = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean);
const COLORS = ['#86efc6', '#f7d774', '#f08a8a', '#b7aef0', '#9fd3f0'];

function ago(ts: number): string {
  const days = Math.floor((Date.now() - ts) / 86_400_000);
  return days <= 0 ? 'hoje' : days === 1 ? 'ontem' : `há ${days} dias`;
}

export function Filters({ initialTab, prefs, profile, spotifyBusy, spotifyAvailable, onConnect, onForget, onApply, onClose }: Props) {
  const [tab, setTabRaw] = useState<FilterTab>(initialTab);
  const [dir, setDir] = useState<'from-down' | 'from-up'>('from-down');
  const setTab = (next: FilterTab) => {
    setDir(TABS.findIndex((x) => x.id === next) < TABS.findIndex((x) => x.id === tab) ? 'from-up' : 'from-down');
    setTabRaw(next);
  };
  const [draft, setDraft] = useState<TastePrefs>(prefs || DEFAULT_PREFS);
  const [newAvoid, setNewAvoid] = useState('');
  const [leaving, setLeaving] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const idx = TABS.findIndex((t) => t.id === tab);
  const sec = TABS[idx];
  const avoid = splitAvoid(draft.avoid);

  const close = (apply: boolean) => {
    setLeaving(true);
    window.setTimeout(() => (apply ? onApply(draft) : onClose()), 300);
  };

  useEffect(() => {
    panel.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close(false);
    panel.current?.addEventListener('keydown', onKey);
    const el = panel.current;
    return () => el?.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addAvoid = () => {
    const v = newAvoid.trim();
    if (!v || avoid.some((a) => a.toLowerCase() === v.toLowerCase())) return setNewAvoid('');
    setDraft((d) => ({ ...d, avoid: [...avoid, v].join(', ').slice(0, 200) }));
    setNewAvoid('');
  };

  const stopKey = tab === 'desc' ? 'discovery' : 'obscurity';
  const stopVal = tab === 'desc' || tab === 'pop' ? toIdx(draft[stopKey]) : 0;

  return (
    <div className={leaving ? 'filters leaving' : 'filters'} role="dialog" aria-modal="true" aria-label="Filtros da trilha">
      <button className="filters-scrim" aria-label="Fechar filtros" onClick={() => close(false)} />
      <button className="float-btn filters-close" aria-label="Fechar filtros" onClick={() => close(false)}><Icon d={I.close} size={18} stroke={2.6} /></button>

      <div className="filters-sheet" ref={panel} tabIndex={-1} style={{ '--i': idx } as CSSProperties}>
        <div className="filters-bg" aria-hidden="true" />
        <div className="vtab-indicator" aria-hidden="true"><span /></div>
        <div className="vtabs" role="tablist" aria-orientation="vertical" aria-label="Filtros">
          {TABS.map((t, n) => (
            <button key={t.id} style={{ '--n': n } as CSSProperties} role="tab" aria-selected={t.id === tab} aria-label={t.label} className={t.id === tab ? 'vtab on' : 'vtab'} onClick={() => setTab(t.id)}>
              <Icon d={t.icon} size={24} />
            </button>
          ))}
        </div>

        <div className="filters-body">
          <div className="filters-head">
            <span className="eyebrow">Filtros da trilha</span>
            <h2 className="display">{sec.label}</h2>
            <span className="q-sub">{sec.sub}</span>
          </div>

          <div className={`filters-pane ${dir}`} key={tab}>
          {(tab === 'desc' || tab === 'pop') && (
            <div className="stops" style={{ '--v': stopVal } as CSSProperties}>
              <i className="stops-track" aria-hidden="true" />
              <i className="stops-fill" aria-hidden="true" />
              <i className="stops-knob" aria-hidden="true" />
              <div role="radiogroup" aria-label={sec.label}>
                {STOPS[tab].map(([label, hint], i) => (
                  <button key={label} role="radio" aria-checked={i === stopVal} className={i === stopVal ? 'stop on' : 'stop'} onClick={() => setDraft((d) => ({ ...d, [stopKey]: i * 25 }))}>
                    <span className="stop-label">{label}</span>
                    <span className="stop-hint">{hint}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {tab === 'lang' && (
            <div className="langs" role="radiogroup" aria-label="Idioma">
              {LANGS.map((l) => {
                const on = draft.language === l.id;
                return (
                  <button key={l.id} role="radio" aria-checked={on} className={on ? 'lang on' : 'lang'} onClick={() => setDraft((d) => ({ ...d, language: l.id }))}>
                    <span className="lang-tile"><Icon d={l.icon} size={26} stroke={2} /></span>
                    <span className="lang-text"><span className="lang-label">{l.label}</span><span className="stop-hint">{l.hint}</span></span>
                  </button>
                );
              })}
            </div>
          )}

          {tab === 'avoid' && (
            <div className="avoid">
              <div className="chips">
                {avoid.map((a) => (
                  <button key={a} className="chip" aria-label={`Tirar ${a} da lista`} onClick={() => setDraft((d) => ({ ...d, avoid: avoid.filter((x) => x !== a).join(', ') }))}>
                    {a}<Icon d={I.close} size={14} stroke={3} style={{ color: '#f08a8a' }} />
                  </button>
                ))}
                {!avoid.length && <span className="q-sub">Nada por enquanto.</span>}
              </div>
              <form className="add-row" onSubmit={(e) => { e.preventDefault(); addAvoid(); }}>
                <label className="sr-only" htmlFor="avoid-input">Adicionar gênero ou artista</label>
                <input id="avoid-input" value={newAvoid} maxLength={60} onChange={(e) => setNewAvoid(e.target.value)} placeholder="gênero ou artista" />
                <button type="submit" className="add-btn" aria-label="Adicionar"><Icon d={I.plus} size={18} stroke={2.8} /></button>
              </form>
            </div>
          )}

          {tab === 'sp' && (
            <div className="sp-card">
              {profile ? (
                <>
                  <div className="avatars">
                    {profile.artists.slice(0, 5).map((a, i) => (
                      <span key={a} title={a} style={{ background: COLORS[i] }}>
                        {a.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase()}
                        {profile.photos?.[a] && <img src={profile.photos[a]} alt="" loading="lazy" decoding="async" onError={(e) => e.currentTarget.remove()} />}
                      </span>
                    ))}
                  </div>
                  <span className="sp-text">Lido {ago(profile.updatedAt)}: {profile.artists.slice(0, 3).join(', ')}{profile.artists.length > 3 ? ` e mais ${profile.artists.length - 3}` : ''}.</span>
                  <div className="sp-actions">
                    <button className="outline-btn mint" disabled={spotifyBusy} onClick={onConnect}>{spotifyBusy ? 'Lendo…' : 'Atualizar'}</button>
                    <button className="text-btn" disabled={spotifyBusy} onClick={onForget}>Esquecer</button>
                  </div>
                </>
              ) : (
                <>
                  <span className="sp-text">Leia o que você mais ouve (últimas semanas, meses e ano) para a IA partir disso.</span>
                  <button className="outline-btn mint" disabled={spotifyBusy || !spotifyAvailable} onClick={onConnect}>
                    {!spotifyAvailable ? 'Configure o Spotify no .env' : spotifyBusy ? 'Lendo o seu Spotify…' : 'Conectar Spotify'}
                  </button>
                </>
              )}
            </div>
          )}

          </div>

          <div className="filters-foot">
            <button className="text-btn" onClick={() => setDraft(DEFAULT_PREFS)}>Limpar</button>
            <button className="white-pill grow" onClick={() => close(true)}>Aplicar</button>
          </div>
        </div>
      </div>
    </div>
  );
}

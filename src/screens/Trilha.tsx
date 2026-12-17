import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { Trilha as TrilhaT } from '../lib/library';
import { AXES, LABEL } from '../scene/axes';
import { Scene as SceneView } from '../scene/Scene';
import { ICON, OPTION_COLORS } from '../scene/palette';
import { I, Icon, NotchBar } from '../ui';

export type ExportState =
  | { status: 'idle' }
  | { status: 'resolving'; done: number; total: number }
  | { status: 'creating' }
  | { status: 'done'; url: string; found: number; total: number }
  | { status: 'error'; message: string };

interface Props {
  trilha: TrilhaT;
  loading: boolean;
  failed: string | null;
  exp: ExportState;
  onBack: () => void;
  onExport: () => void;
  onRegenerate: () => void;
  onEditScene: () => void;
  onFilters: () => void;
  onDelete: () => void;
  onLike: (i: number) => void;
}

/** Compartilha título, faixas e link do Spotify (quando houver). */
async function share(t: TrilhaT, url?: string) {
  const text = `${t.title}\n${t.tracks.slice(0, 10).map((x, i) => `${i + 1}. ${x.title} — ${x.artist}`).join('\n')}${t.tracks.length > 10 ? '\n…' : ''}`;
  try {
    if (navigator.share) await navigator.share({ title: t.title, text, url });
    else await navigator.clipboard.writeText(url ? `${text}\n${url}` : text);
  } catch {
    /* a pessoa cancelou */
  }
}

const AXIS_NAME: Record<string, string> = { hora: 'Hora', ceu: 'Céu', ar: 'Ar', lugar: 'Lugar', humor: 'Humor' };
const TRACK_COLORS = ['#86efc6', '#f7d774', '#f08a8a', '#b7aef0', '#9fd3f0'];

export function Trilha({ trilha, loading, failed, exp, onBack, onExport, onRegenerate, onEditScene, onFilters, onDelete, onLike }: Props) {
  const [tab, setTab] = useState<'faixas' | 'cena'>('faixas');
  const [menu, setMenu] = useState(false);
  // aviso "Criada": aparece só quando a exportação termina agora, fica 2 s e some com fade
  const [toast, setToast] = useState<'off' | 'on' | 'leaving'>('off');
  const lastStatus = useRef(exp.status);
  useEffect(() => {
    const was = lastStatus.current;
    lastStatus.current = exp.status;
    if (exp.status !== 'done' || was === 'done') return;
    setToast('on');
    const fade = setTimeout(() => setToast('leaving'), 2000);
    const off = setTimeout(() => setToast('off'), 2300);
    return () => {
      clearTimeout(fade);
      clearTimeout(off);
    };
  }, [exp.status]);
  const busy = exp.status === 'resolving' || exp.status === 'creating';
  const saved = trilha.spotify;
  const doneUrl = exp.status === 'done' ? exp.url : saved?.url;
  const progress = exp.status === 'resolving' ? exp.done / Math.max(1, exp.total) : exp.status === 'creating' ? 1 : 0;

  return (
    <div className="screen trilha">
      <div className="trilha-cover"><SceneView scene={trilha.scene} label={`Capa da cena: ${AXES.map((a) => trilha.scene[a.key] && LABEL[trilha.scene[a.key]!]).filter(Boolean).join(', ') || 'cena livre'}`} /></div>
      <div className="trilha-top">
        <button className="float-btn" aria-label="Voltar para suas trilhas" onClick={onBack}><Icon d={I.back} size={18} stroke={2.6} /></button>
        <button className="float-btn" aria-label="Mais opções" aria-expanded={menu} onClick={() => setMenu((m) => !m)}><Icon d={I.more} size={20} fill="currentColor" stroke={0} /></button>
        {menu && (
          <div className="pop enter" role="menu">
            <button role="menuitem" onClick={() => { setMenu(false); onDelete(); }}><Icon d={I.trash} size={18} />Apagar trilha</button>
          </div>
        )}
      </div>

      <div className="panel-tabs" role="tablist" aria-label="Seções da trilha" style={{ '--i': tab === 'faixas' ? 0 : 1 } as CSSProperties}>
        <div className="panel-tab-indicator" aria-hidden="true"><span /></div>
        <button role="tab" aria-selected={tab === 'faixas'} className={tab === 'faixas' ? 'panel-tab on' : 'panel-tab'} onClick={() => setTab('faixas')}>Faixas</button>
        <button role="tab" aria-selected={tab === 'cena'} className={tab === 'cena' ? 'panel-tab on' : 'panel-tab'} onClick={() => setTab('cena')}>A cena</button>
      </div>

      <div className="trilha-panel">
        <div className="trilha-head">
          <h1 className="display sm">{loading ? 'Ouvindo a sua cena…' : failed ? 'A trilha não veio' : trilha.title || 'Sua cena'}</h1>
          {!loading && trilha.description && <p className="q-sub">{trilha.description}</p>}
        </div>

        {tab === 'faixas' && (
          <div className="enter trilha-body" key="faixas">
            {failed && !loading ? (
              <div className="failed">
                <p className="q-sub">{failed}</p>
                <button className="white-pill" onClick={onRegenerate}><Icon d={I.refresh} size={16} stroke={2.6} />Tentar de novo</button>
              </div>
            ) : loading ? (
              <ol className="tracks">
                {Array.from({ length: 6 }, (_, i) => <li key={i} className="track skeleton" style={{ animationDelay: `${i * 0.12}s` }}><span className="trail-bar" /><span className="sk-lines"><i /><i /></span></li>)}
              </ol>
            ) : (
              <>
                <div className="tracks-meta">
                  <span><Icon d={I.note} size={18} />{trilha.tracks.length} faixas</span>
                  {saved && <span className="mint">no Spotify · {saved.found} de {saved.total}</span>}
                </div>
                <ol className="tracks">
                  {trilha.tracks.map((t, i) => {
                    const liked = trilha.liked.includes(i);
                    return (
                      <li key={`${t.title}-${i}`} className="track">
                        {t.cover ? (
                          <img className="track-cover" src={t.cover} alt="" loading="lazy" decoding="async" />
                        ) : (
                          <span className="trail-bar" style={{ background: TRACK_COLORS[i % TRACK_COLORS.length] }} />
                        )}
                        <span className="track-text">
                          <span className="track-title">{t.title}</span>
                          <span className="track-artist">{t.artist}</span>
                        </span>
                        <button className={liked ? 'heart on' : 'heart'} aria-label={`Gostei de ${t.title}`} aria-pressed={liked} onClick={() => onLike(i)}>
                          <Icon d={I.heart} size={20} stroke={2} fill={liked ? 'currentColor' : 'none'} />
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </>
            )}
          </div>
        )}

        {tab === 'cena' && (
          <div className="enter axes-grid" key="cena">
            {AXES.map((a) => {
              const v = trilha.scene[a.key];
              return (
                <div key={a.key} className="axis-tile">
                  <span className="axis-icon" style={{ background: v ? OPTION_COLORS[v]?.a : '#393b42' }}><Icon d={ICON[(v || a.key) as keyof typeof ICON]} size={22} stroke={2} /></span>
                  <span className="axis-text"><span className="eyebrow">{AXIS_NAME[a.key]}</span><span className="axis-value">{v ? LABEL[v] : 'livre'}</span></span>
                </div>
              );
            })}
            <button className="axis-edit" onClick={onEditScene}><Icon d={I.refresh} size={16} stroke={2.4} />Montar de novo</button>
          </div>
        )}
      </div>

      {exp.status === 'done' && toast !== 'off' && (
        <div className={toast === 'leaving' ? 'toast leave' : 'toast enter'} role="status">
          <Icon d={I.check} size={20} stroke={2.6} style={{ color: '#1f9e6f' }} />
          <span>Criada · {exp.found} de {exp.total} faixas</span>
          <a href={exp.url} target="_blank" rel="noreferrer">Abrir</a>
        </div>
      )}
      {exp.status === 'error' && <div className="toast err enter" role="alert"><span>{exp.message}</span></div>}

      <NotchBar
        label="Ações da trilha"
        left={<>
          <button className="bar-btn" aria-label="Outra trilha para esta cena" disabled={loading || busy} onClick={onRegenerate}><Icon d={I.refresh} size={23} stroke={2.3} /></button>
          <button className="bar-btn" aria-label="Editar a cena" onClick={onEditScene}><Icon d={I.pen} size={23} stroke={2.3} /></button>
        </>}
        center={doneUrl && !busy ? (
          <a className="notch-btn done" href={doneUrl} target="_blank" rel="noreferrer" aria-label="Abrir a playlist no Spotify"><Icon d={I.arrowOut} size={26} stroke={2.6} /></a>
        ) : (
          <button className={busy ? 'notch-btn busy' : 'notch-btn cta'} aria-label={busy ? 'Criando a playlist' : 'Criar playlist no Spotify'} disabled={loading || busy || !trilha.tracks.length} onClick={onExport}>
            {busy ? (
              <svg className="progress" width="40" height="40" viewBox="0 0 40 40" aria-hidden="true">
                <circle cx="20" cy="20" r="16" fill="none" stroke="#393b42" strokeWidth="4" />
                <circle cx="20" cy="20" r="16" fill="none" stroke="#86efc6" strokeWidth="4" strokeLinecap="round" strokeDasharray={`${progress * 100.5} 100.5`} transform="rotate(-90 20 20)" />
              </svg>
            ) : <Icon d={I.spotify} size={28} stroke={2.2} />}
          </button>
        )}
        right={<>
          <button className="bar-btn" aria-label="Filtros da trilha" onClick={onFilters}><Icon d={I.sliders} size={23} stroke={2.3} /></button>
          <button className="bar-btn" aria-label="Compartilhar a trilha" disabled={loading} onClick={() => share(trilha, doneUrl)}><Icon d={I.share} size={22} stroke={2.3} /></button>
        </>}
      />
    </div>
  );
}

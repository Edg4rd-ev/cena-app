import { useState, type CSSProperties } from 'react';
import type { Trilha } from '../lib/library';
import { accentOf, HOUR_TABS } from '../scene/palette';
import { sceneChips } from '../scene/axes';
import { I, Icon, NotchBar } from '../ui';

interface Props {
  library: Trilha[];
  onOpen: (id: string) => void;
  onNew: () => void;
  onDescribe: () => void;
  onSurprise: () => void;
  onFilters: (tab?: string) => void;
}

export function Home({ library, onOpen, onNew, onDescribe, onSurprise, onFilters }: Props) {
  const [tab, setTab] = useState<string>('todas');
  const inTab = (id: string) => library.filter((t) => id === 'todas' || t.scene.hora === id);
  const idx = Math.max(0, HOUR_TABS.findIndex((t) => t.id === tab));
  const cur = HOUR_TABS[idx];
  const list = inTab(cur.id);

  return (
    <div className="screen home">
      <header className="home-top">
        <button className="icon-btn mute" aria-label="Menu" onClick={() => onFilters()}><Icon d={I.menu} size={18} fill="currentColor" stroke={0} /></button>
        <h1 className="home-title">Suas trilhas</h1>
        <button className="icon-btn" aria-label="Cena surpresa" onClick={onSurprise}><Icon d={I.dice} size={22} stroke={2.2} /></button>
      </header>

      <div className="hour-tabs" role="tablist" aria-label="Filtrar por hora" style={{ '--i': idx, '--c': cur.top } as CSSProperties}>
        <div className="hour-tabs-track">
          <div className={`hour-tab-indicator${idx === 0 ? ' first' : idx === HOUR_TABS.length - 1 ? ' last' : ''}`} aria-hidden="true"><span /></div>
          {HOUR_TABS.map((t) => {
            const items = inTab(t.id);
            const on = t.id === cur.id;
            return (
              <button key={t.id} role="tab" aria-selected={on} aria-label={`${t.label}: ${items.length} trilhas`} className={on ? 'hour-tab on' : 'hour-tab'} onClick={() => setTab(t.id)}>
                <Icon d={t.icon} size={16} />
                <span className="hour-tab-n">{items.length}</span>
                <span className="hour-tab-dots">{items.slice(0, 3).map((x) => <i key={x.id} style={{ background: accentOf(x.scene.humor) }} />)}</span>
              </button>
            );
          })}
        </div>
      </div>

      <section className="home-card" aria-label={`Trilhas: ${cur.label}`}>
        {HOUR_TABS.map((t) => (
          <div key={t.id} className="home-card-sky" style={{ background: `linear-gradient(180deg, ${t.top} 0%, ${t.bottom} 100%)`, opacity: t.id === cur.id ? 1 : 0 }} />
        ))}
        <Hills />
        {list.length ? (
          <ul className="trail-list" key={cur.id}>
            {list.map((t, i) => (
              <li key={t.id} className="trail enter" style={{ animationDelay: `${Math.min(i, 6) * 70}ms` }}>
                <button className="trail-btn" onClick={() => onOpen(t.id)}>
                  <span className="trail-head">
                    <span className="trail-bar" style={{ background: accentOf(t.scene.humor) }} />
                    <span className="trail-text">
                      <span className="trail-title">{t.title || 'Sua cena'}</span>
                      <span className="trail-sub">{sceneChips(t.scene).slice(0, 3).join(' · ') || 'cena livre'}</span>
                    </span>
                  </span>
                  <span className="trail-stats">
                    <span><Icon d={I.note} size={18} />{t.tracks.length} faixas</span>
                    <span><Icon d={t.spotify ? I.checkCircle : I.draft} size={18} />{t.spotify ? 'no Spotify' : 'rascunho'}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="home-empty enter">
            <p className="home-empty-title">{library.length ? 'Nada nessa hora ainda' : 'Sua primeira cena'}</p>
            <p className="home-empty-sub">Toque no botão do meio e responda 5 perguntas. A trilha nasce da imagem que você montar.</p>
          </div>
        )}
      </section>

      <NotchBar
        label="Navegação"
        left={<>
          <button className="bar-btn on" aria-label="Suas trilhas" aria-current="page"><Icon d={I.list} size={24} stroke={2.3} /></button>
          <button className="bar-btn" aria-label="Filtros" onClick={() => onFilters('desc')}><Icon d={I.sliders} size={24} stroke={2.3} /></button>
        </>}
        center={<button className="notch-btn" aria-label="Nova cena" onClick={onNew}><span className="notch-ring"><i /></span></button>}
        right={<>
          <button className="bar-btn" aria-label="Falar uma cena" onClick={onDescribe}><Icon d={I.mic} size={24} stroke={2.3} /></button>
          <button className="bar-btn" aria-label="Seu Spotify" onClick={() => onFilters('sp')}><Icon d={I.spotify} size={24} stroke={2.3} /></button>
        </>}
      />
    </div>
  );
}

function Hills() {
  return (
    <svg className="home-hills" viewBox="0 0 354 190" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <path d="M0 104 C70 86 140 96 210 82 C270 72 320 80 354 74 V190 H0Z" fill="#191828" opacity="0.18" />
      <path d="M0 136 C90 116 180 130 354 106 V190 H0Z" fill="#191828" opacity="0.3" />
      <g fill="#191828" opacity="0.45"><rect x="58" y="112" width="3" height="28" /><circle cx="59.5" cy="108" r="11" /><rect x="200" y="96" width="4" height="40" /><ellipse cx="202" cy="92" rx="13" ry="20" /><rect x="232" y="104" width="3" height="32" /><ellipse cx="233.5" cy="100" rx="10" ry="15" /></g>
      <g fill="#191828" opacity="0.6"><path d="M262 150 L280 70 L298 150Z" /><path d="M290 156 L314 50 L338 156Z" /><path d="M326 160 L346 92 L366 160Z" /><path d="M14 150 L24 112 L34 150Z" /></g>
      <path d="M0 164 C110 144 230 160 354 136 V190 H0Z" fill="#141320" opacity="0.5" />
      <path d="M30 190 C110 168 210 166 330 152" fill="none" stroke="#ffffff" strokeOpacity="0.1" strokeWidth="7" strokeLinecap="round" />
    </svg>
  );
}

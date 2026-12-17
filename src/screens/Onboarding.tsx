import { useState } from 'react';
import { SceneArt } from '../scene/SceneArt';
import { DEFAULT_PREFS, type Language, type TastePrefs } from '../lib/taste';
import type { TasteProfile } from '../lib/spotify';
import { I, Icon } from '../ui';

export type OnbStep = 'boas' | 'spotify' | 'gosto';
/** pedir: ainda não conectou · lendo: voltou do login e está lendo o gosto · ok: leu · bloq: 403, conta não liberada */
export type OnbSpotify = 'pedir' | 'lendo' | 'ok' | 'bloq';

interface Props {
  step: OnbStep;
  sp: OnbSpotify;
  spotifyAvailable: boolean;
  profile: TasteProfile | null;
  onStep: (s: OnbStep) => void;
  onConnect: () => void;
  /** "Pular" manda o padrão; o fim das perguntas manda o que a pessoa escolheu */
  onFinish: (prefs: TastePrefs) => void;
}

const HERO = { hora: 'madrugada', ceu: 'limpo', ar: 'brisa', lugar: 'estrada', humor: 'saudade' };
const COLORS = ['#86efc6', '#f7d774', '#f08a8a', '#b7aef0', '#9fd3f0'];

const DESC: { v: number; label: string; hint: string }[] = [
  { v: 25, label: 'Mais do que eu já ouço', hint: 'poucas novidades' },
  { v: 50, label: 'Meio a meio', hint: 'metade conhecida, metade nova' },
  { v: 100, label: 'Me surpreenda', hint: 'quase tudo novo' },
];
const LANGS: { id: Language; label: string; icon: string }[] = [
  { id: 'br', label: 'Mais BR', icon: 'M4 21V4M4 4h12l-2 4 2 4H4' },
  { id: 'mix', label: 'Misturado', icon: 'M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5' },
  { id: 'intl', label: 'Mais gringa', icon: 'M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20' },
];
const LOCK = 'M5 11h14v10H5zM8 11V8a4 4 0 0 1 8 0v3';
const COMPASS = 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15.5 8.5l-2 5-5 2 2-5z';

function Dots({ at }: { at: number }) {
  return (
    <span className="onb-dots" aria-label={`Passo ${at + 1} de 3`} role="img">
      {[0, 1, 2].map((i) => <i key={i} className={i === at ? 'on' : i < at ? 'done' : ''} />)}
    </span>
  );
}

export function Onboarding({ step, sp, spotifyAvailable, profile, onStep, onConnect, onFinish }: Props) {
  const [discovery, setDiscovery] = useState(50);
  const [language, setLanguage] = useState<Language>('mix');
  const afterWelcome: OnbStep = spotifyAvailable ? 'spotify' : 'gosto';

  if (step === 'boas') {
    return (
      <div className="screen onb" key="boas">
        <header className="onb-top">
          <Dots at={0} />
          <button className="onb-skip" onClick={() => onFinish(DEFAULT_PREFS)}>Pular</button>
        </header>
        <div className="onb-hero">
          <SceneArt scene={HERO} label="Uma estrada de madrugada, com lua e céu limpo" />
          <span className="onb-hero-chip">madrugada · estrada · saudade</span>
        </div>
        <div className="onb-body enter">
          <h1 className="onb-title">Imagine um lugar.<br />A gente acha a trilha.</h1>
          <ol className="onb-steps">
            <li><span className="onb-ico" style={{ color: 'var(--mint)' }}><Icon d="M3 19l6-8 4 5 3-4 5 7zM17 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4z" /></span><span><b>Monte uma cena</b><small>hora, céu, lugar, clima e humor</small></span></li>
            <li><span className="onb-ico" style={{ color: 'var(--yellow)' }}><Icon d={I.note} /></span><span><b>A IA escolhe 25 músicas</b><small>a partir da imagem e do seu gosto</small></span></li>
            <li><span className="onb-ico" style={{ color: '#b7aef0' }}><Icon d={I.spotify} /></span><span><b>Vira playlist no Spotify</b><small>com um toque, quando você quiser</small></span></li>
          </ol>
        </div>
        <div className="onb-foot">
          <button className="white-pill onb-cta" onClick={() => onStep(afterWelcome)}>Começar</button>
        </div>
      </div>
    );
  }

  if (step === 'spotify') {
    return (
      <div className="screen onb" key={`sp-${sp}`}>
        <header className="onb-top">
          <button className="onb-back" aria-label="Voltar" onClick={() => onStep('boas')}><Icon d={I.back} size={22} stroke={2.6} /></button>
          <Dots at={1} />
          <span className="onb-back" aria-hidden="true" />
        </header>

        {(sp === 'pedir' || sp === 'lendo') && (
          <>
            <div className="onb-body enter">
              <span className="onb-badge" style={{ color: 'var(--mint)' }}><Icon d={I.spotify} size={38} stroke={2.1} /></span>
              <h1 className="onb-title">Conecte seu Spotify</h1>
              <p className="onb-lead">Um login só, e ele serve para as duas coisas:</p>
              <div className="onb-cards">
                <div className="onb-card"><span style={{ color: 'var(--mint)' }}><Icon d={COMPASS} /></span><span><b>Ler o seu gosto</b><small>Os artistas que você mais ouve guiam a escolha das músicas.</small></span></div>
                <div className="onb-card"><span style={{ color: 'var(--yellow)' }}><Icon d={I.note} /></span><span><b>Salvar as trilhas</b><small>Cada trilha vira uma playlist na sua conta, com as capas.</small></span></div>
              </div>
              <p className="onb-note"><Icon d={LOCK} size={16} /><span>Nada é postado sem você pedir. Dá para desconectar quando quiser.</span></p>
            </div>
            <div className="onb-foot">
              <button className="pill-btn onb-cta" disabled={sp === 'lendo'} onClick={onConnect}>{sp === 'lendo' ? 'Lendo o seu Spotify…' : 'Conectar Spotify'}</button>
              <button className="text-btn" disabled={sp === 'lendo'} onClick={() => onStep('gosto')}>Agora não</button>
            </div>
          </>
        )}

        {sp === 'ok' && (
          <>
            <div className="onb-body enter">
              <div className="avatars onb-avatars" aria-hidden="true">
                {(profile?.artists || []).slice(0, 5).map((a, i) => (
                  <span key={a} style={{ background: COLORS[i] }}>
                    {a.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase()}
                    {profile?.photos?.[a] && <img src={profile.photos[a]} alt="" decoding="async" onError={(e) => e.currentTarget.remove()} />}
                  </span>
                ))}
              </div>
              <h1 className="onb-title">Pronto, já sabemos o que você ouve</h1>
              <p className="onb-lead">
                {profile?.artists.length
                  ? `${profile.artists.slice(0, 3).join(', ')} e mais: eles entram em toda trilha que você montar.`
                  : 'Seus artistas mais ouvidos entram em toda trilha que você montar.'}
              </p>
              <p className="onb-card onb-ok"><span style={{ color: 'var(--mint)' }}><Icon d={I.checkCircle} /></span><span>Playlists também liberadas</span></p>
            </div>
            <div className="onb-foot">
              <button className="white-pill onb-cta" onClick={() => onStep('gosto')}>Continuar</button>
            </div>
          </>
        )}

        {sp === 'bloq' && (
          <>
            <div className="onb-body enter">
              <span className="onb-badge" style={{ color: 'var(--yellow)' }}><Icon d={LOCK} size={36} stroke={2.1} /></span>
              <h1 className="onb-title">Seu Spotify ainda não foi liberado</h1>
              <p className="onb-lead">O Cena está em teste, e por enquanto o Spotify só aceita contas convidadas.</p>
              <div className="onb-card onb-list">
                <span><Icon d={I.check} size={18} stroke={2.4} style={{ color: 'var(--mint)' }} />Você monta e guarda trilhas normalmente.</span>
                <span><Icon d={I.check} size={18} stroke={2.4} style={{ color: 'var(--mint)' }} />Quando a conta for liberada, elas vão pro Spotify com um toque.</span>
              </div>
            </div>
            <div className="onb-foot">
              <button className="white-pill onb-cta" onClick={() => onStep('gosto')}>Continuar sem Spotify</button>
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="screen onb" key="gosto">
      <header className="onb-top">
        <button className="onb-back" aria-label="Voltar" onClick={() => onStep(afterWelcome === 'spotify' ? 'spotify' : 'boas')}><Icon d={I.back} size={22} stroke={2.6} /></button>
        <Dots at={2} />
        <span className="onb-back" aria-hidden="true" />
      </header>
      <div className="onb-body enter">
        <span className="eyebrow">Último passo</span>
        <h1 className="onb-title">Duas perguntas rápidas</h1>

        <div className="onb-q" role="radiogroup" aria-labelledby="onb-q-desc">
          <span id="onb-q-desc" className="onb-q-title">Quanto de novidade?</span>
          {DESC.map((o) => (
            <button key={o.v} role="radio" aria-checked={discovery === o.v} className={discovery === o.v ? 'onb-opt on' : 'onb-opt'} onClick={() => setDiscovery(o.v)}>
              <span><b>{o.label}</b><small>{o.hint}</small></span>
              <i aria-hidden="true" />
            </button>
          ))}
        </div>

        <div className="onb-q" role="radiogroup" aria-labelledby="onb-q-lang">
          <span id="onb-q-lang" className="onb-q-title">De onde vêm as músicas?</span>
          <div className="onb-langs">
            {LANGS.map((l) => (
              <button key={l.id} role="radio" aria-checked={language === l.id} className={language === l.id ? 'onb-lang on' : 'onb-lang'} onClick={() => setLanguage(l.id)}>
                <Icon d={l.icon} size={24} stroke={2.1} />
                <b>{l.label}</b>
              </button>
            ))}
          </div>
        </div>

        <p className="q-sub">Dá para mudar depois em Filtros, junto com popularidade e o que nunca tocar.</p>
      </div>
      <div className="onb-foot">
        <button className="white-pill onb-cta" onClick={() => onFinish({ ...DEFAULT_PREFS, discovery, language })}>Montar minha primeira cena</button>
      </div>
    </div>
  );
}

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

export function Icon({ d, size = 22, stroke = 2.2, fill = 'none', style }: { d: string; size?: number; stroke?: number; fill?: string; style?: CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={style}>
      <path d={d} />
    </svg>
  );
}

export const I = {
  back: 'M15 18l-6-6 6-6',
  close: 'M6 6l12 12M18 6L6 18',
  menu: 'M7 5.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM17 5.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM7 15.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM17 15.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z',
  list: 'M4 6h11M4 12h11M4 18h7M19 5v10M17 13.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
  sliders: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM9 15a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  mic: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3',
  spotify: 'M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19zM7.5 9.5c3-1 6.5-.7 9 .8M8 13c2.4-.7 5-.5 7 .6M8.6 16c1.8-.4 3.6-.3 5 .4',
  note: 'M9 18V5l12-2v13M6 15a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM18 13a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  check: 'M5 12l5 5 9-10',
  checkCircle: 'M9 12l2 2 4-4M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z',
  draft: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z',
  heart: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
  refresh: 'M20 11a8 8 0 0 0-14.9-3M4 4v4h4M4 13a8 8 0 0 0 14.9 3M20 20v-4h-4',
  dice: 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM8.5 7.5v.01M15.5 15.5v.01M15.5 7.5v.01M8.5 15.5v.01',
  play: 'M8 5v14l11-7z',
  plus: 'M12 5v14M5 12h14',
  more: 'M6 10.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM12 10.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM18 10.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z',
  arrowOut: 'M7 17L17 7M8 7h9v9',
  pen: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-3.6-3.6',
  share: 'M12 3v13M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5',
};

/** Barra inferior com o recorte em curva para o botão do meio. */
export function NotchBar({ left, center, right, label }: { left: ReactNode; center: ReactNode; right: ReactNode; label: string }) {
  const ref = useRef<HTMLElement>(null);
  const [w, setW] = useState(390);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const c = w / 2;
  const d = `M0 28 A28 28 0 0 1 28 0 H${c - 57} C${c - 39} 0 ${c - 37} 6 ${c - 31} 18 A46 46 0 0 0 ${c + 31} 18 C${c + 37} 6 ${c + 39} 0 ${c + 57} 0 H${w - 28} A28 28 0 0 1 ${w} 28 V92 H0Z`;
  return (
    <nav ref={ref} className="notchbar" aria-label={label}>
      <svg className="notchbar-bg" width={w} height="92" viewBox={`0 0 ${w} 92`} aria-hidden="true"><path d={d} /></svg>
      <div className="notchbar-side">{left}</div>
      <div className="notchbar-center">{center}</div>
      <div className="notchbar-side">{right}</div>
    </nav>
  );
}

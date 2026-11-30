import { useArt, type ArtSlot } from '../store';

/** Placeholder squirrel (original art), drawn as SVG so it scales cleanly. Replaced by the user's drawings when uploaded. */
export function squirrelSvg(mood: ArtSlot, stageId = 0): string {
  const eyes =
    mood === 'happy'
      ? `<path d="M84 98 q8 -10 16 0" stroke="#3a2416" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M124 98 q8 -10 16 0" stroke="#3a2416" stroke-width="5" fill="none" stroke-linecap="round"/>`
      : mood === 'sleepy'
        ? `<path d="M84 100 q8 6 16 0" stroke="#3a2416" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M124 100 q8 6 16 0" stroke="#3a2416" stroke-width="5" fill="none" stroke-linecap="round"/>`
        : `<ellipse cx="92" cy="98" rx="7" ry="9" fill="#3a2416"/><ellipse cx="132" cy="98" rx="7" ry="9" fill="#3a2416"/><circle cx="94" cy="94" r="2.6" fill="#fff"/><circle cx="134" cy="94" r="2.6" fill="#fff"/>`;
  const mouth =
    mood === 'hungry'
      ? `<ellipse cx="112" cy="122" rx="6" ry="7" fill="#7a3b2a"/>`
      : mood === 'eating'
        ? `<ellipse cx="112" cy="121" rx="9" ry="6" fill="#7a3b2a"/><circle cx="88" cy="116" r="11" fill="#e9a86a"/><circle cx="136" cy="116" r="11" fill="#e9a86a"/>`
        : mood === 'sleepy'
          ? `<path d="M106 120 q6 3 12 0" stroke="#7a3b2a" stroke-width="3" fill="none" stroke-linecap="round"/>`
          : `<path d="M104 116 q8 9 16 0" stroke="#7a3b2a" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
  const extra =
    mood === 'sleepy'
      ? `<text x="160" y="58" font-size="22" font-family="sans-serif" fill="#7d8fb3" font-weight="700">z</text><text x="176" y="40" font-size="16" font-family="sans-serif" fill="#7d8fb3" font-weight="700">z</text>`
      : mood === 'hungry'
        ? `<path d="M168 70 q6 10 0 16 q-6 -6 0 -16z" fill="#8fc3ea"/>`
        : '';
  const scarf =
    stageId >= 1 ? `<path d="M76 140 q36 16 72 0 l-4 12 q-32 12 -64 0z" fill="#3f8f5f"/><path d="M128 146 l10 26 l-12 -2 z" fill="#2f7048"/>` : '';
  const crown =
    stageId >= 2 ? `<path d="M92 50 l8 -18 l12 14 l12 -14 l8 18 z" fill="#f2c14e" stroke="#c9962b" stroke-width="2"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 224 224">
  <ellipse cx="112" cy="212" rx="56" ry="8" fill="rgba(0,0,0,.12)"/>
  <path d="M150 190 C215 190 220 120 195 85 C178 60 150 70 160 100 C170 130 140 140 150 190 z" fill="#c9773a"/>
  <path d="M168 170 C200 160 205 120 190 98 C182 88 172 92 176 106 C182 128 165 140 168 170 z" fill="#e3a064"/>
  <ellipse cx="112" cy="166" rx="46" ry="40" fill="#c9773a"/>
  <ellipse cx="112" cy="172" rx="28" ry="28" fill="#f6dcb5"/>
  <path d="M70 70 l-6 -30 l26 18 z" fill="#c9773a"/><path d="M154 70 l6 -30 l-26 18 z" fill="#c9773a"/>
  <path d="M72 64 l-3 -16 l13 10 z" fill="#f0b88a"/><path d="M152 64 l3 -16 l-13 10 z" fill="#f0b88a"/>
  <circle cx="112" cy="104" r="50" fill="#d68545"/>
  <ellipse cx="112" cy="118" rx="30" ry="24" fill="#f6dcb5"/>
  <circle cx="80" cy="114" r="8" fill="#f2a08f" opacity=".7"/><circle cx="144" cy="114" r="8" fill="#f2a08f" opacity=".7"/>
  ${eyes}
  <ellipse cx="112" cy="110" rx="5" ry="4" fill="#5a3320"/>
  ${mouth}
  <g transform="translate(112 176)"><ellipse cx="0" cy="4" rx="13" ry="15" fill="#b87333"/><path d="M-14 -4 q14 -14 28 0 q-14 6 -28 0z" fill="#6e4425"/><rect x="-1.5" y="-16" width="3" height="7" fill="#6e4425"/></g>
  <ellipse cx="94" cy="172" rx="10" ry="8" fill="#d68545"/><ellipse cx="130" cy="172" rx="10" ry="8" fill="#d68545"/>
  ${scarf}${crown}${extra}
</svg>`;
}

export const svgDataUrl = (svg: string) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);

interface Props {
  mood: ArtSlot;
  size?: number;
  stageId?: number;
  accessory?: string | null;
  anim?: 'idle' | 'bounce' | 'eat' | 'none';
  onClick?: () => void;
}

export default function Pet({ mood, size = 160, stageId = 0, accessory, anim = 'idle', onClick }: Props) {
  const art = useArt();
  const custom = art[mood] ?? (mood === 'eating' ? art.happy : undefined) ?? art.normal;
  const src = custom ?? svgDataUrl(squirrelSvg(mood, stageId));
  // babies are a bit smaller, grown-ups a bit bigger
  const scale = custom ? [0.85, 0.95, 1.05][stageId] : 1;
  return (
    <div className={`pet anim-${anim}`} style={{ width: size, height: size }} onClick={onClick} role="button" aria-label="小動物">
      <img src={src} alt="" draggable={false} style={{ transform: `scale(${scale})` }} />
      {accessory && <span className="pet-acc" style={{ fontSize: size * 0.24 }}>{accessory}</span>}
    </div>
  );
}

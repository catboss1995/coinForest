import { useArt, type ArtSlot } from '../store';

/**
 * Built-in character art (the crow, drawn in Canva). Files live in public/pet/.
 * Any expression the user uploads in Settings overrides the built-in one.
 */
export const DEFAULT_ART: Record<ArtSlot, string> = {
  normal: './pet/crow-normal.png',
  happy: './pet/crow-happy.png',
  hungry: './pet/crow-hungry.png',
  sleepy: './pet/crow-sleepy.png',
  eating: './pet/crow-eating.png',
};

/** Resolve the image for a mood: user upload → built-in for that mood. */
export function artFor(mood: ArtSlot, art: Partial<Record<ArtSlot, string>>): { src: string; custom: boolean } {
  const custom = art[mood] ?? (mood === 'eating' ? art.happy : undefined) ?? art.normal;
  if (custom) return { src: custom, custom: true };
  return { src: DEFAULT_ART[mood], custom: false };
}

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
  const { src } = artFor(mood, art);
  // babies are a bit smaller, grown-ups a bit bigger
  const scale = [0.86, 0.95, 1.05][stageId] ?? 1;
  return (
    <div className={`pet anim-${anim}`} style={{ width: size, height: size }} onClick={onClick} role="button" aria-label="小動物">
      <img
        src={src}
        alt=""
        draggable={false}
        style={{ transform: `scale(${scale})` }}
        onError={(e) => {
          const img = e.currentTarget;
          if (!img.src.endsWith(DEFAULT_ART.normal.slice(1))) img.src = DEFAULT_ART.normal;
        }}
      />
      {accessory && <span className="pet-acc" style={{ fontSize: size * 0.24 }}>{accessory}</span>}
      {stageId >= 2 && !accessory && <span className="pet-acc" style={{ fontSize: size * 0.2 }}>👑</span>}
    </div>
  );
}

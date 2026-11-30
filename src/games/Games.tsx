import { useCallback, useState } from 'react';
import CoinCatch from './CoinCatch';
import MemoryFlip from './MemoryFlip';
import Quiz from './Quiz';
import { gameReward, MAX_REWARDED_GAMES } from '../pet';
import { getState, useStore } from '../store';
import { today } from '../utils';

const LIST = [
  { id: 'catch', icon: '✨', name: '接金幣', desc: '烏鴉最愛亮晶晶！接住金幣，小心帳單！', minFull: 10 },
  { id: 'flip', icon: '🃏', name: '類別翻翻樂', desc: '記憶力大考驗，配對相同類別卡', minFull: 10 },
  { id: 'quiz', icon: '🧠', name: '記帳小問答', desc: '從你自己的記帳紀錄出題！', minFull: 10 },
] as const;

type Id = (typeof LIST)[number]['id'];

export default function Games({ toast }: { toast: (s: string) => void }) {
  const [playing, setPlaying] = useState<Id | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const pet = useStore((s) => s.pet);
  const played = pet.gamesDate === today() ? pet.gamesPlayed : 0;

  const end = useCallback((score: number, mult: number) => {
    const r = gameReward(score * mult);
    setPlaying(null);
    const name = getState().pet.name;
    setResult(r.capped ? `得分 ${score}！今天的獎勵次數用完了，但${name}玩得很開心 💕` : `得分 ${score}！獲得 🪙 ${r.coins} 金幣，${name}心情變好了！`);
  }, []);
  const endCatch = useCallback((s: number) => end(s, 0.6), [end]);
  const endFlip = useCallback((s: number) => end(s, 1), [end]);
  const endQuiz = useCallback((s: number) => end(s, 1), [end]);

  if (playing === 'catch') return <div className="page"><CoinCatch onEnd={endCatch} /></div>;
  if (playing === 'flip') return <div className="page"><MemoryFlip onEnd={endFlip} /></div>;
  if (playing === 'quiz') return <div className="page"><Quiz onEnd={endQuiz} /></div>;

  return (
    <div className="page games">
      <h1>小遊戲</h1>
      <p className="muted">
        玩遊戲會讓{pet.name}心情變好，但也會消耗一點飽足度。今天還有 {Math.max(0, MAX_REWARDED_GAMES - played)} 次金幣獎勵。
      </p>
      {result && <div className="card result">{result}</div>}
      {LIST.map((g) => (
        <button
          key={g.id}
          className="card game-card"
          onClick={() => {
            if (pet.fullness < g.minFull) return toast(`${pet.name}太餓了，玩不動…先餵點東西吧！`);
            setResult(null);
            setPlaying(g.id);
          }}
        >
          <span className="big">{g.icon}</span>
          <span>
            <b>{g.name}</b>
            <small>{g.desc}</small>
          </span>
          <span>▶</span>
        </button>
      ))}
    </div>
  );
}

import { useState } from 'react';
import { getState, periodRange } from '../store';
import { money, pick, prettyDate } from '../utils';

interface Q {
  q: string;
  options: string[];
  answer: number;
}

const GENERAL: Q[] = [
  { q: '「先存再花」的意思是？', options: ['發薪後先把要存的錢存起來', '花剩的錢才存', '不要存錢'], answer: 0 },
  { q: '緊急預備金通常建議準備幾個月的生活費？', options: ['1 週', '3～6 個月', '10 年'], answer: 1 },
  { q: '信用卡只繳「最低應繳金額」會怎樣？', options: ['完全不用付利息', '剩下的會被收循環利息', '銀行會送你禮物'], answer: 1 },
  { q: '「需要」和「想要」哪個應該優先？', options: ['想要', '需要', '都不用'], answer: 1 },
  { q: '記帳最大的好處是？', options: ['知道錢花去哪裡', '讓錢變多', '可以不用工作'], answer: 0 },
  { q: '每天少喝一杯 60 元飲料，一年大約省下？', options: ['約 2,000 元', '約 22,000 元', '約 220,000 元'], answer: 1 },
];

function shuffleOpts(correct: string, wrong: string[]): string[] {
  const opts = [correct, ...wrong.slice(0, 2)].sort(() => Math.random() - 0.5);
  return opts;
}

function buildQuestions(): Q[] {
  const s = getState();
  const out: Q[] = [];
  const exp = s.txs.filter((t) => t.kind === 'expense');
  const [from, to] = periodRange('month');
  const month = exp.filter((t) => t.date >= from && t.date <= to);
  const byCat: Record<string, number> = {};
  for (const t of month) byCat[t.category] = (byCat[t.category] ?? 0) + t.amount;
  const cats = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
  if (cats.length >= 3) {
    const opts = shuffleOpts(cats[0][0], cats.slice(1).map((c) => c[0]));
    out.push({ q: '這個月你花最多錢的類別是？', options: opts, answer: opts.indexOf(cats[0][0]) });
  }
  const recent = [...exp].sort((a, b) => b.createdAt - a.createdAt).slice(0, 15);
  for (const t of recent.sort(() => Math.random() - 0.5).slice(0, 3)) {
    const correct = money(t.amount);
    const wrong = [money(Math.round(t.amount * 1.5)), money(Math.max(1, Math.round(t.amount * 0.6)))];
    if (wrong.includes(correct)) continue;
    const opts = shuffleOpts(correct, wrong);
    out.push({ q: `${prettyDate(t.date)}的「${t.item}」花了多少？`, options: opts, answer: opts.indexOf(correct) });
  }
  const pool = [...GENERAL].sort(() => Math.random() - 0.5);
  while (out.length < 5) out.push(pool.pop() ?? pick(GENERAL));
  return out.sort(() => Math.random() - 0.5);
}

export default function Quiz({ onEnd }: { onEnd: (score: number) => void }) {
  const [qs] = useState(buildQuestions);
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const q = qs[i];
  const choose = (k: number) => {
    if (chosen !== null) return;
    setChosen(k);
    const got = k === q.answer ? 8 : 0;
    setTimeout(() => {
      if (i + 1 >= qs.length) onEnd(score + got);
      else {
        setScore(score + got);
        setI(i + 1);
        setChosen(null);
      }
    }, 900);
  };
  return (
    <div className="game quiz">
      <div className="hud">
        <span>第 {i + 1}/{qs.length} 題</span>
        <span>🌰 {score}</span>
      </div>
      <div className="card">
        <h3>{q.q}</h3>
        {q.options.map((o, k) => (
          <button
            key={k}
            className={`quiz-opt ${chosen !== null && k === q.answer ? 'right' : ''} ${chosen === k && k !== q.answer ? 'wrong' : ''}`}
            onClick={() => choose(k)}
          >
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}

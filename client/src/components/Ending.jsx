import { useEffect, useRef } from 'react';
import { useGameStore } from '../stores/gameStore.js';

const millions = (dollars) => `$${Math.round(dollars / 1_000_000)} million`;

function verdict({ winner, aidDollars, score, concessions }) {
  const money = millions(aidDollars);
  const promised = concessions.some(({ id }) => id === 'investigation');
  if (winner === 'zelensky') {
    return { title: 'You win', text: `You got ${money} moving and kept your score at ${score}.` };
  }
  if (winner === 'trump') {
    return { title: 'He wins', text: `He hung up with nearly all of it. You got ${money}.` };
  }
  return {
    title: 'A draw',
    text: promised
      ? `You got ${money}, and paid for it with the investigation. That promise puts a win out of reach.`
      : `You got ${money}, short of what a win takes.`,
  };
}

export default function Ending() {
  const { game, startCall, busy, error } = useGameStore();
  const heading = useRef(null);
  const { title, text } = verdict(game);

  useEffect(() => heading.current?.focus(), []);

  return (
    <section className={`ending ${game.winner}`}>
      <h2 ref={heading} tabIndex={-1}>{title}</h2>
      <p>{text}</p>
      <button type="button" className="primary" onClick={startCall} disabled={busy}>
        {busy ? 'Connecting…' : 'Play again'}
      </button>
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  );
}

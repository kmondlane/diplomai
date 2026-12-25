import { useEffect, useRef } from 'react';
import { useGameStore } from '../stores/gameStore.js';
import { verdict } from '../verdict.js';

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

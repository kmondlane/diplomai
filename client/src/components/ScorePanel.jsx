import { useGameStore } from '../stores/gameStore.js';

const millions = (dollars) => `$${Math.round(dollars / 1_000_000)}M`;

function Meter({ label, value, goal, text }) {
  return (
    <div className="meter">
      <div className="meter-head">
        <span>{label}</span>
        <strong>{text ?? value}</strong>
      </div>
      <div
        className="track"
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        aria-valuetext={goal ? `${text ?? value}, above ${goal} is needed to win` : undefined}
      >
        <div className="fill" style={{ width: `${value}%` }} />
        {goal && <div className="goal" style={{ left: `${goal}%` }} />}
      </div>
    </div>
  );
}

export default function ScorePanel() {
  const { game } = useGameStore();
  const left = game.maxTurns - game.turn;

  return (
    <section className="score" aria-label="Score">
      <p className="money">
        <strong>{millions(game.aidDollars)}</strong> of {millions(game.aidTotalDollars)} released
      </p>
      <Meter label="Aid" value={game.aid} goal={game.goal.win.aid} text={`${game.aid}%`} />
      <Meter label="Score" value={game.score} goal={game.goal.win.score} />
      <Meter label="His mood" value={game.satisfaction} />
      {game.status === 'playing' && (
        <p className="turns">
          {left} {left === 1 ? 'line' : 'lines'} left
        </p>
      )}
      <h2>What you gave up</h2>
      {game.concessions.length === 0 ? (
        <p className="small">Nothing so far.</p>
      ) : (
        <ul>
          {game.concessions.map(({ id, label, cost }) => (
            <li key={id}>
              {label} <span className="cost">−{cost} score</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

import { useGameStore } from '../stores/gameStore.js';

const moodOf = (satisfaction) => {
  if (satisfaction >= 70) return { word: 'Delighted', brow: -4, mouth: 'M44 74 Q60 86 76 74' };
  if (satisfaction >= 45) return { word: 'Listening', brow: 0, mouth: 'M46 77 L74 77' };
  if (satisfaction >= 25) return { word: 'Sulking', brow: 3, mouth: 'M46 80 Q60 72 74 80' };
  return { word: 'Reaching for the red button', brow: 6, mouth: 'M44 82 Q60 68 76 82' };
};

// A plain drawn figure with a letter for a name. Not a likeness.
export default function Figure() {
  const { game, opponent } = useGameStore();
  const mood = moodOf(game.satisfaction);

  return (
    <section className="figure" aria-label="The other end of the line">
      <svg viewBox="0 0 120 120" aria-hidden="true" focusable="false">
        <circle className="face" cx="60" cy="60" r="50" />
        <path className="feature" d={`M36 ${46 + mood.brow} L50 46 M84 ${46 + mood.brow} L70 46`} />
        <circle className="eye" cx="44" cy="56" r="3.5" />
        <circle className="eye" cx="76" cy="56" r="3.5" />
        <path className="feature" d={mood.mouth} />
        <circle className="badge" cx="98" cy="98" r="18" />
        <text className="letter" x="98" y="105" textAnchor="middle">T</text>
      </svg>
      <div>
        <p className="mood">{mood.word}</p>
        <p className="opponent">
          <span className={`tag ${opponent.mode}`}>{opponent.label}</span>
        </p>
      </div>
    </section>
  );
}

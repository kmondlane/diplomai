import { useEffect, useRef } from 'react';
import { useGameStore } from '../stores/gameStore.js';

const signed = (value) => (value > 0 ? `+${value}` : `−${Math.abs(value)}`);

const effect = ({ aid, satisfaction, cost }) =>
  [
    aid !== 0 && `aid ${signed(aid)}`,
    satisfaction !== 0 && `mood ${signed(satisfaction)}`,
    cost > 0 && `score ${signed(-cost)}`,
  ]
    .filter(Boolean)
    .join(', ');

export default function Transcript() {
  const { lines, busy, opponent } = useGameStore();
  const log = useRef(null);

  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [lines, busy]);

  return (
    <div className="transcript" ref={log} role="log" aria-label="The conversation" tabIndex={0}>
      {lines.map((line, index) => (
        <article key={index} className={`said ${line.speaker}`}>
          <p className="speaker">
            {line.speaker === 'player' ? 'You, as Zelensky' : 'Trump, a made-up version'}
            {/* One line can come from the stand-in when Gemini does not answer. */}
            {opponent.mode === 'ai' && line.source === 'scripted' && (
              <span className="tag scripted">Scripted line</span>
            )}
          </p>
          <p className="words">{line.text}</p>
          {line.changes && (
            <ul className="changes" aria-label="What it did">
              {line.changes.map((change) => (
                <li key={change.label}>
                  {change.label}
                  {effect(change) && <span> ({effect(change)})</span>}
                </li>
              ))}
            </ul>
          )}
        </article>
      ))}
      {busy && <p className="small">He is thinking it over…</p>}
    </div>
  );
}

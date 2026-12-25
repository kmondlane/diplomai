import { useEffect, useRef, useState } from 'react';
import { useGameStore } from '../stores/gameStore.js';

export default function Composer() {
  const [text, setText] = useState('');
  const { say, startCall, busy, error, lost, maxLineLength } = useGameStore();
  const box = useRef(null);

  const left = maxLineLength - text.length;

  // Back to the box after each answer, except on touch screens, where that would
  // push the keyboard over the answer.
  useEffect(() => {
    if (!busy && window.matchMedia?.('(hover: hover)').matches) box.current?.focus();
  }, [busy]);

  const submit = async (event) => {
    event.preventDefault();
    const line = text.trim();
    // The words stay in the box when they did not go through.
    if (line && (await say(line))) setText('');
  };

  const onKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) submit(event);
  };

  return (
    <form className="composer" onSubmit={submit}>
      <div className="composer-head">
        <label htmlFor="line">Your line</label>
        {/* On phones only: with the keyboard open, the line at the top can slide out of view. */}
        <span className="small satire-near">Satire. All of it is made up.</span>
      </div>
      <textarea
        id="line"
        ref={box}
        rows={2}
        maxLength={maxLineLength}
        aria-describedby="line-help"
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={onKeyDown}
        readOnly={busy}
        placeholder="Give him a reason"
      />
      <p id="line-help" className="small">
        {left <= 100 ? `${left} characters left.` : 'Enter sends it. Shift and Enter starts a new row.'}
      </p>
      {error && <p className="error" role="alert">{error}</p>}
      {lost ? (
        <button type="button" className="primary" onClick={startCall} disabled={busy}>
          {busy ? 'Connecting…' : 'Start a new call'}
        </button>
      ) : (
        <button type="submit" className="primary" disabled={busy || !text.trim()}>Say it</button>
      )}
    </form>
  );
}

import { useEffect, useRef, useState } from 'react';
import { useGameStore } from '../stores/gameStore.js';

export default function Composer() {
  const [text, setText] = useState('');
  const { say, startCall, busy, error, lost } = useGameStore();
  const box = useRef(null);

  useEffect(() => {
    if (!busy) box.current?.focus();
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
      <label htmlFor="line">Your line</label>
      <textarea
        id="line"
        ref={box}
        rows={2}
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={onKeyDown}
        readOnly={busy}
        placeholder="Give him a reason"
      />
      {error && <p className="error" role="alert">{error}</p>}
      {lost ? (
        <button type="button" className="primary" onClick={startCall}>Start a new call</button>
      ) : (
        <button type="submit" className="primary" disabled={busy || !text.trim()}>Say it</button>
      )}
    </form>
  );
}

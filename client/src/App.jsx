import { useEffect, useRef } from 'react';
import { useGameStore } from './stores/gameStore.js';
import Intro from './components/Intro.jsx';
import Figure from './components/Figure.jsx';
import ScorePanel from './components/ScorePanel.jsx';
import Transcript from './components/Transcript.jsx';
import Composer from './components/Composer.jsx';
import Ending from './components/Ending.jsx';

export default function App() {
  const screen = useGameStore((store) => store.screen);
  const sessionId = useGameStore((store) => store.sessionId);
  const heading = useRef(null);

  // The start button is gone once a call begins. Unless the box took the focus,
  // put it at the top of the call.
  useEffect(() => {
    if (sessionId && document.activeElement === document.body) heading.current?.focus();
  }, [sessionId]);

  return (
    <div className="app">
      <header className="masthead">
        <p className="wordmark">DiplomAI</p>
        <p className="satire">Satire. Every line in this game is made up. Nobody said these things.</p>
      </header>

      {screen === 'intro' ? (
        <Intro />
      ) : (
        <main className="call">
          <h1 className="visually-hidden" ref={heading} tabIndex={-1}>The call</h1>
          {screen === 'ending' && <Ending />}
          <div className="desk">
            <Figure />
            <ScorePanel />
          </div>
          <div className="line">
            <Transcript />
            {screen === 'call' && <Composer />}
          </div>
        </main>
      )}
    </div>
  );
}

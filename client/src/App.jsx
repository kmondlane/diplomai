import { useGameStore } from './stores/gameStore.js';
import Intro from './components/Intro.jsx';
import Figure from './components/Figure.jsx';
import ScorePanel from './components/ScorePanel.jsx';
import Transcript from './components/Transcript.jsx';
import Composer from './components/Composer.jsx';
import Ending from './components/Ending.jsx';

export default function App() {
  const screen = useGameStore((store) => store.screen);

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
          <h1 className="visually-hidden">The call</h1>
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

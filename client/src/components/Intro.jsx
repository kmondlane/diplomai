import { useGameStore } from '../stores/gameStore.js';

export default function Intro() {
  const { startCall, busy, error } = useGameStore();

  return (
    <main className="intro">
      <h1>Talk $400 million out of a man who likes holding it.</h1>
      <p>
        You play President Zelensky, on the phone with a made-up Trump. He is sitting on military aid
        for Ukraine, and he wants favors. You have eight lines, in English.
      </p>
      <dl className="rules">
        <div>
          <dt>Move the aid</dt>
          <dd>Give him reasons in full sentences. Each new one frees some money, and more if he is in a good mood.</dd>
        </div>
        <div>
          <dt>Watch the price</dt>
          <dd>Promising the investigation or a TV interview frees money fast, and takes more than that off your score.</dd>
        </div>
        <div>
          <dt>Win</dt>
          <dd>Get more than 75% of the aid with a score above 80 before your lines run out.</dd>
        </div>
      </dl>
      <button type="button" className="primary" onClick={startCall} disabled={busy}>
        {busy ? 'Connecting…' : 'Pick up the phone'}
      </button>
      {error && <p className="error" role="alert">{error}</p>}
      <p className="small">
        Loosely inspired by the 2019 dispute over military aid to Ukraine. The characters, the lines and
        the outcome are fiction.
      </p>
    </main>
  );
}

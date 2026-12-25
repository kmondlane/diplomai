import './config.js'; // first, so that every later import sees the settings
import { createApp } from './app.js';
import { chooseOpponent } from './opponents/index.js';

const PORT = process.env.PORT || 3001;
const opponent = chooseOpponent();

createApp({ opponent }).listen(PORT, () => {
  console.log(`DiplomAI server on http://localhost:${PORT}`);
  console.log(`Opponent: ${opponent.label}`);
});

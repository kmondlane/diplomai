import './config.js'; // first, so that every later import sees the settings
import { createApp } from './app.js';
import { chooseOpponent } from './opponents/index.js';

const PORT = process.env.PORT || 3001;
const opponent = chooseOpponent();

// How many proxies stand in front of the server. None by default.
const trustProxy = Number(process.env.TRUST_PROXY) || false;

const server = createApp({ opponent, trustProxy }).listen(PORT, () => {
  console.log(`DiplomAI server on http://localhost:${PORT}`);
  console.log(`Opponent: ${opponent.label}, ${opponent.why}.`);
});

server.on('error', (error) => {
  if (error.code !== 'EADDRINUSE') throw error;
  console.error(`Port ${PORT} is taken. Stop the other program, or set PORT to another number.`);
  process.exitCode = 1;
});

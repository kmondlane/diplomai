import './config.js'; // first, so that every later import sees the settings
import { createApp } from './app.js';
import { chooseOpponent } from './opponents/index.js';

// A setting that is not a whole number stops the server. Taken as it is, a word as
// PORT opens no port, and one as TRUST_PROXY makes all visitors share one limit.
const wholeNumber = (name, usual, most) => {
  const typed = process.env[name]?.trim();
  if (!typed) return usual;
  if (/^\d+$/.test(typed) && Number(typed) <= most) return Number(typed);
  // What it says is not shown, because it may be a key pasted on the wrong line.
  console.error(`${name} must be a whole number from 0 to ${most}. The server did not start.`);
  process.exit(1);
};

const PORT = wholeNumber('PORT', 3001, 65535);
// How many proxies stand in front of the server. None by default.
const trustProxy = wholeNumber('TRUST_PROXY', 0, 10) || false;
const opponent = chooseOpponent();

const server = createApp({ opponent, trustProxy }).listen(PORT, () => {
  console.log(`DiplomAI server on http://localhost:${PORT}`);
  console.log(`Opponent: ${opponent.label}, ${opponent.why}.`);
});

server.on('error', (error) => {
  if (error.code !== 'EADDRINUSE') throw error;
  console.error(`Port ${PORT} is taken. Stop the other program, or set PORT to another number.`);
  process.exitCode = 1;
});

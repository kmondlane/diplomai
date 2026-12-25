import crypto from 'node:crypto';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import GameEngine from './game-engine/GameEngine.js';
import { chooseOpponent } from './opponents/index.js';

const CLIENT = fileURLToPath(new URL('../client/dist', import.meta.url));

// Builds the server without starting it, so that tests can run their own.
export function createApp({ opponent = chooseOpponent(), idleMs = 30 * 60 * 1000 } = {}) {
  const app = express();
  const calls = new Map();
  app.use(express.json());

  const forgetIdleCalls = () => {
    const oldest = Date.now() - idleMs;
    for (const [id, call] of calls) if (call.lastActivity < oldest) calls.delete(id);
  };

  app.post('/api/session/start', (req, res) => {
    forgetIdleCalls();
    const sessionId = crypto.randomUUID();
    const engine = new GameEngine(opponent.create());
    calls.set(sessionId, { engine, lastActivity: Date.now(), busy: false });
    res.status(201).json({
      sessionId,
      opponent: { mode: opponent.mode, label: opponent.label },
      opening: engine.opening,
      state: engine.view(),
    });
  });

  app.post('/api/session/:sessionId/interact', async (req, res) => {
    const call = calls.get(req.params.sessionId);
    if (!call) return res.status(404).json({ error: 'This call has ended. Start a new one.' });

    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!text) return res.status(400).json({ error: 'Say something first.' });
    if (call.engine.over) return res.status(409).json({ error: 'This call is over. Start a new one.' });
    if (call.busy) return res.status(409).json({ error: 'He is still answering your last line.' });

    call.busy = true;
    call.lastActivity = Date.now();
    try {
      res.json(await call.engine.play(text));
    } finally {
      call.busy = false;
    }
  });

  app.post('/api/session/:sessionId/end', (req, res) => {
    calls.delete(req.params.sessionId);
    res.json({ ended: true });
  });

  app.use('/api', (req, res) => res.status(404).json({ error: 'There is nothing at this address.' }));

  // The built client, when there is one.
  app.use(express.static(CLIENT));
  app.get('*', (req, res) => {
    const page = join(CLIENT, 'index.html');
    if (existsSync(page)) return res.sendFile(page);
    res.status(503).type('text').send('The client is not built yet. Run "npm run build" in client/.');
  });

  return app;
}

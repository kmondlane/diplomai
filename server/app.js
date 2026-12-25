import crypto from 'node:crypto';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import GameEngine from './game-engine/GameEngine.js';
import { LIMITS, perMinute } from './limits.js';
import { chooseOpponent } from './opponents/index.js';

const CLIENT = fileURLToPath(new URL('../client/dist', import.meta.url));

// Builds the server without starting it, so that tests can run their own.
export function createApp({
  opponent = chooseOpponent(),
  idleMs = 30 * 60 * 1000,
  limits = LIMITS,
  trustProxy = false,
} = {}) {
  const app = express();
  const calls = new Map();
  app.disable('x-powered-by');
  // Behind a proxy, visitors share its address unless express is told to look past it.
  app.set('trust proxy', trustProxy);
  app.use(express.json({ limit: '10kb' }));

  const forgetIdleCalls = () => {
    const oldest = Date.now() - idleMs;
    for (const [id, call] of calls) if (call.lastActivity < oldest) calls.delete(id);
  };

  const startLimit = perMinute(limits.startsPerMinute, 'Too many new calls. Wait a minute, then try again.');
  const lineLimit = perMinute(limits.linesPerMinute, 'Slow down a little. Wait a moment, then try again.');

  app.post('/api/session/start', startLimit, (req, res) => {
    forgetIdleCalls();
    if (calls.size >= limits.openCalls) {
      return res.status(503).json({ error: 'All lines are busy. Try again in a few minutes.' });
    }
    const sessionId = crypto.randomUUID();
    const engine = new GameEngine(opponent.create());
    calls.set(sessionId, { engine, lastActivity: Date.now(), busy: false, last: null });
    res.status(201).json({
      sessionId,
      opponent: { mode: opponent.mode, label: opponent.label },
      opening: engine.opening,
      state: engine.view(),
      maxLineLength: limits.lineLength,
    });
  });

  app.post('/api/session/:sessionId/interact', lineLimit, async (req, res, next) => {
    const call = calls.get(req.params.sessionId);
    if (!call) return res.status(404).json({ error: 'This call has ended. Start a new one.', restart: true });

    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!text) return res.status(400).json({ error: 'Say something first.' });
    if (text.length > limits.lineLength) {
      return res.status(400).json({ error: `Keep it under ${limits.lineLength} characters.` });
    }

    // The client says which turn it is playing. When an answer got lost on the
    // way, the same line comes in again: send that answer again, not a new turn.
    const { turn } = req.body;
    if (call.last && turn === call.last.turn && text === call.last.text) return res.json(call.last.answer);

    if (call.engine.over) return res.status(409).json({ error: 'This call is over. Start a new one.', restart: true });
    if (call.busy) return res.status(409).json({ error: 'He is still answering your last line.' });
    if (turn !== undefined && turn !== call.engine.turn) {
      return res.status(409).json({ error: 'This call moved on in another window. Start a new one.', restart: true });
    }

    call.busy = true;
    call.lastActivity = Date.now();
    try {
      const answer = await call.engine.play(text);
      call.last = { turn: call.engine.turn - 1, text, answer };
      res.json(answer);
    } catch (error) {
      next(error);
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

  // Four arguments make this express's error handler. Details go to the log only.
  // eslint-disable-next-line no-unused-vars
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error.type === 'entity.too.large') return res.status(413).json({ error: 'That is too long.' });
    if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'That did not arrive in one piece. Try again.' });
    console.error(error);
    res.status(500).json({ error: 'Something went wrong on our side. Try again.' });
  });

  return app;
}

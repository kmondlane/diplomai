import crypto from 'node:crypto';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import GameEngine from './game-engine/GameEngine.js';
import { isReadable } from './game-engine/analyze.js';
import { LIMITS, perMinute, visitorOf } from './limits.js';
import { chooseOpponent } from './opponents/index.js';

const CLIENT = fileURLToPath(new URL('../client/dist', import.meta.url));

// Builds the server without starting it, so that tests can run their own.
export function createApp({
  opponent = chooseOpponent(),
  idleMs = 30 * 60 * 1000,
  limits: ownLimits = {},
  trustProxy = false,
} = {}) {
  const limits = { ...LIMITS, ...ownLimits };
  const app = express();
  const calls = new Map();
  app.disable('x-powered-by');
  // Behind a proxy, visitors share its address unless express is told to look past it.
  app.set('trust proxy', trustProxy);
  app.use((req, res, next) => {
    res.set({
      // Everything the page needs comes from this server, and no other site may
      // show the game in a frame, where the satire label could be cut off.
      'Content-Security-Policy': "default-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
    });
    next();
  });
  // A page on another site can send plain text here without asking, but not JSON.
  app.use('/api', (req, res, next) => {
    if (req.method === 'POST' && !req.is('application/json')) {
      return res.status(415).json({ error: 'Send JSON.' });
    }
    next();
  });
  app.use(express.json({ limit: '10kb' }));

  const forgetIdleCalls = () => {
    const oldest = Date.now() - idleMs;
    for (const [id, call] of calls) if (!call.answering && call.lastActivity < oldest) calls.delete(id);
  };
  // Also when nobody comes by. It does not keep the server running by itself.
  setInterval(forgetIdleCalls, Math.min(idleMs, 60_000)).unref();

  const startLimit = perMinute(limits.startsPerMinute, 'Too many new calls. Wait a minute, then try again.');
  const lineLimit = perMinute(limits.linesPerMinute, 'Slow down a little. Wait a moment, then try again.');

  app.post('/api/session/start', startLimit, (req, res) => {
    forgetIdleCalls();
    const visitor = visitorOf(req.ip);
    const theirs = [...calls].filter(([, call]) => call.visitor === visitor);
    if (theirs.length >= limits.openCallsPerVisitor) {
      theirs.sort(([, one], [, two]) => one.lastActivity - two.lastActivity);
      calls.delete(theirs[0][0]);
    }
    if (calls.size >= limits.openCalls) {
      return res.status(503).json({ error: 'All lines are busy. Try again in a few minutes.' });
    }
    const sessionId = crypto.randomUUID();
    const engine = new GameEngine(opponent.create());
    calls.set(sessionId, { engine, visitor, lastActivity: Date.now(), answering: null, last: null });
    res.status(201).json({
      sessionId,
      opponent: { mode: opponent.mode, label: opponent.label },
      opening: engine.opening,
      state: engine.view(),
      maxLineLength: limits.lineLength,
    });
  });

  app.post('/api/session/:sessionId/interact', lineLimit, async (req, res, next) => {
    forgetIdleCalls();
    const call = calls.get(req.params.sessionId);
    if (!call) return res.status(404).json({ error: 'This call is gone. It was quiet for too long, or the game was restarted. Start a new one.', restart: true });

    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!text) return res.status(400).json({ error: 'Say something first.' });
    if (text.length > limits.lineLength) {
      return res.status(400).json({ error: `Keep it under ${limits.lineLength} characters.` });
    }

    if (!isReadable(text)) {
      return res.status(400).json({ error: 'He only follows English. Try that line in English.' });
    }

    // The client says which turn it is playing. When an answer got lost on the
    // way, the same line comes in again: send that answer again, not a new turn.
    const { turn } = req.body;
    const { answering } = call;
    if (answering && turn === answering.turn && text === answering.text) {
      try {
        return res.json(await answering.answer);
      } catch (error) {
        return next(error);
      }
    }
    if (call.last && turn === call.last.turn) {
      if (text === call.last.text) return res.json(call.last.answer);
      // The player changed the line before trying again. The first one counted,
      // so show what it did and let the game go on.
      return res.status(409).json({
        error: 'Your earlier line did go through. Here is his answer. Your new line is still in the box.',
        missed: { text: call.last.text, ...call.last.answer },
      });
    }

    if (call.engine.over) return res.status(409).json({ error: 'This call is over. Start a new one.', restart: true });
    if (answering) return res.status(409).json({ error: 'He is still answering your last line.' });
    if (turn !== undefined && turn !== call.engine.turn) {
      return res.status(409).json({ error: 'This call moved on in another window. Start a new one.', restart: true });
    }

    call.lastActivity = Date.now();
    const played = call.engine.turn;
    call.answering = { turn: played, text, answer: call.engine.play(text) };
    try {
      const answer = await call.answering.answer;
      call.last = { turn: played, text, answer };
      res.json(answer);
    } catch (error) {
      next(error);
    } finally {
      call.answering = null;
      call.lastActivity = Date.now();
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
    // The request itself was wrong, such as an address that cannot be read.
    if (error.status >= 400 && error.status < 500) {
      return res.status(error.status).json({ error: 'That request was not understood.' });
    }
    console.error(error);
    res.status(500).json({ error: 'Something went wrong on our side. Try again.' });
  });

  return app;
}

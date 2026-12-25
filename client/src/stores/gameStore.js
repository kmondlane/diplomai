import { create } from 'zustand';

// Shows what the server says. No score is worked out here.
const post = async (path, body = {}) => {
  let response;
  try {
    response = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30_000),
    });
  } catch (cause) {
    throw new Error(
      cause.name === 'TimeoutError'
        ? 'He is taking too long to answer. Try again.'
        : 'The line went dead. Check your connection, then try again.',
    );
  }
  const data = await response.json().catch(() => null);
  // Something between the page and the game can answer in its place.
  if (!response.ok || !data?.state) {
    const error = new Error(data?.error ?? 'Something went wrong on the line. Try again.');
    error.restart = data?.restart === true;
    error.missed = data?.missed ?? null;
    throw error;
  }
  return data;
};

// screen: 'intro', 'call' or 'ending'
const fresh = {
  screen: 'intro',
  sessionId: null,
  opponent: null,
  game: null,
  lines: [],
  busy: false,
  error: null,
  lost: false,
  maxLineLength: 500,
};

export const useGameStore = create((set, get) => ({
  ...fresh,

  startCall: async () => {
    if (get().busy) return;
    const old = get().sessionId;
    set({ busy: true, error: null });
    try {
      const { sessionId, opponent, opening, state, maxLineLength } = await post('/api/session/start');
      set({
        ...fresh,
        screen: 'call',
        sessionId,
        opponent,
        game: state,
        maxLineLength,
        lines: [{ speaker: 'opponent', ...opening }],
      });
      if (old) post(`/api/session/${old}/end`).catch(() => {});
    } catch (error) {
      set({ busy: false, error: error.message });
    }
  },

  // Resolves to true when the line went through, so the box can be cleared.
  say: async (text) => {
    const { sessionId, busy, game } = get();
    if (busy || !sessionId || game.status === 'over') return false;
    set({ busy: true, error: null });
    const played = (text, { reply, changes, state }) =>
      set(({ lines }) => ({
        busy: false,
        game: state,
        lines: [...lines, { speaker: 'player', text, changes }, { speaker: 'opponent', ...reply }],
        screen: state.status === 'over' ? 'ending' : 'call',
      }));
    try {
      const answer = await post(`/api/session/${sessionId}/interact`, {
        text,
        turn: game.turn,
      });
      played(text, answer);
      return true;
    } catch (error) {
      // An earlier line had gone through and only its answer was lost.
      if (error.missed) played(error.missed.text, error.missed);
      const over = get().game.status === 'over';
      set({ busy: false, error: over ? null : error.message, lost: error.restart === true });
      return false;
    }
  },
}));

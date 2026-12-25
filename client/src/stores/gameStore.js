import { create } from 'zustand';

// Shows what the server says. No score is worked out here.
const post = async (path, body = {}) => {
  let response;
  try {
    response = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error('The line went dead. Check that the server is running, then try again.');
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    const error = new Error(data?.error ?? 'Something went wrong on the line. Try again.');
    error.status = response.status;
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
};

export const useGameStore = create((set, get) => ({
  ...fresh,

  startCall: async () => {
    if (get().busy) return;
    const old = get().sessionId;
    set({ busy: true, error: null });
    try {
      const { sessionId, opponent, opening, state } = await post('/api/session/start');
      set({
        ...fresh,
        screen: 'call',
        sessionId,
        opponent,
        game: state,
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
    try {
      const { reply, changes, state } = await post(`/api/session/${sessionId}/interact`, { text });
      set(({ lines }) => ({
        busy: false,
        game: state,
        lines: [...lines, { speaker: 'player', text, changes }, { speaker: 'opponent', ...reply }],
        screen: state.status === 'over' ? 'ending' : 'call',
      }));
      return true;
    } catch (error) {
      set({ busy: false, error: error.message, lost: error.status === 404 });
      return false;
    }
  },
}));

import GeminiOpponent, { DEFAULT_MODEL } from './gemini.js';
import ScriptedOpponent from './scripted.js';

// Gemini when there is a key, the stand-in when there is none or when
// OPPONENT=scripted asks for it. `why` is for whoever starts the server.
export function chooseOpponent(env = process.env) {
  const hasKey = Boolean(env.GEMINI_API_KEY?.trim());
  const scriptedOnly = env.OPPONENT?.trim().toLowerCase() === 'scripted';
  if (hasKey && !scriptedOnly) {
    // Google's own lists put "models/" in front of the names.
    const model = env.GEMINI_MODEL?.trim().replace(/^models\//, '') || DEFAULT_MODEL;
    // Anything else may be a key pasted on the wrong line, so it is not shown.
    const shown = /^gemini-[a-z0-9.-]+$/.test(model) ? model : 'the one named in GEMINI_MODEL';
    return {
      mode: 'ai',
      label: GeminiOpponent.label,
      why: `because GEMINI_API_KEY is set. Model: ${shown}. Neither is tried until the first line, and Google may charge for the calls`,
      create: () => new GeminiOpponent({ apiKey: env.GEMINI_API_KEY, model }),
    };
  }
  return {
    mode: 'scripted',
    label: ScriptedOpponent.label,
    why: scriptedOnly ? 'because OPPONENT is set to scripted' : 'because GEMINI_API_KEY is empty',
    create: () => new ScriptedOpponent(),
  };
}

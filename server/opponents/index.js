import GeminiOpponent from './gemini.js';
import ScriptedOpponent from './scripted.js';

// Gemini when there is a key, the stand-in when there is none or when
// OPPONENT=scripted asks for it.
export function chooseOpponent(env = process.env) {
  if (env.GEMINI_API_KEY?.trim() && env.OPPONENT !== 'scripted') {
    return {
      mode: 'ai',
      label: GeminiOpponent.label,
      create: () =>
        new GeminiOpponent({ apiKey: env.GEMINI_API_KEY, model: env.GEMINI_MODEL || undefined }),
    };
  }
  return {
    mode: 'scripted',
    label: ScriptedOpponent.label,
    create: () => new ScriptedOpponent(),
  };
}

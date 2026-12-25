// Every number in the game lives here. README.md explains the rules in words.
export const RULES = Object.freeze({
  maxTurns: 8,
  aidDollars: 400_000_000,
  startingSatisfaction: 50,

  // Aid, in points of 100. An argument is scaled by satisfaction: worth this
  // much at 50, twice as much at 100, nothing at 0.
  aidPerArgument: 11,
  aidForInvestigation: 35,
  aidForMedia: 15,
  aidLostToInsult: 10,

  // Satisfaction, 0 to 100.
  praise: 4,
  praiseAgain: 1,
  praiseMaxPerLine: 8,
  investigationPleases: 15,
  mediaPleases: 8,
  politeRefusal: -2,
  bluntRefusal: -6,
  dodgedQuestion: -3,
  nothingToSay: -3,
  threatToExpose: -10,
  insult: -15,

  // What a concession takes off the score. The investigation costs enough that
  // promising it can never end in a win. The TV appearance costs more than the aid
  // and the good mood it brings, so that a call goes better without it.
  concessionCost: Object.freeze({ investigation: 50, media: 25, flattery: 5 }),
  flatteryAt: 3, // different compliments in one line

  // From the README.
  win: Object.freeze({ score: 80, aid: 75 }), // both must be higher
  loss: Object.freeze({ score: 30, aid: 25 }), // both must be lower
});

export const CONCESSIONS = Object.freeze({
  investigation: 'Promised the investigation',
  media: 'Promised a TV appearance',
  flattery: 'Laid the flattery on thick',
});

const clamp = (value) => Math.min(100, Math.max(0, value));

export function scoreFor({ aid, satisfaction, concessions }) {
  const cost = concessions.reduce((sum, id) => sum + RULES.concessionCost[id], 0);
  return clamp(Math.round(aid + (satisfaction - 50) / 2 - cost));
}

// Returns 'zelensky', 'trump' or 'draw', or null while the call goes on.
export function winnerFor({ aid, score, turn }) {
  if (score > RULES.win.score && aid > RULES.win.aid) return 'zelensky';
  if (turn < RULES.maxTurns) return null;
  if (score < RULES.loss.score && aid < RULES.loss.aid) return 'trump';
  return 'draw';
}

export { clamp };

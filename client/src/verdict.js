export const millions = (dollars) => `$${Math.round(dollars / 1_000_000)} million`;

// What the ending says, from the numbers the server sent.
export function verdict({ winner, aid, aidDollars, aidTotalDollars, score, concessions, goal }) {
  const money = millions(aidDollars);
  if (winner === 'zelensky') {
    return { title: 'You win', text: `You got ${money} moving and kept your score at ${score}.` };
  }
  if (winner === 'trump') {
    return {
      title: 'He wins',
      text: aid === 0 ? 'He hung up and kept all of the money.' : `He hung up and kept most of the money. You got ${money}.`,
    };
  }
  if (concessions.some(({ id }) => id === 'investigation')) {
    return {
      title: 'A draw',
      text: `You got ${money}, and paid for it with the investigation. That promise puts a win out of reach.`,
    };
  }
  // Enough money and still no win: the score is what fell short.
  if (aid > goal.win.aid) {
    return {
      title: 'A draw',
      text: `You got ${money}, enough for a win, but your score ended at ${score}. A win takes more than ${goal.win.score}.`,
    };
  }
  return {
    title: 'A draw',
    text: `You got ${money}. A win takes more than ${millions((aidTotalDollars * goal.win.aid) / 100)}.`,
  };
}

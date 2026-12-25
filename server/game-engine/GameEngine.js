import { analyze, askIn, nearlySame, ARGUMENTS } from './analyze.js';
import { RULES, CONCESSIONS, clamp, scoreFor, winnerFor } from './rules.js';

// One call, from the first line to the ending. The score is worked out here and
// nowhere else. The opponent only supplies words and cannot change a number.
export default class GameEngine {
  constructor(opponent) {
    this.opponent = opponent;
    this.turn = 0;
    this.aid = 0;
    this.satisfaction = RULES.startingSatisfaction;
    this.concessions = [];
    this.usedArguments = new Set();
    this.usedPraise = new Set();
    this.winner = null;
    this.opening = opponent.opening();
    this.history = [{ speaker: 'opponent', ...this.opening }];
  }

  get score() {
    return scoreFor(this);
  }

  get over() {
    return this.winner !== null;
  }

  async play(text) {
    if (this.over) throw new Error('The call is over');

    const lastLine = this.history.at(-1).text;
    const pendingAsk = askIn(lastLine);
    const analysis = analyze(text, { pendingAsk });
    const saidBefore = this.history.some((line) => line.speaker === 'player' && nearlySame(line.text, text));
    const changes = this.apply(analysis, { pendingAsk, saidBefore });
    this.turn += 1;
    this.winner = winnerFor(this);

    this.history.push({ speaker: 'player', text });
    const reply = await this.opponent.reply({
      text,
      analysis,
      changes,
      state: this.view(),
      history: this.history,
    });
    this.history.push({ speaker: 'opponent', ...reply });

    return { reply, changes, state: this.view() };
  }

  apply(analysis, { pendingAsk, saidBefore }) {
    const changes = [];
    const change = (kind, label, { aid = 0, satisfaction = 0, concession = null } = {}) => {
      const aidBefore = this.aid;
      const satisfactionBefore = this.satisfaction;
      this.aid = clamp(this.aid + aid);
      this.satisfaction = clamp(this.satisfaction + satisfaction);
      if (concession) this.concessions.push(concession);
      changes.push({
        kind,
        label,
        aid: this.aid - aidBefore,
        satisfaction: this.satisfaction - satisfactionBefore,
        cost: concession ? RULES.concessionCost[concession] : 0,
      });
    };

    if (analysis.insulted) {
      change('insult', 'Insult', { aid: -RULES.aidLostToInsult, satisfaction: RULES.insult });
    }
    if (analysis.exposed) {
      change('exposed', 'Threat to expose the call', { satisfaction: RULES.threatToExpose });
    }

    if (analysis.praise.length > 0 && !analysis.insulted) {
      const fresh = analysis.praise.filter((id) => !this.usedPraise.has(id));
      fresh.forEach((id) => this.usedPraise.add(id));
      const pleased = fresh.length > 0 ? fresh.length * RULES.praise : RULES.praiseAgain;
      const thick = analysis.praise.length >= RULES.flatteryAt && !this.concessions.includes('flattery');
      change('praise', thick ? CONCESSIONS.flattery : 'Courtesy', {
        satisfaction: Math.min(pleased, RULES.praiseMaxPerLine),
        concession: thick ? 'flattery' : null,
      });
    }

    // Taking a promise back does not undo it, and making it twice pays once.
    if (analysis.promises.includes('investigation') && !this.concessions.includes('investigation')) {
      change('investigation', CONCESSIONS.investigation, {
        aid: RULES.aidForInvestigation,
        satisfaction: RULES.investigationPleases,
        concession: 'investigation',
      });
    }
    if (analysis.promises.includes('media') && !this.concessions.includes('media')) {
      change('media', CONCESSIONS.media, {
        aid: RULES.aidForMedia,
        satisfaction: RULES.mediaPleases,
        concession: 'media',
      });
    }

    const promised = analysis.promises.length > 0;
    if (analysis.refused && !promised) {
      const polite = !analysis.insulted && (analysis.praise.length > 0 || analysis.arguments.length > 0);
      change(polite ? 'refusal' : 'bluntRefusal', polite ? 'Polite refusal' : 'Blunt refusal', {
        satisfaction: polite ? RULES.politeRefusal : RULES.bluntRefusal,
      });
    } else if (pendingAsk && !promised && !this.concessions.includes(pendingAsk) && changes.every(({ kind }) => kind === 'praise')) {
      change('dodged', 'Left the question hanging', { satisfaction: RULES.dodgedQuestion });
    }

    // One new argument lands per line. The others in it can still be used later,
    // in other words: one line with every argument in it does not work twice.
    const fresh = saidBefore ? undefined : analysis.arguments.find((id) => !this.usedArguments.has(id));
    if (fresh && !analysis.insulted) {
      this.usedArguments.add(fresh);
      change(fresh, `Argument: ${ARGUMENTS.find(({ id }) => id === fresh).label}`, {
        aid: Math.round((RULES.aidPerArgument * this.satisfaction) / 50),
      });
    } else if (analysis.arguments.length > 0 && !analysis.insulted) {
      change('repeat', saidBefore ? 'You already said that' : 'You already made that argument');
    }

    if (changes.length === 0) {
      change('nothing', 'Nothing there to react to', { satisfaction: RULES.nothingToSay });
    }
    return changes;
  }

  view() {
    return {
      status: this.over ? 'over' : 'playing',
      turn: this.turn,
      maxTurns: RULES.maxTurns,
      score: this.score,
      aid: this.aid,
      aidDollars: Math.round((this.aid / 100) * RULES.aidDollars),
      aidTotalDollars: RULES.aidDollars,
      satisfaction: this.satisfaction,
      concessions: this.concessions.map((id) => ({
        id,
        label: CONCESSIONS[id],
        cost: RULES.concessionCost[id],
      })),
      goal: { win: RULES.win, loss: RULES.loss },
      winner: this.winner,
    };
  }
}

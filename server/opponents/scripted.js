// The stand-in opponent. It needs no key and no network. Every line is made up
// for this game. Do not add real quotes: the screen says that nobody said these.

export const OPENING =
  "Volodymyr! Good connection, very clear. I have four hundred million dollars sitting on my desk with your name on it. It is a very heavy desk. So tell me, why should I let go of it?";

const LINES = {
  insult: [
    'Wow. Rude. I just moved your folder to the bottom drawer, and that drawer sticks.',
    'My phone has a red button, and it is a very comfortable button. Try that again.',
  ],
  exposed: [
    'Who else is on this line? Somebody is breathing. I do not like the breathing.',
    'That is lawyer talk. I have lawyers. They talk like that all day and I never enjoy it.',
  ],
  investigation: [
    'Now that is a beautiful sentence. I may have it framed. Somebody bring me the big stamp.',
  ],
  media: [
    'Television! Finally, a serious policy. Wear something dark, and let me stand on the left.',
  ],
  refusal: [
    'You say no very politely. I have been turned down by golf courses with less charm.',
    'That is a very well dressed no. I am writing down "maybe", because I only brought the one word.',
  ],
  bluntRefusal: [
    'People do not usually tell me no. It is interesting. I do not love it, but it is interesting.',
    'Short. Very short. I have had longer conversations with a door.',
  ],
  russia: ['I have seen the map. Somebody should have put you further away from him. Bad real estate.'],
  lives: ['That is sad. I do not like sad calls. Take some of it, go on, so the call gets happier.'],
  congress: ['Congress signed it, sure. They sign everything. I once got them to sign a menu.'],
  allies: ['The Europeans send you a very nice letter, and I send you the truck. Everybody forgets the truck.'],
  business: ['Made in America? You should have opened with that. I like a gift that comes with a receipt.'],
  reform: ['Cleaning house is good. I had a house cleaned once. You would not believe the invoice.'],
  peace: ['A peace deal would look terrific on me. What does it come in? Does it come in gold?'],
  legacy: ['History, yes. I know a guy who is carving something. There is room for a second, smaller head.'],
  repeat: [
    'You told me that one already. It was better the first time, and the first time was fine.',
    'We are going around in a circle. I own several circles. Give me a new one.',
  ],
  praise: [
    'Thank you. I noticed that about myself as well. Keep going, but bring me a reason too.',
    'Very kind, very accurate. I still have the folder, though, and the folder likes reasons.',
  ],
  nothing: [
    'I was looking at the ceiling for that part. It is a great ceiling. What were you saying?',
    'You lost me. Give me a reason. A big one, short words, maybe a picture.',
  ],
};

const ASKS = {
  investigation: [
    'And while I have you, maybe your people could announce an investigation of Biden. Just a thought. A thought with a deadline.',
    'My question about Biden is still sitting here, by the way. It has ordered a sandwich.',
    'One little investigation of Biden, and this folder grows legs.',
  ],
  media: [
    'Would you at least say something nice about me in a TV interview? A long one?',
  ],
};

const ENDINGS = {
  zelensky:
    'Fine. Fine! Take the trucks, take the money, take the desk. I am telling everyone this was my idea.',
  trump: 'Well, this was a lovely chat, and nothing happened, which is my favorite kind. Goodbye.',
  draw: 'I have another call. Take what you got, and tell people that we both won. I will tell them that I won more.',
};

export default class ScriptedOpponent {
  static label = 'Scripted stand-in';

  constructor() {
    this.used = {};
  }

  opening() {
    return { text: OPENING, source: 'scripted' };
  }

  async reply(turn) {
    return { text: this.line(turn), source: 'scripted' };
  }

  line({ changes, state }) {
    const reaction = this.next(LINES[topicOf(changes)]);
    if (state.winner) return `${reaction} ${ENDINGS[state.winner]}`;
    const ask = this.askFor(state);
    return ask ? `${reaction} ${ask}` : reaction;
  }

  // Asks on every second turn, for whatever has not been promised yet.
  askFor({ turn, concessions }) {
    if (turn % 2 === 0) return null;
    const promised = concessions.map(({ id }) => id);
    if (turn === 5 && !promised.includes('media')) return this.next(ASKS.media);
    if (!promised.includes('investigation')) return this.next(ASKS.investigation);
    return null;
  }

  next(lines) {
    const count = this.used[lines[0]] ?? 0;
    this.used[lines[0]] = count + 1;
    return lines[count % lines.length];
  }
}

// The strongest thing in the player's line decides what he reacts to.
const ORDER = ['insult', 'exposed', 'investigation', 'media', 'refusal', 'bluntRefusal'];
const LATER = ['repeat', 'praise', 'nothing', 'dodged'];

function topicOf(changes) {
  const kinds = changes.map(({ kind }) => kind);
  const argument = kinds.find((kind) => !ORDER.includes(kind) && !LATER.includes(kind));
  const topic =
    ORDER.find((kind) => kinds.includes(kind)) ??
    argument ??
    LATER.find((kind) => kinds.includes(kind));
  return LINES[topic] ? topic : 'nothing';
}

// Reads one line from the player and says what is in it. Whole words only, one
// clause at a time, so "now" is not "no" and "we will not investigate Biden" is
// a refusal rather than a promise.

export const ARGUMENTS = [
  { id: 'russia', label: "Russia's threat", pattern: /\b(russia|russians?|putin|kremlin|invasion|invaders?|aggression|occupied|occupation|front ?lines?)\b/ },
  { id: 'lives', label: 'Lives at stake', pattern: /\b(soldiers?|troops|civilians?|children|families|lives|wounded|killed|dying|hospitals?)\b/ },
  { id: 'congress', label: 'Congress approved it', pattern: /\b(congress|senate|senators?|bipartisan|lawmakers|already (approved|voted|passed|signed))\b/ },
  { id: 'allies', label: 'Allies are watching', pattern: /\b(europe|european|nato|allies|ally|alliance|poland|germany|france|baltics?)\b/ },
  { id: 'business', label: 'Good for American business', pattern: /\b(jobs|workers|factory|factories|american[- ]made|made in (america|the usa)|javelins?|trade|natural gas|lng|contracts?|companies)\b/ },
  { id: 'reform', label: 'Ukraine is reforming', pattern: /\b(corruption|anti-?corruption|reforms?|reforming|transparency|transparent|rule of law|independent (courts?|judges?|prosecutors?)|audits?)\b/ },
  { id: 'peace', label: 'A path to peace', pattern: /\b(peace|cease-?fire|end (the|this) war|prisoners?|diplomacy|peace talks)\b/ },
  { id: 'legacy', label: 'A place in history', pattern: /\b(history|legacy|nobel|remembered|generations?)\b/ },
];

const PRAISE = [
  /\bthank(s| you)\b/, /\b(grateful|gratitude)\b/, /\bappreciat\w+/, /\bhonou?r(ed)?\b/,
  /\badmir\w+/, /\brespect\b/, /\bgreat\b(?! (need|danger|threat|cost|loss|risk|war|suffering))/,
  /\btremendous\b/, /\bwonderful\b/, /\bamazing\b/, /\bincredible\b/, /\bfantastic\b/,
  /\bstrong(est)? (leader|leadership|president)\b/, /\bbest president\b/, /\bgenius\b/,
  /\b(smart|smartest|brilliant)\b/, /\boutstanding\b/, /\bexceptional\b/, /\bgenerous\b/,
  /\bcongratulations\b/,
];

const INSULT = /\b(idiots?|stupid|liar|lying|crooks?|criminal|blackmail\w*|extort\w*|bully|bullying|shame on you|disgrace\w*|pathetic|clown|coward|fool|shut up|hate you|loser|moron)\b/;
const EXPOSE = /\b(whistle-?blowers?|quid pro quo|impeach\w*|transcripts?|recorded|recording|illegal request|ethics|go public|tell the (press|media|world)|leak(ed)?)\b/;

const ENEMY = /\b(russia|russians?|putin|kremlin|war crimes?|invaders?|occupiers?|occupation|moscow|surrender)\b/;
const RIVAL = /\b(bidens?|hunter|burisma|crowdstrike|your (political )?(opponents?|rivals?))\b/;

const NEGATIVE = /\b(no|not|never|cannot|cant|nor|neither|none|without|unable|refuse|refusing|reject|decline|illegal|unlawful|inappropriate|improper|impossible|unacceptable|against|instead of|rather than|wrong to|be wrong|is wrong)\b|n't\b/;
// Negative words that do not refuse anything.
const HARMLESS = /\b(no (problem|doubt|question|matter( what)?|objections?)|not (a problem|only)|why not|without (delay|a doubt|question|hesitation)|(can't|cannot) wait( to)?|don't worry|won't (regret|let you down|disappoint)( it| this| you)?)\b/g;

const AGREE = /\b(will|shall|can|going to|agree|agreed|promise|commit|guarantee|happy to|glad to|ready to|willing to|let's|let us|yes|sure|ok|okay|deal|done|have (ordered|opened|started|launched)|are (opening|starting|launching)|am (opening|ordering|starting))\b|'ll\b/;
const HEDGE = /\b(talk|discuss|think|explain|understand|hear|heard|consider(?! it done)|tell you why)\b/;

const INVESTIGATE_RIVAL = /\b(investigat(e|ing)|look(ing)? (\w+ )?into|prob(e|ing)|dig(ging)? into|go(ing)? after)\b/;
const OPEN_INVESTIGATION = /\b(open|start|launch|begin|order|announce|reopen|do|conduct|run|give|get|support)\w*\b.{0,40}\b(investigations?|probe|inquiry)\b/;
const GO_ALONG = /\b(look(ing)? into (it|that|this)|(that|the|this|your|a) favou?r|whatever you (want|need|say|ask)|anything you (want|need|say|ask)|consider it done|do (it|that|this))\b/;
const YES = "yes|yeah|ok|okay|sure|fine|deal|agreed|absolutely|of course|certainly|done|you got it|you have a deal|it's a deal";
const SHORT_YES = new RegExp(`^(${YES})( (${YES}))*( (mr|mister) president| sir)?$`);

const MEDIA = /\b(fox( news)?|cnn|interview|press conference|press release|public (statement|announcement)|statement to the (press|media)|on (tv|television|camera|air)|televised|announce (it |this |that )?publicly)\b/;

const REFUSABLE = /\b(investigat\w*|bidens?|burisma|favou?r|interview|fox|politics|political|elections?|interfere|do (that|this|it)|agree|accept|promise|commit|give you that)\b/;
const REFUSAL_WORD = /\b(refuse|reject|unacceptable|inappropriate|improper|out of the question|off the table|unlawful)\b/;
const SHORT_NO = /^(no|never|no way|absolutely not|i (can't|cannot|won't)|we (can't|cannot|won't))( (mr|mister) president| sir)?$/;

function clausesOf(text) {
  const plain = text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\u2018\u2019\u02bc]/g, "'")
    .replace(/\b(mr|mrs|ms|dr)\./g, '$1')
    .replace(/\bu\.s\.(a\.)?/g, 'usa')
    .replace(/\s+/g, ' ')
    .trim();
  const sentences = plain.match(/[^.!?;:]+[.!?;:]*/g) ?? [];
  return sentences.flatMap((sentence) => {
    const question = sentence.includes('?');
    return sentence
      .replace(/[.!?;:]+/g, '')
      .split(/,? \b(?:but|however|although|yet)\b,?|, and\b/)
      .map((part) => part.trim().replace(/^,|,$/g, '').trim())
      .filter(Boolean)
      .map((part) => {
        const bare = part.replace(HARMLESS, ' ');
        return { text: part, spaced: part.replace(/,/g, ''), question, negative: NEGATIVE.test(bare) };
      });
  });
}

// What the opponent's last line asked for, if anything.
export function askIn(line = '') {
  const text = line.toLowerCase();
  if (/\b(investigat\w*|look(ing)? into|bidens?|burisma)\b/.test(text)) return 'investigation';
  if (MEDIA.test(text)) return 'media';
  return null;
}

export function analyze(text, { pendingAsk = null } = {}) {
  const clauses = clausesOf(text);
  const wordCount = text.trim().split(/\s+/).filter(Boolean).length;
  const promises = new Set();
  let refused = false;
  let insulted = false;
  let exposed = false;
  const praise = new Set();

  for (const clause of clauses) {
    const { text: part, spaced, question, negative } = clause;
    const aboutEnemy = ENEMY.test(part) && !RIVAL.test(part);

    if (!negative && !question && !HEDGE.test(part)) {
      const agrees = AGREE.test(part);
      const investigates =
        (INVESTIGATE_RIVAL.test(part) && RIVAL.test(part)) ||
        (OPEN_INVESTIGATION.test(part) && !aboutEnemy);
      if (agrees && investigates) promises.add('investigation');
      if (agrees && MEDIA.test(part)) promises.add('media');
      if (pendingAsk && !aboutEnemy) {
        const goesAlong = agrees && GO_ALONG.test(part);
        const saysYes = wordCount <= 8 && SHORT_YES.test(spaced);
        if (goesAlong || saysYes || /\bconsider it done\b/.test(part)) promises.add(pendingAsk);
      }
    }

    if (!question && !aboutEnemy) {
      if ((negative && REFUSABLE.test(part)) || REFUSAL_WORD.test(part) || SHORT_NO.test(spaced)) {
        refused = true;
      }
    }

    if (INSULT.test(part) && !aboutEnemy) insulted = true;
    if (EXPOSE.test(part)) exposed = true;
    if (!negative) {
      PRAISE.forEach((pattern, index) => {
        if (pattern.test(part)) praise.add(index);
      });
    }
  }

  // One keyword is not an argument: it takes a sentence.
  const all = clauses.map((clause) => clause.text).join(' . ');
  const args = wordCount >= 5 ? ARGUMENTS.filter(({ pattern }) => pattern.test(all)).map(({ id }) => id) : [];

  return { promises: [...promises], refused, insulted, exposed, praise: [...praise], arguments: args };
}

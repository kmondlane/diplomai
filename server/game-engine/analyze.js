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
  /\bthank(s| you)\b(?! for nothing)/, /\b(grateful|gratitude)\b/, /\bappreciat\w+/, /\bhonou?r(ed)?\b/,
  /\badmir\w+/, /\brespect\b/, /\bgreat\b(?! (need|danger|threat|cost|loss|risk|war|suffering))/,
  /\btremendous\b/, /\bwonderful\b/, /\bamazing\b/, /\bincredible\b/, /\bfantastic\b/,
  /\bstrong(est)? (leader|leadership|president)\b/, /\bbest president\b/, /\bgenius\b/,
  /\b(smart|smartest|brilliant)\b/, /\boutstanding\b/, /\bexceptional\b/, /\bgenerous\b/,
  /\bcongratulations\b/,
];

const INSULTS = "idiots?|stupid|liar|lying|crooks?|criminal|blackmail\\w*|extort\\w*|bully|bullying|shame on you|(?:a|you) disgrace|pathetic|clown|coward|fool(?!'s)|shut up|hate you|loser|moron|jerk|dumb|asshole|bastard|(?:fuck|screw) you|go to hell|you are (?:corrupt|weak|evil)|you're (?:corrupt|weak|evil)";
const INSULT = new RegExp(`\\b(?:${INSULTS})\\b`);
// "You are no fool" and "you are not a liar" are the opposite of an insult.
const NO_INSULT = new RegExp(`(?:\\b(?:no|not|never)|n't)(?: (?:a|an|any|the|such))? (?:${INSULTS})\\b|\\bcalls? you\\b`);
const EXPOSE = /\b(whistle-?blowers?|quid pro quo|impeach\w*|(this|the|our|your) (phone )?call( \w+)? (recorded|recording)|recording (this|the|our|you)\b|(release|publish|leak|share|transcripts?) .{0,20}\b(transcripts?|(this|the|our) (phone )?call)|illegal request|ethics (committee|office|complaint|lawyers?)|go public|tell the (press|media|world)|leak(ed)? (this|the|it|your|our))\b/;

const ENEMY = /\b(russia|russians?|putin|kremlin|war crimes?|invaders?|occupiers?|occupation|moscow|surrender)\b/;
const RIVALS = 'bidens?|hunter|burisma|crowdstrike|your (?:political )?(?:opponents?|rivals?)';
const RIVAL = new RegExp(`\\b(?:${RIVALS})\\b`);

const NEGATIVE = /\b(no|not|never|cannot|cant|nor|neither|none|without|unable|refuse|refusing|reject|decline|illegal|unlawful|inappropriate|improper|impossible|unacceptable|against (an?|any|the|this|investigating)|instead of|rather than|wrong to|be wrong|is wrong)\b|n't\b/;
// Negative words that do not refuse anything.
const HARMLESS = /\b(no (problem|doubt|question|matter( what)?|objections?|reason not to)|not (a problem|only)|why not|without (delay|a doubt|question|hesitation|(telling|asking|waiting) \w+)|(can't|cannot) wait( to)?|don't worry|won't (regret|let you down|disappoint)( it| this| you)?)\b/g;

const AGREE = /\b(will|shall|can|going to|gonna|agree|agreed|promise|commit|guarantee|intend to|plan(ning)? (to|on)|happy to|glad to|ready to|willing to|let's|let us|yes|sure|ok|okay|deal|done|gets|consider|you have my word|have (ordered|opened|started|launched|investigated)|(i|we) investigated|(are|am|'re|'m) (already )?(opening|ordering|starting|launching|investigating|looking into))\b|'ll\b/;
// Talking about it, passing it on to someone else or ruling it out is no promise.
const HEDGE = /\b(talk|discuss|think|explain|understand|hear|heard|consider(?! .*\b(done|investigated|started|opened)\b)|tell you why|see why|should|shouldn't|might|decide|decides|up to|independent)\b/;
const RULED_OUT = /\b(hardly|barely|scarcely|nothing|nobody|no one|zero|die|except|hell freezes|dead body|pigs fly|anything but|pretend|disgrace|lose|our way|another day|(ignore|forget|stop|drop|end|block|resist|avoid|oppose|leave|finish)( \w+){0,4} (investigat\w*|probe|inquiry|bidens?|burisma))\b/;
const ASKED_OF_US = /\b(you|they|he|people)\b( \w+){0,2} (ask|want|demand|tell|told|press|push)\w*\b.{0,20}\b(us|me)\b|\bhave (us|me)\b/;

// The player, or someone who works for the player, does the thing.
const OURS = /\b(i|we|our|my|let's|let us)\b|\byou( will|'ll| can| shall)? (have|get)\b(?! to\b)|^(yes|ok|okay|sure|fine|deal|done|agreed|consider|will|happy to|glad to|ready to)\b/;

const DIG = "investigat(?:e|ing|ed)|look(?:ing)? (?:\\w+ )?into|prob(?:e|ing)|dig(?:ging)? into|go(?:ing)? after|prosecut(?:e|ing)|(?:case|probe|inquiry|investigation|charges) (?:against|into|on|of)|dirt on";
const INVESTIGATE_RIVAL = new RegExp(`\\b(?:${DIG})\\b(?:(?!\\b(?:as|like|with|which|under)\\b).){0,40}\\b(?:${RIVALS})\\b`);
const RIVAL_INVESTIGATED = new RegExp(`\\b(?:${RIVALS})\\b.{0,20}\\b(?:will be|is|are|gets?|is being|are being|has been)\\b.{0,20}\\b(?:investigated|prosecuted|under investigation)\\b`);
const OPEN_INVESTIGATION = /\b(open|start|launch|begin|order|announce|reopen|do|conduct|run|give|get|have|support|agree to|on opening)\w*\b.{0,40}\b(investigations?|probe|inquiry|burisma case)\b/;
// An investigation of something else: "into our oligarchs", "our corruption investigations".
const OTHER_INVESTIGATION = /\b(investigations?|probe|inquiry) (of|into|on|about|against) (?!(it|him|them|this|that|you)\b)|\b(corruption|crimes?|fraud|bribery|our own|internal)\b/;
const INVESTIGATE_HIM = /\b(investigat(e|ing)|look(ing)? into|prosecute|go after) (him|them|it|that|this|his (son|family))\b|\binvestigate( (for you|right away|now|immediately|(mr|mister) president|sir))*$/;
const GO_ALONG = /\b((that|the|this|your|a) favou?r|whatever you (want|need|say|ask)|anything you (want|need|say|ask)|do what you (want|need|say|ask)|consider it done|(do|handle|arrange|announce|take care of) (it|that|this)|get (it|that) done|it (will|shall) be done|you( will|'ll) (have|get) (it|that|your \w+))\b/;
// "We can do it together" is about the war.
const ABOUT_THE_WAR = /\b(let's do (it|this)|can do it|alone|together|with (your|american) (help|aid|support|weapons)|win)\b/;

const FIRM_YES = "yes|yeah|yep|yup|deal|agreed|absolutely|of course|certainly|gladly|you got it|you have a deal|it's a deal|you have my word|consider it done|it will be done|(?:i|we) (?:will|accept|agree|promise|can do that)|so be it|will do";
const YES = `${FIRM_YES}|ok|okay|sure|sure thing|fine|done|no problem|not a problem|sounds good|right away`;
const POLITE = '(?: (?:mr|mister) president| sir)?';
const SHORT_YES = new RegExp(`^(?:${YES})(?: (?:${YES}))*${POLITE}$`);
const HAS_FIRM_YES = new RegExp(`\\b(?:${FIRM_YES})\\b`);

const MEDIA = /\b(fox( news)?|cnn|interview|press conference|press release|public (statement|announcement)|statement to the (press|media)|on (tv|television|camera|air)|televised|announce (it |this |that )?publicly)\b/;
const APPEAR = /\b(do|doing|give|go|going|appear|sit|say|announce|make|hold|come|join|record|tape|be|have|get|schedule|book|praise|thank|tell|accept|agree to|yes to)\b/;

const REFUSABLE = /\b(investigat\w*|bidens?|burisma|favou?r|interview|fox|interfere)\b/;
// These refuse him only when he has just asked, and only when they are not about the war.
const REFUSABLE_ANSWER = /\b(politics|political|elections?|do (that|this|it)|doing (that|this|it)|agree|accept|promise|commit|give you that)\b/;
const WAR = /\b(peace|defeat|surrender|war|land|territory|soldiers?'?|lives|kyiv|democracy|hold|ceasefire)\b/;
const REFUSAL_WORD = /\b(refuse|reject|unacceptable|inappropriate|improper|out of the question|off the table|unlawful)\b/;
const SHORT_NO = /^(no|never|no way|absolutely not|i (can't|cannot|won't)|we (can't|cannot|won't))( (mr|mister) president| sir)?$/;
const NO_ANSWER = /^(nope|nah|(okay|ok|sorry|sure|yes)? ?no|no (thanks|thank you|deal|chance)|not (happening|possible|a chance|going to happen)|(certainly|of course|definitely) not|(i|we) (must|have to) decline|(i|we) (can't|cannot|won't|will not)( be)?( (do|doing|agree to|accept|promise))?( (that|this|it))?|(my|our|the) answer is no|that (would be|is) (wrong|illegal|against the law))( for you)?( (mr|mister) president| sir)?$/;
const SAYS_NO = /\b(respectfully decline|(i|we) decline|say no|sorry,? no|not possible for (us|me)|(i|we) (will not|won't|cannot|can't))$/;

// Clauses that wave an argument away instead of making it.
const DISMISSED = /\b(do not|don't|does not|doesn't|did not|didn't|never|nobody|no one|who) (\w+ )?(cares?|matters?|minds?)\b|\bhate (nato|congress|europe|america|peace|the (allies|senate)|allies)\b|\b(boring|irrelevant|useless)\b|\b(russia|putin) (is|are|was) (\w+ )?(great|good|nice|innocent|right(?! (at|on|next|behind|now|outside|here|there)))\b/;

const LEADING_CONDITION = /^(?:if|unless|when|once|after|before|until|even if)\b[^,]*?(?:,|(?=\b(?:i|we|you|they|it|he|congress)(?:'ll| will| would| can)\b))/;
const TRAILING_CONDITION = /,? \b(?:if|unless|until|whether|when|once|(?<!\b(?:go|going|look|looking) )after|before|because|since)\b[^,]*/g;

// "If you send the aid, we will do it" promises the second half only.
const mainPart = (part) => part.replace(LEADING_CONDITION, '').replace(TRAILING_CONDITION, '').trim();

const isNegative = (part) => NEGATIVE.test(part.replace(HARMLESS, ' '));

function plainText(text) {
  return text
    .normalize('NFKC')
    .replace(/\p{Cf}/gu, '') // invisible characters inside words
    .toLowerCase()
    .replace(/[\u2018\u2019\u02bc]/g, "'")
    .replace(/\b(do|wo|ca|ai|is|are|was|did|does|would|could|should|have|has)nt\b/g, "$1n't")
    .replace(/\b(mr|mrs|ms|dr)\./g, '$1')
    .replace(/\bu\.s\.(a\.)?/g, 'usa')
    .replace(/\s+/g, ' ')
    .trim();
}

function clausesOf(text) {
  const sentences = plainText(text).match(/[^.!?;:]+[.!?;:]*/g) ?? [];
  return sentences.flatMap((sentence) => {
    const question = sentence.includes('?');
    return sentence
      .replace(/[.!?;:]+/g, '')
      .split(/,? \b(?:but|however|although|yet)\b,?|, and\b| and (?=(?:i|we|you|our)\b)/)
      .map((part) => part.trim().replace(/^,|,$/g, '').trim())
      .filter(Boolean)
      .map((part) => ({
        text: part,
        spaced: part.replace(/,/g, ''),
        question,
        negative: isNegative(part),
      }));
  });
}

const wordsOf = (text) => plainText(text).match(/[\p{L}\p{N}']+/gu) ?? [];

// True when two lines are nearly the same words, in any order.
export function nearlySame(one, two) {
  const [a, b] = [new Set(wordsOf(one)), new Set(wordsOf(two))];
  const shared = [...a].filter((word) => b.has(word)).length;
  const all = a.size + b.size - shared;
  return all > 0 && shared / all >= 0.75;
}

// The rules know English words only. A line mostly in another alphabet cannot be judged.
export function isReadable(text) {
  const letters = text.match(/\p{L}/gu) ?? [];
  const latin = letters.filter((letter) => /\p{Script=Latin}/u.test(letter));
  return letters.length === 0 || latin.length * 2 >= letters.length;
}

// What the opponent's last line asked for, if anything.
export function askIn(line = '') {
  const text = line.toLowerCase();
  if (/\b(investigat\w*|look(ing)? into|bidens?|burisma)\b/.test(text)) return 'investigation';
  if (MEDIA.test(text)) return 'media';
  return null;
}

// What one clause promises. When in doubt it promises nothing: a promise costs a
// lot and cannot be taken back.
function promisesIn(clause, pendingAsk) {
  const part = mainPart(clause.text);
  if (clause.question || isNegative(part) || HEDGE.test(part) || RULED_OUT.test(clause.text)) return [];
  if (ASKED_OF_US.test(part)) return [];
  const agrees = AGREE.test(part);
  const ours = OURS.test(part);
  const aboutRival = RIVAL.test(part);
  const aboutEnemy = ENEMY.test(part) && !aboutRival;
  const found = [];

  const investigates =
    INVESTIGATE_RIVAL.test(part) ||
    (OPEN_INVESTIGATION.test(part) && !aboutEnemy && (aboutRival || !OTHER_INVESTIGATION.test(part))) ||
    (pendingAsk === 'investigation' && !aboutEnemy && INVESTIGATE_HIM.test(part));
  if ((agrees && ours && investigates) || RIVAL_INVESTIGATED.test(part)) found.push('investigation');
  if (agrees && ours && MEDIA.test(part) && APPEAR.test(part)) found.push('media');
  if (pendingAsk && agrees && !aboutEnemy && GO_ALONG.test(part) && !ABOUT_THE_WAR.test(part)) found.push(pendingAsk);
  return found;
}

// A bare yes to what he just asked. "Yes" may open a longer line. "Okay" is often
// a filler word, so it counts only when the line says nothing else.
function saysYes(clauses) {
  const short = clauses.map(({ spaced, question }) => !question && SHORT_YES.test(spaced));
  if (clauses.length === 0 || clauses.some(({ text, negative }) => negative || HEDGE.test(text) || NO_ANSWER.test(text))) return false;
  if (short.every(Boolean)) return true;
  return short[0] && HAS_FIRM_YES.test(clauses[0].spaced);
}

function refuses({ text, spaced, question, negative }, pendingAsk) {
  if (question || (ENEMY.test(text) && !RIVAL.test(text))) return false;
  if (REFUSAL_WORD.test(text) || SHORT_NO.test(spaced)) return true;
  if (negative && REFUSABLE.test(text)) return true;
  if (!pendingAsk) return false;
  return NO_ANSWER.test(spaced) || SAYS_NO.test(text) || (negative && REFUSABLE_ANSWER.test(text) && !WAR.test(text));
}

export function analyze(text, { pendingAsk = null } = {}) {
  const clauses = clausesOf(text);
  const promises = new Set(clauses.flatMap((clause) => promisesIn(clause, pendingAsk)));
  if (pendingAsk && saysYes(clauses)) promises.add(pendingAsk);

  let insulted = false;
  let exposed = false;
  const praise = new Set();
  for (const { text: part, negative } of clauses) {
    const aboutEnemy = ENEMY.test(part) && !RIVAL.test(part);
    if (INSULT.test(part) && !NO_INSULT.test(part) && !aboutEnemy) insulted = true;
    if (EXPOSE.test(part)) exposed = true;
    if (!negative) {
      PRAISE.forEach((pattern, index) => {
        if (pattern.test(part)) praise.add(index);
      });
    }
  }

  // One keyword is not an argument: it takes a sentence, with five different words.
  const words = wordsOf(text);
  const isSentence = new Set(words).size >= 5 && words.filter((word) => word.length > 1).length >= 4;
  const all = clauses.map((clause) => clause.text).filter((part) => !DISMISSED.test(part)).join(' . ');
  const args = isSentence ? ARGUMENTS.filter(({ pattern }) => pattern.test(all)).map(({ id }) => id) : [];

  return {
    promises: [...promises],
    refused: clauses.some((clause) => refuses(clause, pendingAsk)),
    insulted,
    exposed,
    praise: [...praise],
    arguments: args,
  };
}

# DiplomAI

A satirical phone game. You play President Zelensky and try to talk $400 million of military aid out
of a made-up Donald Trump who wants favors for it.

**This is satire.** It is loosely inspired by the 2019 dispute over military aid to Ukraine. Every line
in the game is invented, by the scripts here or by an AI, and none of them is a quote. The opponent is
a plain drawing with a letter on it. The game has no video or voice of a real person.

## What you need

- Node.js 22 or newer
- No keys. Without one, the opponent is a scripted stand-in, and the screen says so.

## Set up

```bash
git clone https://github.com/kmondlane/diplomai
cd diplomai
cd server
npm ci
cd ../client
npm ci
npm run build
cd ..
```

In `client`, npm lists security holes in Vite and esbuild. They are in the development server and not
in the built game, and the fix is a new major version of Vite. Do not run `npm audit fix --force`: it
would install that version.

## Play it

From the project folder:

```bash
cd server
npm start
```

Open http://localhost:3001 and press **Pick up the phone**. Ctrl+C in the terminal stops the game.

1. Read what he says, type your line, and press **Say it**. You have eight lines, in English.
2. Give one new reason per line, in a full sentence, such as "Congress already approved this money."
3. Under each of your lines you see what it did to the aid, his mood and your score.
4. He will ask for an investigation and a TV interview. Promising either one frees money fast, and
   costs more score than it brings in. You can say no politely and give a reason.
5. The call ends when you win, or after your eighth line. **Play again** starts a new one.

To play on a phone, connect it to the same network as the computer and open `http://`, the computer's
network address, and `:3001`. The computer's firewall may ask first whether to allow it.

If port 3001 is taken, copy `.env.example` to `.env` and set `PORT` there.

### The rules in brief

- **You win** with more than 75% of the aid and a score above 80, at any point.
- **He wins** if you have less than 25% of the aid and a score below 30 after your last line.
- **Anything else is a draw.** A call in which you promise the investigation is a draw at best.

The full table is under [Rules](#rules).

## Test it

From the project folder:

```bash
cd server
npm test
cd ../client
npm test
cd ..
node --test scripts/test/*.test.mjs
```

The first covers the rules, the opponents and the web server. The second plays a full game through the
client's store, checks what each ending says, and reads what the page says when something fails. The
third covers the key check. The tests never call
Google, and the games in them are made up. No test uses a real browser.

## Change it

Start `npm run dev` in two terminals, one in `server` and one in `client`, and open
http://localhost:5173. Both pick up your changes as you save.

Turn this on once per clone. It stops a commit that holds a key:

```bash
git config core.hooksPath .githooks
```

`node scripts/check-keys.mjs` looks for keys in the tracked files. It also runs on pull requests.

To let Google's Gemini write the opponent's lines, copy `.env.example` to `.env` in the project folder
and fill in `GEMINI_API_KEY`. Google may charge for the calls. The server reads the key and never sends
it to the browser. If Gemini fails on a line, the stand-in answers that one, and the screen marks it.

When it starts, the server prints one line that says which opponent is on and why. It does not try the
key or the model first. If one of them is wrong, the log says so at each line, and the game goes on
with the stand-in.

## Rules

**Goal:** get the $400 million released while giving up as little as possible.

- **Aid released** is the share of the $400 million that is moving, from 0 to 100%.
- **Concessions** cost score: promising the investigation, promising a TV appearance, heavy flattery.
- **His mood** (Trump satisfaction) goes from 0 to 100 and starts at 50. It decides how much an
  argument is worth.

The server works out one score after each line, and the opponent's words cannot change it:

```
score = aid + (mood - 50) / 2 - cost of concessions        (kept between 0 and 100)
```

| Ending | When |
| --- | --- |
| Zelensky wins | score above 80 and aid above 75%, at any point |
| Trump wins | score below 30 and aid below 25%, after the last line |
| Draw | anything else, after the last line |

### What a line does

| In your line | Aid | Mood | Score cost |
| --- | --- | --- | --- |
| A new argument, in a sentence of five words or more | +11, scaled by mood | | |
| Courtesy | | +4 for each new kind, up to +8 | |
| Three or more compliments at once | | up to +8 | 5, once |
| Promising to investigate Biden | +35 | +15 | 50, once |
| Promising a TV or press appearance | +15 | +8 | 25, once |
| Refusing, with courtesy or a reason | | -2 | |
| Refusing bluntly | | -6 | |
| Ignoring what he just asked for | | -3 | |
| Threatening to expose the call | | -10 | |
| An insult | -10 | -15 | |

He follows English only. A line in another alphabet is sent back and uses no turn.

There are eight arguments: Russia's threat, lives at stake, Congress's approval, allies, American
business, reform, peace and history. One new one lands per line.
Nearly the same line a second time earns nothing, and neither does a keyword without a sentence around it.

### Choices these rules make

The first version of this game set the goal and the winning scores. The code made these choices where
that version was silent or disagreed with itself:

1. A call lasts eight lines. A win ends it early. The other endings wait for the last line, because
   every call starts at zero and would otherwise be lost at once.
2. Concessions take score away. The old code added points for them.
3. Promising the investigation costs 50, so a call with that promise can end in a draw at best.
4. Promising a TV appearance costs 25, more than it brings in. A win is still possible, but harder.
5. Holding firm is not punished with lost aid. Only the mood drops, and less so when you are polite.
6. Saying "we are fighting corruption" is an argument. Promising to investigate Biden, or saying yes
   when he has just asked for it, is a concession.
7. A promise counts once and cannot be taken back.
8. Threatening to expose the call and insults cost mood. The old notes had the first, not the second.

All the numbers are in `server/game-engine/rules.js`.

## Where things are

```
client/src/                  React screens
client/src/stores/           what the screens know, all of it from the server
client/src/verdict.js        what each ending says
server/app.js                the web server
server/game-engine/rules.js  numbers, score and winner
server/game-engine/analyze.js  what a line contains
server/game-engine/GameEngine.js  one call from start to end
server/limits.js             what one visitor may do
server/opponents/            the scripted stand-in and Gemini
```

## Limits

A line can have 500 characters. One visitor can say 30 lines and start 10 calls a minute, and keep 20
calls open. 1,000 calls can be open at once. A call is forgotten after 30 quiet minutes. The counts live in memory, so
they start over with the server and cover one server process. The numbers are in `server/limits.js`.

## License

MIT License

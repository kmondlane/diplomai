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
(cd server && npm install)
(cd client && npm install)
git config core.hooksPath .githooks   # stops a commit that holds a key
```

To let Google's Gemini write the opponent's lines, copy `.env.example` to `.env` in the project folder
and fill in `GEMINI_API_KEY`. Google may charge for the calls. The server reads the key and never sends
it to the browser. If Gemini fails on a line, the stand-in answers that one, and the screen marks it.

`node scripts/check-keys.mjs` looks for keys in the tracked files. It also runs on pull requests.

## Run it

While working on it, in two terminals:

```bash
cd server && npm run dev      # http://localhost:3001
cd client && npm run dev      # open http://localhost:5173
```

As one server:

```bash
cd client && npm run build
cd ../server && npm start     # open http://localhost:3001
```

## Test it

```bash
cd server && npm test                 # rules, opponents and web server
cd client && npm test                 # a full game through the client's store
node --test scripts/test/*.test.mjs   # the key check, from the project folder
```

The tests never call Google. The games in them are made up.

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
server/app.js                the web server
server/game-engine/rules.js  numbers, score and winner
server/game-engine/analyze.js  what a line contains
server/game-engine/GameEngine.js  one call from start to end
server/limits.js             what one visitor may do
server/opponents/            the scripted stand-in and Gemini
```

`minimal-test/`, the `.bat` files and the other servers in `server/` are early experiments. The game
does not use them.

## Limits

A line can have 500 characters. One visitor can say 30 lines and start 10 calls a minute, and keep 20
calls open. 1,000 calls can be open at once. A call is forgotten after 30 quiet minutes. The counts live in memory, so
they start over with the server and cover one server process. The numbers are in `server/limits.js`.

## License

MIT License

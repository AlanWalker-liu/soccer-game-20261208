# soccer-game-20261208

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/AlanWalker-liu/soccer-game-20261208/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/AlanWalker-liu/soccer-game-20261208/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

Street Strikers is a 2v2 turbo soccer game with one twist: every player runs on a turbo meter. Sprinting drains it, and a full meter lets you charge a rocket shot that rises over the keeper. First to 3 goals wins, or the most goals in 90 seconds takes the match.

## Run it

Open `game/index.html` directly in a desktop browser — the game is plain static files and runs fully offline, no server and no network needed.

## How to play

- **Move** — WASD or arrow keys. You are No. 10 in blue.
- **Shoot** — hold SPACE to charge, release to fire. A full charge rises over the keeper.
- **Pass** — X, to your team-mate No. 7.
- **Sprint** — SHIFT. It drains your turbo; when the meter is low you run slower, so spend it on the break, not the chase.

Your team-mate and both Rovers play themselves: the nearest Rover presses the ball, the other holds the goal side, and your mate pushes into space when you have the ball. After every goal the crowd jumps, confetti falls and the teams reset for kickoff. At full time the result screen shows the score and a Play Again button.

## Files

- `game/index.html` — the page and the scoreboard HUD
- `game/style.css` — layout and HUD styling
- `game/pitch.js` — pitch markings, goals and crowd
- `game/physics.js` — ball and player movement, collisions, goals
- `game/players.js` — players, stamina, shooting, passing and AI
- `game/match.js` — clock, score, kickoff, goal celebration, full time
- `game/audio.js` — synthesised kick, whistle and crowd sounds (WebAudio, no files)
- `game/input.js` — keyboard and mouse input
- `game/main.js` — the game loop and wiring
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`, then exits
- `vendor/makefun-game.ts` — the kit's library, copied unchanged
- `screenshots/` — 3 real renders of the game in the browser

## Screenshot set-ups

Open the game with `?shot=cover`, `?shot=play`, `?shot=goal` or `?shot=end` to put the real game into that state for a screenshot: kickoff line-up, mid-match, goal celebration, and the full-time screen.

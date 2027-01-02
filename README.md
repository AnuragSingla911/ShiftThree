# Shift Three

A tic-tac-toe variant for two local players or one player against the computer. Each side has three pawns. After all six pawns are placed, players must move an existing pawn to any empty cell. Each turn can use a 5, 10, or 20 second clock, or unlimited time.

## Rules

- Player 1 uses blue pawns (`X`). Player 2 or the computer uses red pawns (`O`).
- Choose **Play vs Computer** or **2 Players** from the main menu.
- Blue starts the first match. The starting player alternates after each completed match.
- Placement: take turns putting one pawn on an empty cell.
- Movement: select one of your pawns, then move it to any empty cell.
- Win by aligning three of your pawns horizontally, vertically, or diagonally.
- If a timed turn runs out, that player loses. Unlimited turns have no clock.
- If the same board with the same player to move occurs three times, the match is a draw.

## Run

```bash
npm install
npm run dev
```

## Test

```bash
npm test
```

## Build

```bash
npm run build
```

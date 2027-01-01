# Shift Three

A local two-player tic-tac-toe variant. Each player has three pawns. After all six pawns are placed, players must move an existing pawn to any empty cell. Every turn lasts twenty seconds.

## Rules

- Player 1 uses blue pawns (`X`). Player 2 uses red pawns (`O`).
- Blue starts the first match. The starting player alternates after each completed match.
- Placement: take turns putting one pawn on an empty cell.
- Movement: select one of your pawns, then move it to any empty cell.
- Win by aligning three of your pawns horizontally, vertically, or diagonally.
- If a player runs out of time, that player loses.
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

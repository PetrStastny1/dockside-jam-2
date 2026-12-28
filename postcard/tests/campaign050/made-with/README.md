# How the 0.5.0 levels were made

These scripts ran once, on the boards of 0.4.7, and are kept as a record. They read absolute paths of the machine they ran on.

- `balance.mjs`, `balance-retry-1.mjs`, `balance-retry-2.mjs`: small edits (turn a car, swap two cars, one bay more or less) of the 38 levels that used the old waiting rule, until the exact win rates match the old ones and every allowed move has a certified route.
- `daily.mjs`: the 60 daily puzzles.
- `install.mjs`: writes the result into the game's data files.

What counts is `../verify.mjs`: it proves the shipped data from scratch and runs in `npm test`.

# How to launch
Run `npm run dev`
Navigate to the page that is listed there (should be something like `http://localhost:5173`)
If you need to look at the card renders for debug purposes, open `<URL>/cardRenders.html` instead.

# How to test
Run `npm test`.
You will need to install all npm dependencies under a proper node version (we used v26.13).

# Mechanics explanation
This game functions similarly to "Slay The Spire"
You use your energy (circle in the bottom left) to cast spells (from your "card hand").
These spells target entities (either the player or the enemy), with the goal of reducing the HP of the enemies to zero before they do the same to you.

## Glossary
- Power: Having higher power means your hits deal more damage. Can be negative.

- Defense: Having higher defense means hits against you deal less damage. Can be negative.

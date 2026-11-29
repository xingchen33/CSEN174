import { LOGICLIST } from "./card.js";

const LOGIC_PRESETS = {
  empty: [],
  basic: [
    "If",
    "While",
    "While",
  ],
};

export default class SimpleDeck {
  /**
   * @param {string} preset - Which of the logic deck presets to use
   */
  constructor(preset) {
    // "Top" of the deck is drawPile[0]
    this.drawPile = LOGIC_PRESETS[preset].map((name) =>
      LOGICLIST.pick(name),
    );
    this.hand = [];
  }

  // Put your hand into the draw pile, then shuffle
  reshuffleAll() {
    this.drawPile = [...this.drawPile, ...this.hand];
    this.hand = [];
    this.shuffleDeck();
  }

  // Shuffle JUST the cards that have yet to be drawn
  shuffleDeck() {
    // Source - https://stackoverflow.com/a/12646864
    // Posted by Laurens Holst, modified by community. See post 'Timeline' for change history
    // Retrieved 2026-10-24, License - CC BY-SA 4.0
    for (let i = this.drawPile.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.drawPile[i], this.drawPile[j]] = [
        this.drawPile[j],
        this.drawPile[i],
      ];
    }
  }

  getSortedCards(cards = this.hand) {
    return [...cards].sort((a, b) => a.name.localeCompare(b.name));
  }

  draw(n) {
    if (!Number.isInteger(n) || n < 0) {
      return;
    }

    // Normal behavior
    if (n <= this.drawPile.length) {
      this.hand.push(...this.drawPile.slice(0, n));
      this.drawPile = this.drawPile.slice(n);
      return;
    }

    // Draw everything you can
    this.hand.push(...this.drawPile);
    this.drawPile = [];
  }

  // Discard back to the draw pile (do not shuffle!)
  discard(count, pos) {
    if (
      !Number.isInteger(count) ||
      count < 0 ||
      !Array.isArray(pos) ||
      count !== pos.length ||
      new Set(pos).size !== pos.length
    ) {
      console.log(`Cannot discard ${count} cards at positions: ${pos}`);
      return;
    }

    if (pos.some((e) => e < 0 || e >= this.hand.length)) {
      console.log(
        `Cannot discard at position ${pos} when hand has ${this.hand.length} card(s)`,
      );
      return;
    }

    this.drawPile.push(
      ...this.hand.filter((_, i) => {
        return pos.includes(i);
      }),
    );
    this.hand = this.hand.filter((_, i) => {
      return !pos.includes(i);
    });
  }
}

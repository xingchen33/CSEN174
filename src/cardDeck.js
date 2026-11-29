import { CARDLIST } from "./card.js";
import SimpleDeck from "./simpleDeck.js";

const CARD_PRESETS = {
  empty: [],
  basic: [
    "Fireball",
    "Curse",
    "Cure Wound",
    "Mind Shock",
    "Fuel",
    "Bondage",
  ],
};

export default class CardDeck extends SimpleDeck {
  /**
   * @param {string} preset - Which of the card deck presets to use
   */
  constructor(preset) {
    super("empty");

    this.preset = preset;
    // "Top" of the deck is drawPile[0]
    this.drawPile = CARD_PRESETS[preset].map((name) =>
      CARDLIST.pick(name),
    );

    // More recently discarded cards go at the end of the graveyard
    this.graveyard = [];
  }

  // Move all of the graveyard cards back into the draw pile
  // Does not shuffle
  refill() {
    this.drawPile.push(...this.graveyard);
    this.graveyard = [];
  }

  draw(n) {
    if (n <= this.drawPile.length) {
      return super.draw(n);
    }

    const remaining = n - this.drawPile.length;
    super.draw(this.drawPile.length);
    this.refill();
    this.shuffleDeck();

    // SimpleDeck.draw() draws everything available if remaining exceeds the
    // reshuffled deck, which is the desired behavior here.
    super.draw(remaining);
  }

  // Discard the player's full hand
  discardHand() {
    this.graveyard.push(...this.hand);
    this.hand = [];
  }

  // Discard cards to the graveyard
  discard(count, pos) {
    if (count != pos.length) {
      console.log(`Cannot discard ${count} cards at positions: ${pos}`);
      return;
    }

    if (pos.some((e) => e < 0 || e >= this.hand.length)) {
      console.log(
        `Cannot discard at position ${pos} when hand has ${this.hand.length} card(s)`,
      );
      return;
    }

    this.graveyard.push(
      ...this.hand.filter((_, i) => {
        return pos.includes(i);
      }),
    );
    this.hand = this.hand.filter((_, i) => {
      return !pos.includes(i);
    });
  }
}

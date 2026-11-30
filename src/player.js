import Entity from "./entity.js";
export default class Player extends Entity {
  /**
   * @param {int} maxHealth
   * @param {int} maxEnergy
   * @param {CardDeck} cardDeck - player's playable cards
   * @param {SimpleDeck} logicDeck - player's logic cards
   * @param {int} startingSpellCount - The number of spell cards to start with
   * @param {int} startingLogicCount - The number of logic cards to start with (as available)
   * @param {Object} items - boolean map of keys. If a property is true, the player has that item
   * @param {string} image - player's image icon path
   * @param {string} attribute - player's starting attribute
   */
  constructor(
    maxHealth = 50,
    maxEnergy = 3,
    cardDeck,
    logicDeck,
    startingSpellCount = 3,
    startingLogicCount = 3,
    items = {},
    image = "./assets/player.png",
    attribute = "natural",
  ) {
    super(maxHealth, image, attribute);

    this.maxEnergy = maxEnergy;
    this.energy = maxEnergy;

    this.startingLogicCount = startingLogicCount;
    this.startingSpellCount = startingSpellCount;

    this.cardDeck = cardDeck;
    cardDeck.shuffleDeck();
    this.logicDeck = logicDeck;
    this.extraDraws = 0;
    logicDeck.shuffleDeck();

    this.items = items;
    this.stageDrawBonus = this.items["Leaf Bookmark"] ? 2 : 0;

    this.cardDeck.draw(this.startingSpellCount + this.stageDrawBonus);
    this.logicDeck.draw(this.startingLogicCount);

    // This is an array of objects, some of which are objects
    // Spells have targets
    // Logic cards have conditions and subarrays
    this.currentMove = [];
    this.lastPlayError = null;
    this.cardsPlayed = 0;
    this.attributeChangedThisTurn = false;
    this.attributeChangedLastTurn = false;
  }

  // Places a card into the current move, handling all things such as
  // propagating errors, spending energy, and updating stats
  playCard(pos, target = null, location = null, deck = this.cardDeck) {
    this.lastPlayError = null;
    const playing = deck?.hand[pos];
    if (!playing) {
      this.lastPlayError = "That card is no longer in your hand.";
      return false;
    }

    const originalTarget = playing.target;
    const placingCounter = location?.type === "condition";
    const counterNeedsTarget =
      placingCounter && playing.counters?.requiresTarget === true;
    if (target !== null) {
      playing.target = target;
    }

    const requiresTarget =
      !placingCounter &&
      !["self", "all", "allEnemies"].includes(playing.target) &&
      (playing.target === "enemy" ||
        playing.target === "a" ||
        playing.target === "player" ||
        playing.target === "ally" ||
        playing.effects?.damage != null);
    if (
      requiresTarget &&
      (typeof playing.target !== "object" || playing.target === null)
    ) {
      this.lastPlayError = "This card needs a valid target.";
      playing.target = originalTarget;
      return false;
    }
    if (counterNeedsTarget && (target == null || typeof target !== "object")) {
      this.lastPlayError = "This counter needs a valid target.";
      playing.target = originalTarget;
      return false;
    }

    const positionType =
      { s: "statement", r: "ritual", l: "statement" }[playing.type] ??
      playing.type;
    const selectedLocation =
      location ?? this.getValidPositions(positionType)[0];
    if (playing.baseEnergy > this.energy) {
      this.lastPlayError = `You need ${playing.baseEnergy} energy, but only have ${this.energy}.`;
      playing.target = originalTarget;
      return false;
    }
    if (!selectedLocation) {
      this.lastPlayError = "There is no valid position for this card.";
      playing.target = originalTarget;
      return false;
    }
    if (this.evaluateCard(playing, selectedLocation)) {
      // The target is copied into currentMove by evaluateCard. Reset the
      // reusable card in the deck so its next play asks for a fresh target.
      playing.target = playing.defaultTarget ?? originalTarget;
      deck.discard(1, [pos]);
      this.cardsPlayed += 1;
      return true;
    }

    // Target selection must be transactional. A failed play should not leave
    // the card permanently pointed at the attempted target.
    playing.target = originalTarget;
    this.lastPlayError = "That card cannot be placed in the selected position.";
    return false;
  }

  isLogicMove(move) {
    return move != null && move.type === "l";
  }

  // Should return the list of places that one could put a card of the specified type
  // Valid types: statement, ritual, target
  // Returns an object showing the type (target / statement / condition) of the element
  // and the indexing required to change that element (for arrays, the index which it will occupy)
  getValidPositions(type, current = this.currentMove, indexset = []) {
    let positions = [];
    if (!Array.isArray(current)) {
      return positions;
    }

    for (let i = 0; i < current.length; i++) {
      let e = current[i];
      if (e == null || typeof e !== "object") {
        continue;
      }

      // Anything with a "target" can have that overridden
      // Anything with a condition can have that condition's target overridden
      if (type == "target") {
        if ("target" in e || (this.isLogicMove(e) && e.condition != null)) {
          positions.push({ type: "target", index: [...indexset, i] });
        }
      }

      // You can put a statement at any index
      if (type == "statement" || type == "ritual") {
        positions.push({ type: "statement", index: [...indexset, i] });
      }

      // Any logic block has a condition
      if (type == "ritual" && this.isLogicMove(e)) {
        positions.push({ type: "condition", index: [...indexset, i] });
      }

      if (this.isLogicMove(e) && Array.isArray(e.block)) {
        // If this was a logic statement, we recurse and prepend the index of this
        positions.push(
          ...this.getValidPositions(type, e.block, [...indexset, i]),
        );
      }
    }

    // Statements can go at the end of things
    if (type == "statement" || type == "ritual") {
      positions.push({
        type: "statement",
        index: [...indexset, current.length],
      });
    }

    return positions;
  }

  // Inserting a card into a move "location"
  // Also handles energy
  evaluateCard(card, location) {
    // Can't cast something that costs too much energy
    if (card.baseEnergy > this.energy) {
      return false;
    }
    // Checks on the location
    if (
      location == null ||
      !["statement", "target", "condition"].includes(location.type) ||
      !Array.isArray(location.index) ||
      location.index.length === 0
    ) {
      return false;
    }

    // Walk through logic blocks without temporarily replacing currentMove
    let destination = this.currentMove;
    for (let i = 0; i < location.index.length - 1; i++) {
      const index = location.index[i];
      if (
        !Array.isArray(destination) ||
        !Number.isInteger(index) ||
        !this.isLogicMove(destination[index]) ||
        !Array.isArray(destination[index].block)
      ) {
        return false;
      }
      destination = destination[index].block;
    }

    const index = location.index[location.index.length - 1];
    if (!Array.isArray(destination) || !Number.isInteger(index)) {
      return false;
    }

    if (location.type === "statement") {
      if (index < 0 || index > destination.length) {
        return false;
      }
      const dictToInsert = {
        name: card.name,
        description: card.description,
        type: card.type,
        attribute: card.tags?.attribute ?? null,
        target: card.target,
        // Keep targets as entity references, but don't share mutable effect data
        effects: structuredClone(card.effects),
        condition: structuredClone(card.conditions),
        block: card.block == null ? card.block : structuredClone(card.block),
      };
      destination.splice(index, 0, dictToInsert);
    } else if (location.type === "target") {
      if (
        destination[index] == null ||
        (!("target" in destination[index]) &&
          !(
            this.isLogicMove(destination[index]) &&
            destination[index].condition != null
          ))
      ) {
        return false;
      }
      destination[index].target = card.target;
    } else if (location.type === "condition") {
      if (
        destination[index] == null ||
        !this.isLogicMove(destination[index]) ||
        !("condition" in destination[index])
      ) {
        return false;
      }
      if (card.counters == null) {
        return false;
      }

      const counter = structuredClone(card.counters);
      if (counter.requiresTarget) {
        counter.target = card.target;
      }
      destination[index].condition = counter;
    }

    this.energy -= card.baseEnergy;
    return true;
  }

  // Checks if some conditions (for a counter OR condition)
  // are valid for a given target
  evaluateCondition(condition, target, trigger = null) {
    if (condition && typeof condition === "object") {
      const conditionTarget = condition.target ?? target;
      if (condition.trigger === "action ends") {
        return trigger === "action ends";
      }
      if (condition.trigger === "attribute changed") {
        if (trigger !== null) {
          return false;
        }
        return (
          this.attributeChangedThisTurn || this.attributeChangedLastTurn
        );
      }
      if (trigger !== null && condition.trigger !== trigger) {
        return false;
      }
      if (
        condition.trigger === "attack" ||
        condition.trigger === "have attacked"
      ) {
        const nextMove = conditionTarget?.nextMove;
        return (
          nextMove?.damage > 0 ||
          (nextMove?.random &&
            conditionTarget.moves?.some((move) => move.damage > 0))
        );
      }
      if (condition.trigger === "gains power-") {
        return (conditionTarget?.statuses?.power ?? 0) < 0;
      }
      return false;
    }

    if (condition == "power-" || condition == "enemyPowerNegative") {
      if (target == null) {
        return false;
      }
      return (target.statuses?.power ?? 0) < 0;
    }
    return false;
  }

  // Turn a move into a sequence of actions to be evaluated
  useMove(selectedMove = this.currentMove, trigger = null, inTriggeredBlock = false) {
    // Iterate through all elements of the current move
    let steps_of_effects = [];

    for (let i = 0; i < selectedMove.length; i++) {
      const move = selectedMove[i];

      // If the statement is a logic block, check condition
      if (
        this.isLogicMove(move) &&
        (move.name == "If" || move.name == "While")
      ) {
        const condition = move.condition;

        if (condition != null) {
          const conditionTarget = condition?.target ?? move.target;
          const maxIterations = move.name === "While" ? 2 : 1;

          for (
            let iteration = 0;
            iteration < maxIterations &&
            this.evaluateCondition(condition, conditionTarget, trigger);
            iteration += 1
          ) {
            const steps = this.useMove(move.block ?? [], trigger, true);
            steps_of_effects.push(...steps);
            if (move.name === "If") {
              break;
            }
          }
        }
      } else {
        if (trigger !== null && !inTriggeredBlock) {
          continue;
        }

        const effects = move.effects ?? {};
        const keys = Object.keys(effects);
        for (let j = 0; j < keys.length; j++) {
          const key = keys[j];
          const value = effects[key];

          if (key.startsWith("conditional")) {
            let condition_satisfied = this.evaluateCondition(
              value.requires,
              move.target,
              trigger,
            );

            if (condition_satisfied) {
              let effect_name = key.replace("conditional", "");
              effect_name =
                effect_name.charAt(0).toLowerCase() + effect_name.slice(1);

              steps_of_effects.push({
                key: effect_name,
                value: value.amount,
                target: move.target,
                type: move.type,
                attribute: move.attribute,
              });
            }
          } else if (key != "condition" && key != "duration") {
            steps_of_effects.push({
              key: key,
              value: value,
              target: move.target,
              hits: effects.hits,
              duration: effects.duration,
              condition: effects.condition,
              attribute: move.attribute,
              type: move.type,
            });
          }
        }
      }
    }

    return steps_of_effects;
  }

  // Reset all turn-specific values
  // Also take some actions which should happen at the start of each turn
  passTurn() {
    this.currentMove = [];

    this.block = 0;

    this.logicDeck.reshuffleAll();
    this.logicDeck.draw(this.startingLogicCount);

    this.cardDeck.discardHand();
    this.cardDeck.draw(
      this.startingSpellCount + this.stageDrawBonus + this.extraDraws,
    );
    this.extraDraws = 0;

    this.energy = this.maxEnergy;
  }
}

export const ITEMLIST = {
  pick: (name) => {
    return structuredClone(ITEMLIST.items[name]);
  },
  items: {
    "Rubber Duck": { name: "Rubber Duck" },
    "Leaf Bookmark": {
      name: "Leaf Bookmark",
      effect:
        "Draw 2 more cards from your card deck at the start of each stage.",
    },
    "Sacred Mark": {
      name: "Sacred Mark",
      effect: "The first time you heal each turn, all enemies lose 2 power.",
    },
    "Centipede Sacrifice": {
      name: "Centipede Sacrifice",
      effect: "The first time you receive damage each turn, gain 2 power.",
    },
  },
};

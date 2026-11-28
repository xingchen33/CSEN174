// Keeps track of all the stages and certain metadata(i.e. damage dealt across all stages)
import Stage from "./stage.js";
import Player, { ITEMLIST } from "./player.js";
import { CARDLIST, LOGICLIST } from "./card.js";
import SimpleDeck from "./simpleDeck.js";
import CardDeck from "./cardDeck.js";
import { ENEMYLIST } from "./enemy.js";

export default class Run {
  /**
   * @param {string} logicPreset - Which logic deck to use
   * @param {string} cardPreset - Which card deck to use
   * @param {integer} difficulty - Which difficulty setting to use
   */
  constructor(logicPreset, cardPreset, difficulty) {
    // In case we want to display this info anywhere
    this.presets = { logic: logicPreset, card: cardPreset };

    // You can go crazy here, but I'm thinking this'll work as a simple health mult (/2 so 2 diff is normal),
    // with maybe some enemy spawning changes as a stretch
    this.difficulty = difficulty;

    this.playerInfo = {
      logicDeck: new SimpleDeck("empty"),
      cardDeck: new CardDeck(cardPreset),
      maxHealth: 50,
      maxEnergy: 3,
      startingSpellCount: 3,
      startingLogicCount: 3,
      attribute: "natural",
      items: {},
    };

    // TODO fill out this with any stats you'd like
    this.stats = {
      turnsSurvived: 0,
      damageDone: 0,
      damageTaken: 0,
      cardsPlayed: 0,
      hpHealed: 0,
    };

    this.stages = [];
  }

  recordStageStats(stage) {
    if (!stage || stage.statsRecorded) {
      return;
    }

    this.updateStats({
      turnsSurvived: stage.turnCount,
      ...stage.stats,
    });
    stage.statsRecorded = true;
  }

  generateRandomRewards(enemies) {
    // Reward guidelines: one reward per enemy, chance of item or card
    let rewards = [];
    for (const _ of enemies) {
      let reward;
      // ASK this probably should change, just prototyping here
      if (Math.random() > 0.8) {
        reward = { item: ITEMLIST.pickRandom() };
      } else {
        reward = { card: CARDLIST.pickRandom() };
      }

      rewards.push(reward);
    }

    return rewards;
  }

  getRewardSets(rewards, setCount = 2, setSize = 3) {
    return Array.from({ length: setCount }, () => {
      const shuffled = [...rewards];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      // A new shuffled copy is made for every set, so replacement is allowed
      // between sets but not within one set.
      return shuffled.slice(0, setSize);
    });
  }

  // TEST
  createNextStage() {
    const stageIndex = this.stages.length;
    const unlockedLogicNames = ["If", "While", "Pointer"].slice(
      0,
      stageIndex + 1,
    );
    const ownedLogicNames = new Set(
      [...this.playerInfo.logicDeck.drawPile, ...this.playerInfo.logicDeck.hand]
        .map((card) => card.name),
    );
    unlockedLogicNames.forEach((name) => {
      if (!ownedLogicNames.has(name)) {
        this.playerInfo.logicDeck.drawPile.push(LOGICLIST.pick(name));
      }
    });

    let player = new Player(
      this.playerInfo.maxHealth,
      this.playerInfo.maxEnergy,
      this.playerInfo.cardDeck,
      this.playerInfo.logicDeck,
      this.playerInfo.startingSpellCount,
      this.playerInfo.startingLogicCount,
      this.playerInfo.items,
      undefined,
      this.playerInfo.attribute,
    );

    const rewardSetCount = stageIndex === 1 ? 3 : 2;
    let nextStage = new Stage(
      player,
      ENEMIES[stageIndex],
      REWARDS[stageIndex],
      rewardSetCount,
    );
    if (stageIndex === 1) {
      nextStage.rewardSetsAreBundles = true;
      nextStage.rewardSelectionCount = 1;
    }
    this.stages.push(nextStage);

    return nextStage;
  }

  // Mostly(?) for debug purposes
  setNextStage(stage) {
    this.stages.push(stage);
  }

  // TEST
  updateStats(increment, replace = {}) {
    for (const prop in increment) {
      if (prop in this.stats) {
        this.stats[prop] += increment[prop];
      } else {
        this.stats[prop] = increment[prop];
      }
    }

    for (const prop in replace) {
      this.stats[prop] = replace[prop];
    }
  }

  getCurrentStage() {
    if (this.stages.length == 0) {
      return null;
    }

    return this.stages[this.stages.length - 1];
  }

  isFinalStage(stage) {
    return this.stages.indexOf(stage) === ENEMIES.length - 1;
  }

  nextTurn() {
    let stage = this.getCurrentStage();
    let result = stage.nextTurn();
    if (result == "win") {
      let rewards = this.getCurrentStage().rewards;
      return rewards;
    } else if (result == "loss") {
      return "loss";
    }
  }
}

export const STAGE_ONE_REWARDS = Object.values(CARDLIST.cards)
  // Logic cards belong in the logic deck, so only playable cards are offered
  // through the normal card reward screen.
  .filter(
    (card) =>
      (card.type === "s" || card.type === "r") &&
      card.tags?.rewardStage !== 2,
  )
  .map((card) => ({
    card: CARDLIST.pick(card.name),
    stage: 1,
  }));

const REWARDS = [
  STAGE_ONE_REWARDS,
  [
    {
      card: CARDLIST.pick("Ether Pupil"),
      item: ITEMLIST.pick("Leaf Bookmark"),
      stage: 2,
    },
    {
      card: CARDLIST.pick("The Messenger"),
      item: ITEMLIST.pick("Sacred Mark"),
      stage: 2,
    },
    {
      card: CARDLIST.pick("Demon's Conduit"),
      item: ITEMLIST.pick("Centipede Sacrifice"),
      stage: 2,
    },
  ],
  [],
];

const ENEMIES = [
  [ENEMYLIST.pick("Slime")],
  [ENEMYLIST.pick("Imp"), ENEMYLIST.pick("Bell"), ENEMYLIST.pick("Raven")],
  [ENEMYLIST.pick("Warlock"), ENEMYLIST.pick("Etherbeast"), ENEMYLIST.pick("Experimentsubject")],
];

import Stage from "./stage.js";
import Player, { ITEMLIST } from "./player.js";
import { CARDLIST, LOGICLIST } from "./card.js";
import SimpleDeck from "./simpleDeck.js";
import CardDeck from "./cardDeck.js";
import { ENEMYLIST } from "./enemy.js";

const STAGE_COUNT = 3;

export default class Run {
  constructor() {
    this.playerInfo = {
      // Logic cards are unlocked through other means
      logicDeck: new SimpleDeck("empty"),
      cardDeck: new CardDeck("basic"),
      maxHealth: 50,
      maxEnergy: 3,
      startingSpellCount: 3,
      startingLogicCount: 3,
      attribute: "natural",
      items: {},
    };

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

  // Create the next stage, returning it and adding it to the stages list
  createNextStage() {
    const stageIndex = this.stages.length;
    const newCard = ["If", "While", "While"][stageIndex];
    this.playerInfo.logicDeck.drawPile.push(LOGICLIST.pick(newCard));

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

  // Increase the stats for the run
  updateStats(increment) {
    for (const prop in increment) {
      if (prop in this.stats) {
        this.stats[prop] += increment[prop];
      } else {
        this.stats[prop] = increment[prop];
      }
    }
  }

  // The final stage is stage 3, which is index 2
  isFinalStage(stage) {
    return this.stages.indexOf(stage) === STAGE_COUNT - 1;
  }
}

export const STAGE_ONE_REWARDS = Object.values(CARDLIST.cards)
  // Logic cards belong in the logic deck, so only playable cards are offered
  // through the normal card reward screen.
  .filter(
    (card) =>
      (card.type === "s" || card.type === "r") && card.tags?.rewardStage !== 2,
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
  [
    ENEMYLIST.pick("Warlock"),
    ENEMYLIST.pick("Etherbeast"),
    ENEMYLIST.pick("Experimentsubject"),
  ],
];

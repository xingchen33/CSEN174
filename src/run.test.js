import Run, { STAGE_ONE_REWARDS } from "./run.js";
import Stage from "./stage.js";
import Player from "./player.js";
import SimpleDeck from "./simpleDeck.js";
import CardDeck from "./cardDeck.js";
import { CARDLIST } from "./card.js";
import Enemy from "./enemy.js";

test("adding a stage works as expected", () => {
  const run = new Run("basic", "basic", 2);
  card_deck = new CardDeck("basic");
  logic_deck = new SimpleDeck("basic");
  player = new Player(100, 5, card_deck, logic_deck);
  enemy1 = new Enemy(100, [{ damage: 20 }, { damage: 30 }], "Dummy", "./assets/missing.jpg", {},);
  enemies = [enemy1];
  stage_1 = new Stage(player, enemies, []);
  run.setNextStage(stage_1);
  expect(run.stages.length).toBe(1);
});

test("stage one rewards include every playable card", () => {
  const playableCards = Object.values(CARDLIST.cards).filter(
    (card) =>
      (card.type === "s" || card.type === "r") &&
      card.tags?.rewardStage !== 2,
  );

  expect(STAGE_ONE_REWARDS).toHaveLength(playableCards.length);
  expect(STAGE_ONE_REWARDS.every((reward) => reward.stage === 1)).toBe(true);
  expect(STAGE_ONE_REWARDS.map((reward) => reward.card.name)).toEqual(
    expect.arrayContaining(playableCards.map((card) => card.name)),
  );
});

test("stage stats are recorded once in the run totals", () => {
  const run = new Run("basic", "basic", 2);
  const stage = { turnCount: 3, stats: {
    damageDone: 10,
    damageTaken: 4,
    cardsPlayed: 2,
    hpHealed: 6,
  } };

  run.recordStageStats(stage);
  run.recordStageStats(stage);

  expect(run.stats).toEqual({
    turnsSurvived: 3,
    damageDone: 10,
    damageTaken: 4,
    cardsPlayed: 2,
    hpHealed: 6,
  });
});

test("reward sets have no duplicates within a set but allow replacement", () => {
  const run = new Run("basic", "basic", 2);
  const rewards = ["A", "B", "C", "D"].map((name) => ({
    card: { name },
  }));
  const sets = run.getRewardSets(rewards, 2, 3);

  expect(sets).toHaveLength(2);
  sets.forEach((set) => {
    expect(new Set(set.map((reward) => reward.card.name)).size).toBe(set.length);
  });
});

test("stage two offers the three legendary card-item bundles", () => {
  const run = new Run("basic", "basic", 2);
  run.createNextStage();
  const stageTwo = run.createNextStage();

  expect(stageTwo.rewardSetCount).toBe(3);
  expect(stageTwo.rewardSelectionCount).toBe(1);
  expect(stageTwo.rewards.map((reward) => reward.card.name)).toEqual([
    "Ether Pupil",
    "The Messenger",
    "Demon's Conduit",
  ]);
  expect(stageTwo.rewards.every((reward) => reward.item)).toBe(true);
});

test("creating the next stage adds a new stage to the run", () => {
  const run = new Run("basic", "basic", 2);
  card_deck = new CardDeck("basic");
  logic_deck = new SimpleDeck("basic");
  player = new Player(100, 5, card_deck, logic_deck);
  enemy1 = new Enemy(100, [{ damage: 20 }, { damage: 30 }], "Dummy", "./assets/missing.jpg", {},);
  enemies = [enemy1];
  stage_1 = new Stage(player, enemies, []);
  run.setNextStage(stage_1);
  const initial_ct = run.stages.length;
  expect(initial_ct).toBe(1);

  run.createNextStage();

  expect(run.stages.length).toBe(initial_ct + 1);
})

test("updating stats works", () => {
  const run = new Run("basic", "basic", 2);
  run.updateStats({turnsSurvived: 1, damageDone: 100, damageTaken: 10, cardsPlayed: 3,hpHealed: 100})
  expect(run.stats).toEqual({ turnsSurvived: 1, damageDone: 100, damageTaken: 10, cardsPlayed: 3, hpHealed: 100})

})

import Run, { STAGE_ONE_REWARDS } from "./run.js";
import Stage from "./stage.js";
import { CARDLIST } from "./card.js";

test("adding a stage works as expected", () => {
  const run = new Run("basic", "basic", 2);
});

test("stage one rewards include every playable card", () => {
  const playableCards = Object.values(CARDLIST.cards).filter(
    (card) => card.type === "s" || card.type === "r",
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

test("stage two offers three sets from the stage one reward pool", () => {
  const run = new Run("basic", "basic", 2);
  run.createNextStage();
  const stageTwo = run.createNextStage();

  expect(stageTwo.rewardSetCount).toBe(3);
  expect(stageTwo.rewards).toBe(STAGE_ONE_REWARDS);
});

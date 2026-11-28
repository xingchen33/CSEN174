import Run, { STAGE_ONE_REWARDS } from "./run.js";
import { CARDLIST } from "./card.js";

test("creating a stage works as expected", () => {
  const run = new Run("basic");
  run.createNextStage();
  expect(run.stages).toHaveLength(1);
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
  const run = new Run("basic");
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
  const run = new Run("basic");
  const rewards = ["A", "B", "C", "D"].map((name) => ({ card: { name } }));
  const sets = run.getRewardSets(rewards, 2, 3);

  expect(sets).toHaveLength(2);
  sets.forEach((set) => {
    expect(new Set(set.map((reward) => reward.card.name)).size).toBe(set.length);
  });
});

test("stage two offers the three legendary card-item bundles", () => {
  const run = new Run("basic");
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
  const run = new Run("basic");
  run.createNextStage();
  const initialCount = run.stages.length;

  run.createNextStage();

  expect(run.stages.length).toBe(initialCount + 1);
});

test("updating stats works", () => {
  const run = new Run("basic");
  run.updateStats({
    turnsSurvived: 1,
    damageDone: 100,
    damageTaken: 10,
    cardsPlayed: 3,
    hpHealed: 100,
  });

  expect(run.stats).toEqual({
    turnsSurvived: 1,
    damageDone: 100,
    damageTaken: 10,
    cardsPlayed: 3,
    hpHealed: 100,
  });
});

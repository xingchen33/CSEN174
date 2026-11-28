import Entity from "./entity.js";

test("entities start at full health", () => {
  const defaultEnt = new Entity(100);
  expect(defaultEnt.health).toEqual(defaultEnt.maxHealth);
});

test("damaging entities reduces health but not max health", () => {
  const defaultEnt = new Entity(100);
  defaultEnt.damage(25);

  expect(defaultEnt.health).toBe(75);
  expect(defaultEnt.maxHealth).toBe(100);
});

test("entities cannot be healed past max health", () => {
  const defaultEnt = new Entity(100);
  defaultEnt.damage(25);
  let gain = defaultEnt.heal(40);

  expect(defaultEnt.maxHealth).toBe(100);
  expect(defaultEnt.health).toBe(defaultEnt.maxHealth);
  expect(gain).toBe(25);
});

test("boosting health increases health and maximum health", () => {
  const defaultEnt = new Entity(100);
  defaultEnt.boostHealth(35);

  expect(defaultEnt.maxHealth).toBe(135);
  expect(defaultEnt.health).toBe(defaultEnt.maxHealth);
});

test("entities with no health are dead", () => {
  const defaultEnt = new Entity(100);
  defaultEnt.damage(100);

  expect(defaultEnt.isDead()).toBe(true);
});

test("attribute advantage doubles post-defense damage", () => {
  const natural = new Entity(100, "", {}, "natural");
  natural.statuses.defense = 2;

  natural.damage(5, "dark");

  expect(natural.health).toBe(94);
});

test("attribute disadvantage halves post-defense damage and rounds up", () => {
  const dark = new Entity(100, "", {}, "dark");
  dark.statuses.defense = 2;

  dark.damage(5, "natural");

  expect(dark.health).toBe(98);
});

test("void has no attribute advantage", () => {
  const light = new Entity(100, "", {}, "light");

  light.damage(5, "void");

  expect(light.health).toBe(95);
});

test("block absorbs attribute-adjusted damage without changing its value", () => {
  const natural = new Entity(100, "", {}, "natural");
  natural.block = 5;

  natural.damage(5, "dark");

  expect(natural.block).toBe(0);
  expect(natural.health).toBe(95);
});

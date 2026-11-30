import Stage from "./stage.js";
import Player from "./player.js";
import Enemy from "./enemy.js";
import CardDeck from "./cardDeck.js";
import SimpleDeck from "./simpleDeck.js";
import { CARDLIST } from "./card.js";

function createPlayer() {
  return new Player(100, 5, new CardDeck("basic"), new SimpleDeck("basic"));
}

test("initializing the stage works", () => {
  const player = createPlayer();
  const enemy = new Enemy(100, [{ damage: 20 }, { damage: 30 }], "Dummy");
  const stage = new Stage(player, [enemy], []);

  expect(stage.player).toBe(player);
  expect(stage.enemies).toEqual([enemy]);
  expect(stage.turnCount).toBe(0);
});

test("stage resolution updates damage metadata and removes defeated enemies", () => {
  const player = createPlayer();
  const enemy = new Enemy(5, [{ damage: 20 }], "Dummy");
  const stage = new Stage(player, [enemy], []);
  const fireball = CARDLIST.pick("Fireball");

  player.currentMove.push({
    type: fireball.type,
    effects: fireball.effects,
    target: enemy,
  });

  expect(stage.passTurn()).toBe("win");
  expect(enemy.health).toBe(0);
  expect(stage.stats.damageDone).toBe(5);
  expect(stage.enemies).toHaveLength(0);
});

test("Holy Water only boosts spells against enemies with negative power", () => {
  const player = createPlayer();
  const negativePowerEnemy = new Enemy(100, [], "Negative Power");
  const normalEnemy = new Enemy(100, [], "Normal Power");
  negativePowerEnemy.buff("power", -1);
  const stage = new Stage(player, [negativePowerEnemy, normalEnemy], []);

  player.spellDamageBonus = {
    amount: 5,
    condition: "enemyPowerNegative",
  };

  stage.dealDamage(negativePowerEnemy, 5, 1, "s");
  stage.dealDamage(normalEnemy, 5, 1, "s");

  expect(negativePowerEnemy.health).toBe(90);
  expect(normalEnemy.health).toBe(95);
});

test("player damage uses the card attribute", () => {
  const player = createPlayer();
  player.attribute = "dark";
  const enemy = new Enemy(100, [], "Light Enemy", "./assets/missing.jpg", "light");
  const stage = new Stage(player, [enemy], []);

  stage.resolveAction({
    key: "damage",
    value: 5,
    target: enemy,
    type: "s",
    attribute: "natural",
  });

  expect(enemy.health).toBe(90);
});

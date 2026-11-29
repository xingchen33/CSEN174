import Entity from "./entity.js";

export default class Enemy extends Entity {
  constructor(
    maxHealth,
    moves,
    name,
    image = "./assets/missing.jpg",
    attribute = null,
  ) {
    super(maxHealth, image, attribute);

    this.moves = moves;
    this.name = name;
    this.nextMoveIndex = 0;

    this.getNextMove();
  }

  // Passing an index is useful for tests and debugging.
  getNextMove(n = -1) {
    if (this.isDead()) {
      this.nextMove = null;
      return;
    }

    // Moves happen in order and wrap around
    if (n < 0) {
      this.nextMove = this.moves[this.nextMoveIndex];
      this.nextMoveIndex++;
      this.nextMoveIndex %= this.moves.length;
      return;
    }

    this.nextMove = this.moves[n];
  }

  // Only gets damage for a single attack; multiple hits are handled elsewhere
  getAttackDamage() {
    const move = this.nextMove;
    if (move?.damage != null) {
      const base = move.damage;
      return Math.max(
        0,
        base + (this.statuses.power ?? 0) + (this.statuses.attack ?? 0),
      );
    }

    return 0;
  }

  // Project the damage this enemy's current move will deal to a target.
  // Used for showing things above entity's names
  getDamageBreakdownAgainst(target) {
    if (!target || this.isDead() || !this.nextMove?.damage) {
      return [];
    }

    const damageByHit = [];
    const hits = this.nextMove.hits ?? 1;
    const damage = target.calculateDamageTaken
      ? target.calculateDamageTaken(this.getAttackDamage(), this.attribute)
      : this.getAttackDamage();

    for (let i = 0; i < hits; i++) {
      damageByHit.push(damage);
    }

    return damageByHit;
  }

  // Actually use the selected move on the player.
  useMove(player, enemies = []) {
    if (!this.nextMove || this.isDead()) {
      return;
    }

    // Replace a random placeholder with one of the enemy's real moves.
    if (this.nextMove.random) {
      const availableMoves = this.moves.filter((move) => !move.random);
      if (availableMoves.length === 0) {
        return;
      }
      this.nextMove =
        availableMoves[Math.floor(Math.random() * availableMoves.length)];
    }

    const move = this.nextMove;

    const hits = move.hits ?? 1;
    for (let i = 0; i < hits; i++) {
      let hitDamage = this.getAttackDamage();
      player.damage(hitDamage, this.attribute);
    }

    if (move.heal) {
      this.heal(move.heal);
    }

    if (move.block) {
      this.block += move.block;
    }

    if (move.playerEffects) {
      if (move.playerEffects.power) {
        player.buff("power", move.playerEffects.power);
      }
      if (move.playerEffects.defense) {
        player.buff("defense", move.playerEffects.defense);
      }
    }

    if (move.selfEffects) {
      if (move.selfEffects.power) {
        this.buff("power", move.selfEffects.power);
      }
      if (move.selfEffects.defense) {
        this.buff("defense", move.selfEffects.defense);
      }
    }

    if (move.allEnemies) {
      if (move.allEnemies.power) {
        enemies.forEach((enemy) => {
          enemy.buff("power", move.allEnemies.power);
        });
      }
      if (move.allEnemies.defense) {
        enemies.forEach((enemy) => {
          enemy.buff("defense", move.allEnemies.defense);
        });
      }
    }

    if (move.healEnemies) {
      enemies.forEach((enemy) => {
        enemy.heal(move.healEnemies);
      });
    }
  }

  // Simple wrapper, but mimics Player functionality
  passTurn() {
    this.getNextMove();
  }
}

export const ENEMYLIST = {
  pick: (name) => {
    const enemy = structuredClone(ENEMYLIST.enemies[name]);
    Object.setPrototypeOf(enemy, Enemy.prototype);
    return enemy;
  },
  enemies: {
    Dummy: new Enemy(100, [{ damage: 20 }, { damage: 30 }], "Dummy"),
    Slime: new Enemy(
      45,
      [
        { damage: 4 },
        { selfEffects: { defense: -2, power: 2 } },
        { random: true },
        { damage: 3, hits: 2 },
      ],
      "Slime",
      "./assets/slime.png",
      "void",
    ),
    Imp: new Enemy(
      20,
      [
        { playerEffects: { power: -3 } },
        { damage: 3 },
        { selfEffects: { power: 3 } },
        { damage: 3, hits: 2 },
        { random: true },
      ],
      "Imp",
      "./assets/imp.png",
      "dark",
    ),
    Bell: new Enemy(
      35,
      [{ damage: 6 }, { damage: 10 }, { heal: 8 }, { random: true }],
      "Bell",
      "./assets/bell.png",
      "light",
    ),
    Raven: new Enemy(
      28,
      [{ damage: 4 }],
      "Raven",
      "./assets/raven.png",
      "natural",
    ),
    Warlock: new Enemy(
      25,
      [
        { allEnemies: { power: 2 } },
        { playerEffects: { power: -2, defense: -2 } },
        { random: true },
        { damage: 2, hits: 8 },
        { damage: 1, hits: 3 },
        { random: true },
      ],
      "Warlock",
      "./assets/warlock.png",
      "dark",
    ),
    Etherbeast: new Enemy(
      55,
      [{ block: 10 }, { damage: 10 }, { random: true }],
      "Ethereal Beast",
      "./assets/etherbeast.png",
      "natural",
    ),
    Experimentsubject: new Enemy(
      28,
      [
        { playerEffects: { power: -3 } },
        { random: true },
        { playerEffects: { defense: -3 } },
        { healEnemies: 4 },
        { random: true },
      ],
      "Experiment Subject",
      "./assets/experimentsubject.png",
      "light",
    ),
  },
};

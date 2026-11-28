export default class Entity {
  constructor(
    maxHealth,
    image = "./assets/missing.jpg",
    customization = {},
    attribute = null,
  ) {
    this.maxHealth = maxHealth;
    this.health = maxHealth;
    this.block = 0;

    this.image = image;
    this.customization = customization;
    this.attribute = attribute;

    this.statuses = {};
  }

  heal(n) {
    if (this.isDead()) {
      return;
    }

    let old = this.health;
    this.health = Math.min(this.maxHealth, this.health + n);
    return this.health - old;
  }

  getAttributeMultiplier(attackerAttribute) {
    const attacker = attackerAttribute?.toLowerCase?.();
    const defender = this.attribute?.toLowerCase?.();
    if (!attacker || !defender || attacker === "void" || defender === "void") {
      return 1;
    }

    const advantage = {
      dark: "natural",
      natural: "light",
      light: "dark",
    };
    if (advantage[attacker] === defender) {
      return 2;
    }
    if (advantage[defender] === attacker) {
      return 0.5;
    }
    return 1;
  }

  getAttributeAdjustedDamage(damage, attackerAttribute) {
    const multiplier = this.getAttributeMultiplier(attackerAttribute);
    if (multiplier === 0.5) {
      return Math.ceil(damage / 2);
    }
    return damage * multiplier;
  }

  damage(n, attr = "void") {
    if (this.isDead()) {
      return;
    }

    n = Math.max(0, n - (this.statuses["defense"] ?? 0));
    n = this.getAttributeAdjustedDamage(n, attr);

    // Block is temporary HP. It absorbs the final damage, but does not alter
    // the damage value before defense or attribute modifiers are applied.
    const blocked = Math.min(this.block, n);
    this.block -= blocked;
    n -= blocked;

    let old = this.health;
    this.health = Math.max(0, this.health - n);
    return old - this.health;
  }

  boostHealth(n) {
    this.maxHealth += n;
    this.health += n;
  }

  isDead() {
    return this.health <= 0;
  }

  buff(status, level) {
    if (!this.statuses[status]) {
      this.statuses[status] = 0;
    }

    this.statuses[status] += level;
  }
}

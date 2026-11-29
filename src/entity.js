const ATTRIBUTE_ADVANTAGES = {
  dark: "natural",
  natural: "light",
  light: "dark",
};

export default class Entity {
  constructor(maxHealth, image = "./assets/missing.jpg", attribute = null) {
    this.maxHealth = maxHealth;
    this.health = maxHealth;
    this.block = 0;

    this.image = image;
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

    if (ATTRIBUTE_ADVANTAGES[attacker] === defender) {
      return 2;
    }
    if (ATTRIBUTE_ADVANTAGES[defender] === attacker) {
      return 0.5;
    }
    return 1;
  }

  getAttributeAdjustedDamage(damage, attackerAttribute) {
    const multiplier = this.getAttributeMultiplier(attackerAttribute);
    return Math.ceil(damage * multiplier);
  }

  calculateDamageTaken(damage, attackerAttribute = "void") {
    const postDefenseDamage = Math.max(
      0,
      damage - (this.statuses.defense ?? 0),
    );
    return this.getAttributeAdjustedDamage(
      postDefenseDamage,
      attackerAttribute,
    );
  }

  damage(n, attr = "void") {
    if (this.isDead()) {
      return;
    }

    n = this.calculateDamageTaken(n, attr);

    // Block is temporary HP. It absorbs the final damage, but does not alter
    // the damage value before defense or attribute modifiers are applied.
    const blocked = Math.min(this.block, n);
    this.block -= blocked;
    n -= blocked;

    let old = this.health;
    this.health = Math.max(0, this.health - n);
    return old - this.health;
  }

  isDead() {
    return this.health <= 0;
  }

  buff(status, level) {
    this.statuses[status] ??= 0;
    this.statuses[status] += level;
  }
}

/* A "Stage" is a level of the game.
 * Each Stage has a new Player instance, and unique Enemies.
 * If the player wins a stage, they get rewards. */
export default class Stage {
  /**
   * @param {Player} player - The player object to use for this stage
   * @param {Array[Enemy]} enemies - A list of enemy objects who will be fought
   * @param {Object} rewards - An object which has cards and items to choose from
   * @param {Object} rewards - An object which has cards and items to choose from
   */
  constructor(player, enemies, rewards, rewardSetCount = 2) {
    this.player = player;
    this.enemies = enemies;
    this.rewards = rewards;
    this.rewardSetCount = rewardSetCount;
    this.rewardSelectionCount = 2;

    this.turnCount = 0;

    this.stats = {
      damageDone: 0,
      damageTaken: 0,
      cardsPlayed: 0,
      hpHealed: 0,
    };

    this.turnEvents = [];

    this.itemTriggers = {
      healedThisTurn: false,
      damagedThisTurn: false,
    };
  }

  // Transforms a "string" target into a list of entities
  // which could be the chosen target.
  getTargets(target) {
    if (target === "all") {
      return [this.player, ...this.enemies];
    }

    if (target === "allEnemies") {
      return this.enemies;
    }

    if (target === "self") {
      return [this.player];
    }

    return target && typeof target === "object" ? [target] : [];
  }

  // Actually deals the damage between the attacker and target
  // taking into account ALL required context
  dealDamage(
    target,
    amount,
    hits = 1,
    actionType = "s",
    attacker = this.player,
    attackerAttribute = attacker?.attribute,
  ) {
    if (!target || typeof target.damage !== "function") {
      return;
    }

    let totalDamage = 0;
    for (let hit = 0; hit < hits; hit++) {
      let damage = amount;
      if (target !== this.player) {
        damage += this.player.statuses.power ?? 0;
      }
      const bonus = this.player.spellDamageBonus;
      const bonusApplies =
        bonus &&
        (bonus.condition == null ||
          this.player.evaluateCondition(bonus.condition, target));
      if (actionType === "s" && bonusApplies && target !== this.player) {
        damage += bonus.amount;
      }
      damage = Math.max(0, damage);

      const dealt = target.damage(damage, attackerAttribute) ?? 0;
      totalDamage += dealt;
      this.stats.damageDone += target === this.player ? 0 : dealt;
      this.stats.damageTaken += target === this.player ? dealt : 0;
      if (
        target === this.player &&
        dealt > 0 &&
        !this.itemTriggers.damagedThisTurn &&
        this.player.items?.["Centipede Sacrifice"]
      ) {
        this.itemTriggers.damagedThisTurn = true;
        this.player.buff("power", 2);
      }
    }

    return totalDamage;
  }

  // Actually heals the player for the right amount
  healTarget(target, amount) {
    if (!target || typeof target.heal !== "function") {
      return;
    }

    const healed = target.heal(amount) ?? 0;
    if (target === this.player) {
      this.stats.hpHealed += healed;
      if (
        healed > 0 &&
        !this.itemTriggers.healedThisTurn &&
        this.player.items?.["Sacred Mark"]
      ) {
        this.itemTriggers.healedThisTurn = true;
        this.enemies.forEach((enemy) => enemy.buff("power", -2));
      }
    }
  }

  // Used by the Purification card
  removeNegativeStatuses(target, layers) {
    if (!target?.statuses) {
      return;
    }

    for (const [status, value] of Object.entries(target.statuses)) {
      if (typeof value === "number" && value < 0) {
        const nextValue = Math.min(0, value + layers);
        target.statuses[status] = nextValue;
      }
    }
  }

  // Takes in an action object from the "move" array and actually enacts it
  resolveAction(action) {
    const { value, target } = action;
    const key =
      {
        enemyPower: "power",
        enemyDefense: "defense",
        healSelf: "heal",
      }[action.key] ?? action.key;
    const targets = this.getTargets(target);

    if (key === "damage") {
      targets.forEach((entity) =>
        this.dealDamage(
          entity,
          value,
          action.hits ?? 1,
          action.type,
          this.player,
          action.attribute ?? this.player.attribute,
        ),
      );
    } else if (key === "allEnemiesDamage") {
      this.enemies.forEach((enemy) =>
        this.dealDamage(
          enemy,
          value,
          1,
          action.type,
          this.player,
          action.attribute ?? this.player.attribute,
        ),
      );
    } else if (key === "healing") {
      targets.forEach((entity) => this.healTarget(entity, value));
    } else if (key === "heal") {
      this.healTarget(this.player, value);
    } else if (key === "selfDamage") {
      this.dealDamage(this.player, value, 1, "r");
    } else if (key === "block") {
      this.player.block += value;
    } else if (key === "power") {
      targets.forEach((entity) => entity.buff("power", value));
    } else if (key === "defense") {
      targets.forEach((entity) => entity.buff("defense", value));
    } else if (key === "enemyAttack") {
      targets.forEach((entity) => entity.buff("attack", value));
    } else if (key === "selfDefense") {
      this.player.buff("defense", value);
    } else if (key === "selfPower") {
      this.player.buff("power", value);
    } else if (key === "allEnemiesDefense") {
      this.getTargets("allEnemies").forEach((enemy) =>
        enemy.buff("defense", value),
      );
    } else if (key === "changeAttribute") {
      if (this.player.attribute !== value) {
        this.player.attributeChangedThisTurn = true;
        this.player.attribute = value;
      }
    } else if (key === "removeNegativeBuffLayers") {
      this.removeNegativeStatuses(this.player, value);
    } else if (key === "draw") {
      this.player.extraDraws += value;
    } else if (key === "damagePerBlock") {
      const damage =
        Math.floor((this.player.block ?? 0) / value.every) * value.amount;
      this.enemies.forEach((enemy) =>
        this.dealDamage(
          enemy,
          damage,
          1,
          action.type,
          this.player,
          action.attribute ?? this.player.attribute,
        ),
      );
    } else if (key === "damagePerBattleHealing") {
      targets.forEach((entity) =>
        this.dealDamage(
          entity,
          this.stats.hpHealed * value,
          1,
          action.type,
          this.player,
          action.attribute ?? this.player.attribute,
        ),
      );
    } else if (key === "spellDamageBonus") {
      this.player.spellDamageBonus = {
        amount: value,
        condition: action.condition,
        duration: action.duration ?? "turn",
      };
    } else if (key === "nextTurnEnergy") {
      this.player.nextTurnEnergy = (this.player.nextTurnEnergy ?? 0) + value;
    } else if (key === "onAttacked") {
      this.player.onAttackedEffects = value;
    } else if (key === "playFromTrash") {
      const index = this.player.cardDeck.graveyard.findIndex(
        (card) =>
          card.tags?.attribute === value.attribute && card.type === value.type,
      );
      if (index >= 0) {
        const card = this.player.cardDeck.graveyard.splice(index, 1)[0];
        this.player.cardDeck.hand.push(card);
      }
    } else if (key === "playNatural") {
      const index = this.player.cardDeck.hand.findIndex(
        (card) => card.tags?.attribute === "natural",
      );
      if (index >= 0) {
        const card = this.player.cardDeck.hand.splice(index, 1)[0];
        this.player.cardDeck.graveyard.push(card);
        this.player.cardsPlayed += 1;
        const nestedActions = this.player.useMove([
          {
            type: card.type,
            effects: card.effects,
            target,
            attribute: card.tags?.attribute ?? null,
          },
        ]);
        nestedActions.forEach((nestedAction) =>
          this.resolveAction(nestedAction),
        );
      }
    }
  }

  // Stores the "important" parts of an entity
  // so that they can be compared between turns
  snapshotEntity(entity) {
    return {
      health: entity.health,
      block: entity.block ?? 0,
      attribute: entity.attribute,
      statuses: structuredClone(entity.statuses ?? {}),
    };
  }

  snapshotEntities(entities = [this.player, ...this.enemies]) {
    return new Map(
      entities.map((entity) => [entity, this.snapshotEntity(entity)]),
    );
  }

  // Record into turnEvents what happened (and to whom),
  // so that it can be shown to the user
  recordTurnChanges(before) {
    const entities = new Set([...before.keys(), this.player, ...this.enemies]);

    for (const entity of entities) {
      const oldState = before.get(entity);
      if (!oldState) {
        continue;
      }
      const newState = this.snapshotEntity(entity);
      const messages = [];

      const healthChange = newState.health - oldState.health;
      if (healthChange < 0) {
        messages.push(`-${Math.abs(healthChange)} HP`);
      } else if (healthChange > 0) {
        messages.push(`+${healthChange} HP`);
      }

      const blockChange = newState.block - oldState.block;
      if (blockChange < 0) {
        messages.push(`-${Math.abs(blockChange)} Block`);
      } else if (blockChange > 0) {
        messages.push(`+${blockChange} Block`);
      }

      if (newState.attribute !== oldState.attribute) {
        messages.push(`Attribute: ${newState.attribute ?? "None"}`);
      }

      const statuses = new Set([
        ...Object.keys(oldState.statuses),
        ...Object.keys(newState.statuses),
      ]);
      for (const status of statuses) {
        const oldValue = oldState.statuses[status] ?? 0;
        const newValue = newState.statuses[status] ?? 0;
        if (oldValue !== newValue) {
          const sign = newValue > oldValue ? "+" : "";
          messages.push(`${status}: ${sign}${newValue - oldValue}`);
        }
      }

      if (messages.length > 0) {
        const existing = this.turnEvents.find(
          (event) => event.entity === entity,
        );
        if (existing) {
          existing.messages.push(...messages);
        } else {
          this.turnEvents.push({ entity, messages });
        }
      }
    }
  }

  passTurn() {
    this.turnEvents = [];
    this.itemTriggers.healedThisTurn = false;
    this.itemTriggers.damagedThisTurn = false;

    // Conditions are evaluated before this turn's actions resolve. Preserve
    // the previous turn's result, then collect any changes made this turn for
    // the next pass.
    this.player.attributeChangedLastTurn = this.player.attributeChangedThisTurn;
    this.player.attributeChangedThisTurn = false;

    const beforePlayerActions = this.snapshotEntities();
    const actions = this.player.useMove();
    actions.forEach((action) => this.resolveAction(action));
    // Player.playCard increments this before End Turn is pressed, so copy the
    // stage-local total instead of calculating a turn delta here.
    this.stats.cardsPlayed = this.player.cardsPlayed;
    this.recordTurnChanges(beforePlayerActions);

    this.enemies = this.enemies.filter((enemy) => !enemy.isDead());

    if (this.enemies.length === 0) {
      return "win";
    }

    const beforeEnemyActions = this.snapshotEntities();
    this.enemies.forEach((enemy) => {
      const healthBeforeAttack = this.player.health;
      enemy.useMove(this.player, this.enemies);
      this.stats.damageTaken += Math.max(
        0,
        healthBeforeAttack - this.player.health,
      );
      if (
        this.player.health < healthBeforeAttack &&
        !this.itemTriggers.damagedThisTurn &&
        this.player.items?.["Centipede Sacrifice"]
      ) {
        this.itemTriggers.damagedThisTurn = true;
        this.player.buff("power", 2);
      }
      if (this.player.onAttackedEffects) {
        for (const [effect, amount] of Object.entries(
          this.player.onAttackedEffects,
        )) {
          if (effect === "enemyPower") {
            enemy.buff("power", amount);
          } else if (effect === "power") {
            this.player.buff("power", amount);
          }
        }
      }
    });
    this.recordTurnChanges(beforeEnemyActions);

    const beforeActionEnd = this.snapshotEntities();
    const actionEndActions = this.player.useMove(
      this.player.currentMove,
      "action ends",
    );
    actionEndActions.forEach((action) => this.resolveAction(action));
    this.recordTurnChanges(beforeActionEnd);

    if (this.player.isDead()) {
      return "loss";
    }

    this.enemies = this.enemies.filter((enemy) => !enemy.isDead());
    if (this.enemies.length === 0) {
      return "win";
    }

    const extraEnergy = this.player.nextTurnEnergy ?? 0;
    this.player.passTurn();
    this.player.energy += extraEnergy;
    this.player.nextTurnEnergy = 0;
    this.player.onAttackedEffects = null;
    this.player.spellDamageBonus = null;
    this.enemies.forEach((enemy) => enemy.passTurn());
    this.turnCount += 1;
    return "continue";
  }
}

/**
 * Game Actions
 *
 * All player actions that modify game state.
 * Each action returns a result indicating success/failure.
 */

import { GameState, addMessage, getMonsterAt, getItemAt, removeDeadMonsters } from './game';
import { isWalkable, TileType } from './map';
import { Item, Potion, Weapon, Monster } from './entity';
import { updateFOV } from './fov';

export type Direction = 'up' | 'down' | 'left' | 'right';

export interface ActionResult {
  success: boolean;
  message: string;
  state: GameState;
}

/**
 * Get delta for a direction
 */
function getDirectionDelta(direction: Direction): { dx: number; dy: number } {
  switch (direction) {
    case 'up': return { dx: 0, dy: -1 };
    case 'down': return { dx: 0, dy: 1 };
    case 'left': return { dx: -1, dy: 0 };
    case 'right': return { dx: 1, dy: 0 };
  }
}

/**
 * Move the player in a direction
 * If a monster is in the way, attack it instead (bump-to-attack)
 */
export function move(state: GameState, direction: Direction): ActionResult {
  const { dx, dy } = getDirectionDelta(direction);
  const newX = state.player.position.x + dx;
  const newY = state.player.position.y + dy;

  // Check for monster at target position (bump-to-attack)
  const monster = getMonsterAt(state, newX, newY);
  if (monster) {
    return attack(state, monster);
  }

  // Check if target is walkable
  if (!isWalkable(state.map, newX, newY)) {
    return {
      success: false,
      message: 'You cannot move there.',
      state,
    };
  }

  // Move the player
  state.player.position.x = newX;
  state.player.position.y = newY;
  state.turn++;

  // Update field of view
  updateFOV(state.map, newX, newY);

  // Check for item pickup
  const item = getItemAt(state, newX, newY);
  if (item) {
    pickupItem(state, item);
  }

  // Monster turn
  monstersAct(state);

  return {
    success: true,
    message: `You move ${direction}.`,
    state,
  };
}

/**
 * Attack a monster
 */
export function attack(state: GameState, monster: Monster): ActionResult {
  const player = state.player;
  const weaponBonus = player.equippedWeapon?.attackBonus ?? 0;
  const playerDamage = Math.max(1, player.stats.attack + weaponBonus - monster.stats.defense);

  monster.stats.hp -= playerDamage;
  state.stats.damageDealt += playerDamage;
  addMessage(state, `You hit the ${monster.name} for ${playerDamage} damage.`);

  if (monster.stats.hp <= 0) {
    addMessage(state, `You killed the ${monster.name}!`);
    state.stats.monstersKilled++;
    player.xp += monster.xpValue;
    removeDeadMonsters(state);
  }

  state.turn++;
  monstersAct(state);

  return {
    success: true,
    message: `Attacked ${monster.name}`,
    state,
  };
}

/**
 * Let all monsters take their turn
 */
function monstersAct(state: GameState): void {
  for (const monster of state.monsters) {
    monsterAct(state, monster);
  }

  // Check player death
  if (state.player.stats.hp <= 0) {
    state.status = 'death';
    addMessage(state, 'You have died!');
  }
}

/**
 * Single monster action - move toward player or attack
 */
function monsterAct(state: GameState, monster: Monster): void {
  const player = state.player;
  const dx = player.position.x - monster.position.x;
  const dy = player.position.y - monster.position.y;
  const distance = Math.abs(dx) + Math.abs(dy);

  // Only act if within range
  if (distance > 10) return;

  // Adjacent to player? Attack!
  if (distance === 1) {
    const damage = Math.max(1, monster.stats.attack - player.stats.defense);
    player.stats.hp -= damage;
    state.stats.damageTaken += damage;
    addMessage(state, `The ${monster.name} hits you for ${damage} damage!`);
    return;
  }

  // Try to move toward player
  const moveX = dx !== 0 ? (dx > 0 ? 1 : -1) : 0;
  const moveY = dy !== 0 ? (dy > 0 ? 1 : -1) : 0;

  // Try horizontal first, then vertical
  const candidates = [
    { x: monster.position.x + moveX, y: monster.position.y },
    { x: monster.position.x, y: monster.position.y + moveY },
  ];

  for (const pos of candidates) {
    if (isWalkable(state.map, pos.x, pos.y) &&
        !getMonsterAt(state, pos.x, pos.y) &&
        !(pos.x === player.position.x && pos.y === player.position.y)) {
      monster.position.x = pos.x;
      monster.position.y = pos.y;
      break;
    }
  }
}

/**
 * Pick up an item
 */
function pickupItem(state: GameState, item: Item): void {
  // Remove from floor
  state.items = state.items.filter(i => i.id !== item.id);
  item.position = null;

  // Add to inventory
  if (state.player.inventory.length < 10) {
    state.player.inventory.push(item);
    addMessage(state, `You pick up a ${item.name}.`);
  } else {
    addMessage(state, `Your inventory is full!`);
    // Put it back
    item.position = { x: state.player.position.x, y: state.player.position.y };
    state.items.push(item);
  }
}

/**
 * Use an item from inventory
 */
export function useItem(state: GameState, itemId: string): ActionResult {
  const itemIndex = state.player.inventory.findIndex(i => i.id === itemId);

  if (itemIndex === -1) {
    return {
      success: false,
      message: 'Item not found in inventory.',
      state,
    };
  }

  const item = state.player.inventory[itemIndex];

  if (item.type === 'potion') {
    const potion = item as Potion;
    const healed = Math.min(potion.healAmount, state.player.stats.maxHp - state.player.stats.hp);
    state.player.stats.hp += healed;
    state.player.inventory.splice(itemIndex, 1);
    state.stats.itemsUsed++;
    addMessage(state, `You drink the ${potion.name} and heal ${healed} HP.`);

    state.turn++;
    monstersAct(state);

    return {
      success: true,
      message: `Healed ${healed} HP`,
      state,
    };
  }

  if (item.type === 'weapon') {
    const weapon = item as Weapon;
    const oldWeapon = state.player.equippedWeapon;

    state.player.equippedWeapon = weapon;
    state.player.inventory.splice(itemIndex, 1);

    if (oldWeapon) {
      state.player.inventory.push(oldWeapon);
    }

    addMessage(state, `You equip the ${weapon.name}.`);

    return {
      success: true,
      message: `Equipped ${weapon.name}`,
      state,
    };
  }

  return {
    success: false,
    message: 'Cannot use this item.',
    state,
  };
}

/**
 * Descend stairs to next level
 */
export function descend(state: GameState): ActionResult {
  const { x, y } = state.player.position;
  const tile = state.map.tiles[y][x];

  if (tile.type !== TileType.StairsDown) {
    return {
      success: false,
      message: 'There are no stairs here.',
      state,
    };
  }

  // Check for victory
  if (state.dungeonLevel >= 5) {
    state.status = 'victory';
    state.stats.levelsCompleted = 5;
    addMessage(state, 'You have conquered the dungeon! Victory!');
    return {
      success: true,
      message: 'Victory!',
      state,
    };
  }

  // Generate new level
  state.stats.levelsCompleted = state.dungeonLevel;
  const { createGameState } = require('./game');
  const newState = createGameState(state.dungeonLevel + 1) as GameState;

  // Preserve player stats and inventory
  newState.player.stats = { ...state.player.stats };
  newState.player.inventory = [...state.player.inventory];
  newState.player.equippedWeapon = state.player.equippedWeapon;
  newState.player.xp = state.player.xp;
  newState.player.level = state.player.level;
  newState.stats = { ...state.stats };
  newState.turn = state.turn;

  addMessage(newState, `You descend to level ${newState.dungeonLevel}.`);

  return {
    success: true,
    message: `Descended to level ${newState.dungeonLevel}`,
    state: newState,
  };
}

/**
 * Wait a turn (do nothing)
 */
export function wait(state: GameState): ActionResult {
  state.turn++;
  monstersAct(state);

  return {
    success: true,
    message: 'You wait.',
    state,
  };
}

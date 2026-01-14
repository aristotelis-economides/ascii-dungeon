/**
 * Game State Management
 *
 * Central game state with serialization/deserialization.
 * All game mutations go through this module.
 */

import * as fs from 'fs';
import { DungeonMap, generateDungeon, getSpawnInRoom, TileType } from './map';
import {
  Player,
  Monster,
  Item,
  createPlayer,
  createMonster,
  createHealthPotion,
  createWeapon,
  getMonsterTypesForLevel,
  resetIdCounters,
} from './entity';
import { updateFOV, resetVisibility } from './fov';

export type GameStatus = 'playing' | 'victory' | 'death';

export interface GameState {
  map: DungeonMap;
  player: Player;
  monsters: Monster[];
  items: Item[];
  dungeonLevel: number;
  turn: number;
  status: GameStatus;
  messages: string[];
  stats: GameStats;
}

export interface GameStats {
  monstersKilled: number;
  itemsUsed: number;
  damageDealt: number;
  damageTaken: number;
  levelsCompleted: number;
}

/**
 * Create a new game state
 */
export function createGameState(dungeonLevel: number = 1): GameState {
  resetIdCounters();

  const map = generateDungeon(50, 30, dungeonLevel, 6 + dungeonLevel);

  // Spawn player in first room
  const playerPos = map.rooms.length > 0
    ? getSpawnInRoom(map.rooms[0])
    : { x: 25, y: 15 };

  const player = createPlayer(playerPos);

  // Spawn monsters in other rooms
  const monsters: Monster[] = [];
  const monsterTypes = getMonsterTypesForLevel(dungeonLevel);

  for (let i = 1; i < map.rooms.length; i++) { // Skip only the first room (player spawn)
    const room = map.rooms[i];
    const numMonsters = 2 + Math.floor(Math.random() * 2); // 2-3 per room

    for (let j = 0; j < numMonsters; j++) {
      const pos = {
        x: room.x + 1 + Math.floor(Math.random() * (room.width - 2)),
        y: room.y + 1 + Math.floor(Math.random() * (room.height - 2)),
      };
      const type = monsterTypes[Math.floor(Math.random() * monsterTypes.length)];
      monsters.push(createMonster(type, pos, dungeonLevel));
    }
  }

  // Spawn items
  const items: Item[] = [];
  const numPotions = 3 + Math.floor(Math.random() * 3); // 3-5 potions
  const numWeapons = dungeonLevel <= 2 ? 1 : Math.random() < 0.7 ? 1 : 0;

  // Place potions in random rooms
  for (let i = 0; i < numPotions && i < map.rooms.length; i++) {
    const room = map.rooms[Math.floor(Math.random() * map.rooms.length)];
    const pos = {
      x: room.x + 1 + Math.floor(Math.random() * (room.width - 2)),
      y: room.y + 1 + Math.floor(Math.random() * (room.height - 2)),
    };
    items.push(createHealthPotion(pos));
  }

  // Place weapons
  for (let i = 0; i < numWeapons; i++) {
    const room = map.rooms[Math.floor(Math.random() * map.rooms.length)];
    const pos = {
      x: room.x + 1 + Math.floor(Math.random() * (room.width - 2)),
      y: room.y + 1 + Math.floor(Math.random() * (room.height - 2)),
    };
    items.push(createWeapon(pos, dungeonLevel));
  }

  // Reset visibility and calculate initial FOV
  resetVisibility(map);
  updateFOV(map, player.position.x, player.position.y);

  return {
    map,
    player,
    monsters,
    items,
    dungeonLevel,
    turn: 0,
    status: 'playing',
    messages: [`You enter dungeon level ${dungeonLevel}.`],
    stats: {
      monstersKilled: 0,
      itemsUsed: 0,
      damageDealt: 0,
      damageTaken: 0,
      levelsCompleted: 0,
    },
  };
}

/**
 * Serialize game state to JSON string
 */
export function serializeState(state: GameState): string {
  return JSON.stringify(state, null, 2);
}

/**
 * Deserialize game state from JSON string
 */
export function deserializeState(json: string): GameState {
  const state = JSON.parse(json) as GameState;
  return state;
}

/**
 * Save game state to file
 */
export function saveGame(state: GameState, filepath: string): void {
  const json = serializeState(state);
  fs.writeFileSync(filepath, json, 'utf-8');
}

/**
 * Load game state from file
 */
export function loadGame(filepath: string): GameState {
  const json = fs.readFileSync(filepath, 'utf-8');
  return deserializeState(json);
}

/**
 * Add a message to the game log
 */
export function addMessage(state: GameState, message: string): void {
  state.messages.push(message);
  // Keep only last 10 messages
  if (state.messages.length > 10) {
    state.messages.shift();
  }
}

/**
 * Get monster at position
 */
export function getMonsterAt(state: GameState, x: number, y: number): Monster | undefined {
  return state.monsters.find(m => m.position.x === x && m.position.y === y);
}

/**
 * Get item at position
 */
export function getItemAt(state: GameState, x: number, y: number): Item | undefined {
  return state.items.find(i => i.position && i.position.x === x && i.position.y === y);
}

/**
 * Remove dead monsters from the game
 */
export function removeDeadMonsters(state: GameState): Monster[] {
  const dead = state.monsters.filter(m => m.stats.hp <= 0);
  state.monsters = state.monsters.filter(m => m.stats.hp > 0);
  return dead;
}

/**
 * Check if player is on stairs
 */
export function isPlayerOnStairs(state: GameState): boolean {
  const { x, y } = state.player.position;
  return state.map.tiles[y][x].type === TileType.StairsDown;
}

/**
 * Deep clone game state (for testing/snapshots)
 */
export function cloneState(state: GameState): GameState {
  return deserializeState(serializeState(state));
}

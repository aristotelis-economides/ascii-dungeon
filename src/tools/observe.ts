/**
 * Observation Tool (F013)
 *
 * Returns structured JSON of the game state for the agent to observe.
 * This is the agent's "eyes" into the game world.
 */

import { GameState } from '../engine/game';
import { TileType } from '../engine/map';
import { Monster, Item } from '../engine/entity';

export interface VisibleTile {
  x: number;
  y: number;
  type: 'wall' | 'floor' | 'stairs_down' | 'stairs_up' | 'door' | 'unknown';
  explored: boolean;
}

export interface VisibleMonster {
  id: string;
  type: string;
  name: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  threat: 'low' | 'medium' | 'high' | 'deadly';
}

export interface VisibleItem {
  id: string;
  type: 'potion' | 'weapon';
  name: string;
  x: number;
  y: number;
}

export interface PlayerObservation {
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  attack: number;
  defense: number;
  equippedWeapon: string | null;
  inventory: Array<{
    id: string;
    type: string;
    name: string;
  }>;
}

export interface GameObservation {
  // Meta
  dungeonLevel: number;
  turn: number;
  status: 'playing' | 'victory' | 'death';

  // Player
  player: PlayerObservation;

  // Visible world
  visibleTiles: VisibleTile[];
  visibleMonsters: VisibleMonster[];
  visibleItems: VisibleItem[];

  // Nearby analysis for agent decision-making
  nearbyThreats: string[];
  nearbyItems: string[];
  stairsVisible: boolean;
  stairsPosition: { x: number; y: number } | null;

  // Available actions
  availableActions: string[];

  // Recent messages
  messages: string[];
}

/**
 * Get threat level based on monster stats relative to player
 */
function getThreatLevel(monster: Monster, playerAttack: number, playerHp: number): 'low' | 'medium' | 'high' | 'deadly' {
  const turnsToKill = Math.ceil(monster.stats.hp / Math.max(1, playerAttack - monster.stats.defense));
  const damageToPlayer = Math.max(1, monster.stats.attack) * turnsToKill;

  if (damageToPlayer < playerHp * 0.25) return 'low';
  if (damageToPlayer < playerHp * 0.5) return 'medium';
  if (damageToPlayer < playerHp) return 'high';
  return 'deadly';
}

/**
 * Convert tile type to readable string
 */
function tileTypeToString(type: TileType): VisibleTile['type'] {
  switch (type) {
    case TileType.Wall: return 'wall';
    case TileType.Floor: return 'floor';
    case TileType.StairsDown: return 'stairs_down';
    case TileType.StairsUp: return 'stairs_up';
    case TileType.Door: return 'door';
    default: return 'unknown';
  }
}

/**
 * Observe the current game state
 * This is the main function the agent calls to see the world
 */
export function observe(state: GameState): GameObservation {
  const { map, player, monsters, items, dungeonLevel, turn, status, messages } = state;

  // Collect only currently visible tiles (not all explored) to save memory
  const visibleTiles: VisibleTile[] = [];
  let stairsPosition: { x: number; y: number } | null = null;

  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      const tile = map.tiles[y][x];
      if (tile.visible) {
        visibleTiles.push({
          x,
          y,
          type: tileTypeToString(tile.type),
          explored: false,
        });

        if (tile.type === TileType.StairsDown) {
          stairsPosition = { x, y };
        }
      }
    }
  }

  // Collect visible monsters (only in visible tiles)
  const visibleMonsters: VisibleMonster[] = monsters
    .filter(m => map.tiles[m.position.y][m.position.x].visible)
    .map(m => ({
      id: m.id,
      type: m.type,
      name: m.name,
      x: m.position.x,
      y: m.position.y,
      hp: m.stats.hp,
      maxHp: m.stats.maxHp,
      threat: getThreatLevel(m, player.stats.attack + (player.equippedWeapon?.attackBonus ?? 0), player.stats.hp),
    }));

  // Collect visible items (only in visible tiles)
  const visibleItems: VisibleItem[] = items
    .filter(i => i.position && map.tiles[i.position.y][i.position.x].visible)
    .map(i => ({
      id: i.id,
      type: i.type,
      name: i.name,
      x: i.position!.x,
      y: i.position!.y,
    }));

  // Analyze nearby threats (within 3 tiles)
  const nearbyThreats = visibleMonsters
    .filter(m => Math.abs(m.x - player.position.x) + Math.abs(m.y - player.position.y) <= 3)
    .map(m => `${m.name} (${m.threat} threat) at (${m.x}, ${m.y})`);

  // Analyze nearby items
  const nearbyItems = visibleItems
    .filter(i => Math.abs(i.x - player.position.x) + Math.abs(i.y - player.position.y) <= 5)
    .map(i => `${i.name} at (${i.x}, ${i.y})`);

  // Determine available actions
  const availableActions: string[] = ['move:up', 'move:down', 'move:left', 'move:right', 'wait'];

  // Add use_item for each inventory item
  for (const item of player.inventory) {
    availableActions.push(`use_item:${item.id}`);
  }

  // Add descend if on stairs
  if (map.tiles[player.position.y][player.position.x].type === TileType.StairsDown) {
    availableActions.push('descend');
  }

  return {
    dungeonLevel,
    turn,
    status,
    player: {
      x: player.position.x,
      y: player.position.y,
      hp: player.stats.hp,
      maxHp: player.stats.maxHp,
      attack: player.stats.attack + (player.equippedWeapon?.attackBonus ?? 0),
      defense: player.stats.defense,
      equippedWeapon: player.equippedWeapon?.name ?? null,
      inventory: player.inventory.map(i => ({
        id: i.id,
        type: i.type,
        name: i.name,
      })),
    },
    visibleTiles,
    visibleMonsters,
    visibleItems,
    nearbyThreats,
    nearbyItems,
    stairsVisible: stairsPosition !== null,
    stairsPosition,
    availableActions,
    messages: messages.slice(-5),
  };
}

/**
 * Get a compact summary for agent context
 */
export function getCompactSummary(obs: GameObservation): string {
  const lines: string[] = [];

  lines.push(`Level ${obs.dungeonLevel} | Turn ${obs.turn} | HP: ${obs.player.hp}/${obs.player.maxHp}`);
  lines.push(`Position: (${obs.player.x}, ${obs.player.y}) | ATK: ${obs.player.attack} | DEF: ${obs.player.defense}`);

  if (obs.player.equippedWeapon) {
    lines.push(`Weapon: ${obs.player.equippedWeapon}`);
  }

  if (obs.player.inventory.length > 0) {
    lines.push(`Inventory: ${obs.player.inventory.map(i => i.name).join(', ')}`);
  }

  if (obs.nearbyThreats.length > 0) {
    lines.push(`Threats: ${obs.nearbyThreats.join('; ')}`);
  }

  if (obs.nearbyItems.length > 0) {
    lines.push(`Items: ${obs.nearbyItems.join('; ')}`);
  }

  if (obs.stairsVisible && obs.stairsPosition) {
    lines.push(`Stairs at: (${obs.stairsPosition.x}, ${obs.stairsPosition.y})`);
  }

  lines.push(`Actions: ${obs.availableActions.join(', ')}`);

  return lines.join('\n');
}

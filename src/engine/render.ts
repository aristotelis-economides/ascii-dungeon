/**
 * ASCII Rendering
 *
 * Renders game state as colored ASCII art for terminal display.
 * Also provides text-only rendering for agent observation.
 */

import chalk from 'chalk';
import { GameState } from './game';
import { TileType } from './map';
import { Monster, Item } from './entity';

// Character mappings
const CHARS = {
  player: '@',
  wall: '#',
  floor: '.',
  door: '+',
  stairsDown: '>',
  stairsUp: '<',
  unknown: ' ',
  remembered: '~',
};

/**
 * Render game state to a colored string for terminal display
 */
export function renderToString(state: GameState, useColors: boolean = true): string {
  const { map, player, monsters, items } = state;
  const lines: string[] = [];

  // Build entity lookup maps for O(1) access
  const monsterMap = new Map<string, Monster>();
  for (const m of monsters) {
    monsterMap.set(`${m.position.x},${m.position.y}`, m);
  }

  const itemMap = new Map<string, Item>();
  for (const item of items) {
    if (item.position) {
      itemMap.set(`${item.position.x},${item.position.y}`, item);
    }
  }

  // Render each row
  for (let y = 0; y < map.height; y++) {
    let line = '';

    for (let x = 0; x < map.width; x++) {
      const tile = map.tiles[y][x];
      const key = `${x},${y}`;

      let char: string;
      let colorFn: (s: string) => string = (s) => s;

      // Priority: Player > Monster > Item > Tile
      if (player.position.x === x && player.position.y === y) {
        char = CHARS.player;
        colorFn = useColors ? chalk.bold.yellow : (s) => s;
      } else if (monsterMap.has(key)) {
        const monster = monsterMap.get(key)!;
        char = monster.char;
        colorFn = useColors ? chalk.red : (s) => s;
      } else if (itemMap.has(key)) {
        const item = itemMap.get(key)!;
        char = item.char;
        colorFn = useColors ? (item.type === 'potion' ? chalk.magenta : chalk.cyan) : (s) => s;
      } else if (!tile.explored && !tile.visible) {
        char = CHARS.unknown;
      } else if (!tile.visible && tile.explored) {
        char = getTileChar(tile.type);
        colorFn = useColors ? chalk.gray : (s) => s;
      } else {
        char = getTileChar(tile.type);
        colorFn = useColors ? getTileColor(tile.type) : (s) => s;
      }

      line += colorFn(char);
    }

    lines.push(line);
  }

  // Add status bar
  lines.push('');
  lines.push(renderStatusBar(state, useColors));
  lines.push(renderMessages(state, useColors));

  return lines.join('\n');
}

/**
 * Get character for tile type
 */
function getTileChar(type: TileType): string {
  switch (type) {
    case TileType.Wall: return CHARS.wall;
    case TileType.Floor: return CHARS.floor;
    case TileType.Door: return CHARS.door;
    case TileType.StairsDown: return CHARS.stairsDown;
    case TileType.StairsUp: return CHARS.stairsUp;
    default: return CHARS.unknown;
  }
}

/**
 * Get color function for tile type
 */
function getTileColor(type: TileType): (s: string) => string {
  switch (type) {
    case TileType.Wall: return chalk.white;
    case TileType.Floor: return chalk.gray;
    case TileType.Door: return chalk.yellow;
    case TileType.StairsDown: return chalk.green;
    case TileType.StairsUp: return chalk.green;
    default: return (s) => s;
  }
}

/**
 * Render the status bar showing player stats
 */
function renderStatusBar(state: GameState, useColors: boolean): string {
  const { player, dungeonLevel, turn } = state;
  const { stats } = player;

  const hpPercent = stats.hp / stats.maxHp;
  const hpColor = hpPercent > 0.5 ? chalk.green : hpPercent > 0.25 ? chalk.yellow : chalk.red;

  const hpText = `HP: ${stats.hp}/${stats.maxHp}`;
  const atkText = `ATK: ${stats.attack}${player.equippedWeapon ? `+${player.equippedWeapon.attackBonus}` : ''}`;
  const defText = `DEF: ${stats.defense}`;
  const lvlText = `Level: ${dungeonLevel}`;
  const turnText = `Turn: ${turn}`;
  const invText = `Items: ${player.inventory.length}`;

  if (useColors) {
    return `${hpColor(hpText)} | ${chalk.cyan(atkText)} | ${chalk.blue(defText)} | ${lvlText} | ${turnText} | ${invText}`;
  }
  return `${hpText} | ${atkText} | ${defText} | ${lvlText} | ${turnText} | ${invText}`;
}

/**
 * Render recent messages
 */
function renderMessages(state: GameState, useColors: boolean): string {
  const recentMessages = state.messages.slice(-3);
  return recentMessages.map(m => useColors ? chalk.dim(m) : m).join('\n');
}

/**
 * Render for agent observation (no colors, structured)
 */
export function renderForAgent(state: GameState): string {
  return renderToString(state, false);
}

/**
 * Clear screen and render
 */
export function renderToTerminal(state: GameState): void {
  console.clear();
  console.log(renderToString(state, true));
}

/**
 * Get legend of characters used
 */
export function getLegend(): string {
  return `
Legend:
  @ - Player (you)
  # - Wall
  . - Floor
  > - Stairs down
  r - Rat
  g - Goblin
  o - Orc
  T - Troll
  ! - Health Potion
  / - Weapon
`.trim();
}

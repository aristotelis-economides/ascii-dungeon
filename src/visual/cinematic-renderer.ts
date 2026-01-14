/**
 * Cinematic Renderer
 *
 * Renders the game with full visual effects for spectacular presentation.
 */

import { GameState } from '../engine/game';
import { TileType } from '../engine/map';
import { Monster, Item } from '../engine/entity';
import {
  colors,
  fg256,
  bg256,
  fgRgb,
  cursor,
  clearScreen,
  hideCursor,
  showCursor,
  moveCursor,
  sleep,
  progressBar,
  box,
  writeAt,
  typewriter,
  flash,
  shakeText,
} from './effects';
import {
  coloredTitle,
  coloredVictory,
  coloredDeath,
  LEVEL_TRANSITION,
  SLASH_FRAMES,
  EXPLOSION_FRAMES,
  MONSTER_DEATH_FRAMES,
  MONSTER_ART,
  HP_BAR_CHARS,
  torchFlicker,
} from './ascii-art';

// Map offset for positioning
const MAP_OFFSET_X = 2;
const MAP_OFFSET_Y = 3;

// Status panel offset
const STATUS_OFFSET_X = 55;
const STATUS_OFFSET_Y = 3;

// Message log offset
const MESSAGE_OFFSET_Y = 35;

// Tile colors
const TILE_COLORS = {
  wall: fg256(242),
  floor: fg256(239),
  stairs: fg256(226),
  player: fg256(51),  // Bright cyan
  explored: fg256(236),
};

// Monster colors by type
const MONSTER_COLORS: Record<string, string> = {
  rat: fg256(95),     // Brown
  goblin: fg256(28),  // Green
  orc: fg256(130),    // Orange-brown
  troll: fg256(54),   // Purple
};

// Item colors
const ITEM_COLORS = {
  potion: fg256(199), // Pink/magenta
  weapon: fg256(255), // White/silver
};

/**
 * Render a single frame of the game
 */
export function renderFrame(state: GameState, messages: string[] = []): string {
  const lines: string[] = [];
  const { map, player, monsters, items } = state;

  // Build the map visualization
  for (let y = 0; y < map.height; y++) {
    let line = '';
    for (let x = 0; x < map.width; x++) {
      const tile = map.tiles[y][x];

      // Check for entities at this position
      const isPlayer = player.position.x === x && player.position.y === y;
      const monster = monsters.find(m => m.position.x === x && m.position.y === y);
      const item = items.find(i => i.position?.x === x && i.position?.y === y);

      if (!tile.visible && !tile.explored) {
        line += ' ';
      } else if (!tile.visible && tile.explored) {
        // Explored but not visible - darker
        line += TILE_COLORS.explored + getTileChar(tile.type) + colors.reset;
      } else if (isPlayer) {
        // Player with glow effect
        line += `${bg256(23)}${TILE_COLORS.player}${colors.bold}@${colors.reset}`;
      } else if (monster) {
        const monsterColor = MONSTER_COLORS[monster.type] || fg256(196);
        line += `${monsterColor}${colors.bold}${monster.char}${colors.reset}`;
      } else if (item) {
        const itemColor = ITEM_COLORS[item.type] || fg256(255);
        line += `${itemColor}${colors.bold}${item.char}${colors.reset}`;
      } else {
        // Regular tile with ambient lighting
        const tileChar = getTileChar(tile.type);
        if (tile.type === TileType.Wall) {
          // Walls have subtle torch flicker
          line += `${torchFlicker()}${tileChar}${colors.reset}`;
        } else if (tile.type === TileType.StairsDown) {
          line += `${TILE_COLORS.stairs}${colors.bold}${tileChar}${colors.reset}`;
        } else {
          line += `${TILE_COLORS.floor}${tileChar}${colors.reset}`;
        }
      }
    }
    lines.push(line);
  }

  return lines.join('\n');
}

function getTileChar(type: TileType): string {
  switch (type) {
    case TileType.Wall: return '█';
    case TileType.Floor: return '·';
    case TileType.StairsDown: return '▼';
    case TileType.StairsUp: return '▲';
    case TileType.Door: return '+';
    default: return ' ';
  }
}

/**
 * Render the status panel
 */
export function renderStatus(state: GameState): string[] {
  const { player, dungeonLevel, turn } = state;
  const lines: string[] = [];

  // Title
  lines.push(`${colors.brightCyan}${colors.bold}═══ STATUS ═══${colors.reset}`);
  lines.push('');

  // Level info
  lines.push(`${fg256(226)}⚔ LEVEL ${dungeonLevel}/5${colors.reset}`);
  lines.push(`${fg256(240)}Turn: ${turn}${colors.reset}`);
  lines.push('');

  // Health bar with animation
  const hpPercent = player.stats.hp / player.stats.maxHp;
  const hpColor = hpPercent > 0.6 ? fg256(46) : hpPercent > 0.3 ? fg256(226) : fg256(196);
  lines.push(`${hpColor}♥ HP${colors.reset}`);
  lines.push(progressBar(player.stats.hp, player.stats.maxHp, 15));
  lines.push(`  ${player.stats.hp}/${player.stats.maxHp}`);
  lines.push('');

  // Stats
  lines.push(`${fg256(208)}⚔ ATK: ${player.stats.attack + (player.equippedWeapon?.attackBonus || 0)}${colors.reset}`);
  lines.push(`${fg256(33)}🛡 DEF: ${player.stats.defense}${colors.reset}`);
  lines.push('');

  // Equipped weapon
  if (player.equippedWeapon) {
    lines.push(`${fg256(255)}${colors.bold}WEAPON${colors.reset}`);
    lines.push(`${fg256(250)} ${player.equippedWeapon.name}${colors.reset}`);
    lines.push(`${fg256(208)} +${player.equippedWeapon.attackBonus} ATK${colors.reset}`);
    lines.push('');
  }

  // Inventory
  lines.push(`${fg256(219)}${colors.bold}INVENTORY${colors.reset}`);
  if (player.inventory.length === 0) {
    lines.push(`${fg256(240)} (empty)${colors.reset}`);
  } else {
    for (const item of player.inventory) {
      const icon = item.type === 'potion' ? '!' : '/';
      const itemColor = ITEM_COLORS[item.type];
      lines.push(`${itemColor} ${icon} ${item.name}${colors.reset}`);
    }
  }

  return lines;
}

/**
 * Render the message log
 */
export function renderMessages(messages: string[]): string[] {
  const lines: string[] = [];
  lines.push(`${colors.brightYellow}${colors.bold}═══ EVENTS ═══${colors.reset}`);

  const recentMessages = messages.slice(-5);
  for (let i = 0; i < recentMessages.length; i++) {
    const msg = recentMessages[i];
    // Older messages are dimmer
    const dimLevel = 255 - (recentMessages.length - 1 - i) * 30;
    lines.push(`${fg256(Math.max(240, dimLevel))}▸ ${msg}${colors.reset}`);
  }

  return lines;
}

/**
 * Full cinematic render
 */
export function cinematicRender(state: GameState, messages: string[] = []): void {
  clearScreen();
  hideCursor();

  // Header
  console.log(`${fg256(99)}${colors.bold}╔════════════════════════════════════════════════════════════════════════════════╗${colors.reset}`);
  console.log(`${fg256(99)}║${colors.reset}  ${fg256(51)}${colors.bold}ASCII DUNGEON${colors.reset}  ${fg256(240)}━━ An AI Agent Adventure ━━${colors.reset}                                     ${fg256(99)}║${colors.reset}`);
  console.log(`${fg256(99)}${colors.bold}╚════════════════════════════════════════════════════════════════════════════════╝${colors.reset}`);
  console.log('');

  // Render map
  console.log(renderFrame(state, messages));

  // Status panel (to the right)
  const statusLines = renderStatus(state);
  for (let i = 0; i < statusLines.length; i++) {
    writeAt(STATUS_OFFSET_X, MAP_OFFSET_Y + i, statusLines[i]);
  }

  // Messages at bottom
  const messageLines = renderMessages(messages);
  console.log('');
  console.log(messageLines.join('\n'));

  showCursor();
}

/**
 * Combat animation
 */
export async function animateCombat(
  attackerX: number,
  attackerY: number,
  targetX: number,
  targetY: number,
  damage: number,
  isPlayerAttacking: boolean
): Promise<void> {
  hideCursor();

  // Direction of attack
  const dx = Math.sign(targetX - attackerX);
  const dy = Math.sign(targetY - attackerY);

  // Slash animation
  const slashChars = dx !== 0 ? ['─', '═', '━', '▬'] : ['│', '║', '┃', '▮'];
  const slashColor = isPlayerAttacking ? fg256(51) : fg256(196);

  for (const char of slashChars) {
    writeAt(
      MAP_OFFSET_X + targetX,
      MAP_OFFSET_Y + targetY,
      `${slashColor}${colors.bold}${char}${colors.reset}`
    );
    await sleep(40);
  }

  // Impact flash
  await flash(50);

  // Damage number floating up
  const damageColor = isPlayerAttacking ? fg256(196) : fg256(208);
  for (let i = 0; i < 4; i++) {
    writeAt(
      MAP_OFFSET_X + targetX + 1,
      MAP_OFFSET_Y + targetY - i,
      `${damageColor}${colors.bold}-${damage}${colors.reset}`
    );
    await sleep(80);
    // Clear previous position
    writeAt(
      MAP_OFFSET_X + targetX + 1,
      MAP_OFFSET_Y + targetY - i,
      '   '
    );
  }

  showCursor();
}

/**
 * Monster death animation
 */
export async function animateMonsterDeath(x: number, y: number, monsterChar: string): Promise<void> {
  hideCursor();

  const deathColors = [fg256(196), fg256(202), fg256(208), fg256(214), fg256(220)];

  // Explosion effect
  for (let i = 0; i < MONSTER_DEATH_FRAMES.length; i++) {
    const color = deathColors[Math.min(i, deathColors.length - 1)];
    writeAt(
      MAP_OFFSET_X + x,
      MAP_OFFSET_Y + y,
      `${color}${colors.bold}${MONSTER_DEATH_FRAMES[i]}${colors.reset}`
    );
    await sleep(60);
  }

  // Particles
  const particles = ['*', '·', '✦'];
  for (let p = 0; p < 3; p++) {
    const px = x + Math.floor(Math.random() * 3) - 1;
    const py = y + Math.floor(Math.random() * 3) - 1;
    const particle = particles[Math.floor(Math.random() * particles.length)];
    writeAt(
      MAP_OFFSET_X + px,
      MAP_OFFSET_Y + py,
      `${fg256(226)}${particle}${colors.reset}`
    );
  }

  await sleep(100);
  showCursor();
}

/**
 * Level transition animation
 */
export async function animateLevelTransition(fromLevel: number, toLevel: number): Promise<void> {
  clearScreen();
  hideCursor();

  // Fade to black with wipe
  console.log('\n\n');

  // Show level transition art
  const transitionLines = LEVEL_TRANSITION.split('\n');
  for (let i = 0; i < transitionLines.length; i++) {
    console.log(`${fg256(99)}${transitionLines[i]}${colors.reset}`);
    await sleep(50);
  }

  console.log('\n');

  // Level number with dramatic reveal
  const levelText = `DESCENDING TO LEVEL ${toLevel}`;
  await typewriter(`${fg256(226)}${colors.bold}          ${levelText}${colors.reset}`, 50);

  console.log('\n');

  // Loading dots
  process.stdout.write(`${fg256(240)}          `);
  for (let i = 0; i < 10; i++) {
    process.stdout.write('▓');
    await sleep(100);
  }
  console.log(colors.reset);

  await sleep(500);
  showCursor();
}

/**
 * Victory screen
 */
export async function showVictoryScreen(state: GameState): Promise<void> {
  clearScreen();
  hideCursor();

  console.log(coloredVictory());
  console.log('\n');

  // Stats with typewriter
  const stats = [
    `${fg256(226)}━━━ FINAL STATISTICS ━━━${colors.reset}`,
    '',
    `${fg256(51)} Turns Taken: ${state.turn}${colors.reset}`,
    `${fg256(196)} Monsters Slain: ${state.stats.monstersKilled}${colors.reset}`,
    `${fg256(199)} Items Used: ${state.stats.itemsUsed}${colors.reset}`,
    `${fg256(208)} Damage Dealt: ${state.stats.damageDealt}${colors.reset}`,
    `${fg256(33)} Damage Taken: ${state.stats.damageTaken}${colors.reset}`,
  ];

  for (const line of stats) {
    console.log('                    ' + line);
    await sleep(200);
  }

  console.log('\n');

  // Celebration particles
  for (let i = 0; i < 20; i++) {
    const x = Math.floor(Math.random() * 60) + 10;
    const y = Math.floor(Math.random() * 10) + 2;
    const sparkle = ['✦', '★', '✧', '⭐'][Math.floor(Math.random() * 4)];
    const color = [fg256(226), fg256(220), fg256(214), fg256(51)][Math.floor(Math.random() * 4)];
    writeAt(x, y, `${color}${sparkle}${colors.reset}`);
  }

  showCursor();
}

/**
 * Death screen
 */
export async function showDeathScreen(state: GameState): Promise<void> {
  clearScreen();
  hideCursor();

  // Dramatic red fade
  for (let intensity = 0; intensity < 5; intensity++) {
    await sleep(100);
  }

  console.log(coloredDeath());
  console.log('\n');

  // Final stats
  const stats = [
    `${fg256(160)}━━━ YOUR JOURNEY ENDS ━━━${colors.reset}`,
    '',
    `${fg256(240)} Reached Level: ${state.dungeonLevel}${colors.reset}`,
    `${fg256(240)} Survived: ${state.turn} turns${colors.reset}`,
    `${fg256(240)} Monsters Defeated: ${state.stats.monstersKilled}${colors.reset}`,
  ];

  for (const line of stats) {
    console.log('                    ' + line);
    await sleep(300);
  }

  showCursor();
}

/**
 * Title screen
 */
export async function showTitleScreen(): Promise<void> {
  clearScreen();
  hideCursor();

  console.log('\n');
  console.log(coloredTitle());
  console.log('\n\n');

  await typewriter(`${fg256(240)}          An AI Agent descends into the dungeon...${colors.reset}`, 30);
  console.log('\n');

  // Flickering "Press any key" style text
  for (let i = 0; i < 3; i++) {
    process.stdout.write(`\r${fg256(240)}          Starting game...${colors.reset}`);
    await sleep(300);
    process.stdout.write(`\r${fg256(255)}          Starting game...${colors.reset}`);
    await sleep(300);
  }

  console.log('\n');
  showCursor();
}

/**
 * Render with screen shake (for big hits)
 */
export function renderWithShake(state: GameState, messages: string[], intensity: number = 2): void {
  const frame = renderFrame(state, messages);
  const lines = frame.split('\n');
  const shaken = shakeText(lines, intensity);
  console.log(shaken.join('\n'));
}

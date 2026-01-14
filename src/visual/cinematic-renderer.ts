/**
 * Cinematic Renderer v2
 *
 * Polished rendering with clear, readable visuals.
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

// Layout constants
const VIEWPORT_WIDTH = 35;
const VIEWPORT_HEIGHT = 17;
const MAP_OFFSET_X = 3;
const MAP_OFFSET_Y = 5;
const STATUS_OFFSET_X = 42;
const STATUS_OFFSET_Y = 5;

// Visual characters for clarity
const CHARS = {
  wall: '▓',
  wallTop: '▀',
  wallBottom: '▄',
  floor: ' ',
  floorDot: '·',
  stairs: '▼',
  player: '@',
  door: '▒',
  // Frame
  frameTopLeft: '╔',
  frameTopRight: '╗',
  frameBottomLeft: '╚',
  frameBottomRight: '╝',
  frameHorizontal: '═',
  frameVertical: '║',
};

// Color palette
const PALETTE = {
  // Map elements
  wall: fg256(94),           // Brown/dark orange for stone
  wallHighlight: fg256(136), // Lighter brown for depth
  floor: fg256(239),         // Dark gray
  floorLit: fg256(250),      // Lighter near player
  stairs: fg256(226),        // Bright yellow
  stairsBg: bg256(58),       // Dark yellow bg
  explored: fg256(236),      // Very dark for fog
  unexplored: fg256(232),    // Almost black

  // Entities
  player: fg256(51),         // Bright cyan
  playerBg: bg256(23),       // Dark cyan bg

  // Monsters by threat
  monsterLow: fg256(28),     // Green
  monsterMed: fg256(214),    // Orange
  monsterHigh: fg256(196),   // Red
  monsterDeadly: fg256(201), // Magenta

  // Items
  potion: fg256(199),        // Pink
  weapon: fg256(255),        // White

  // UI
  frame: fg256(60),          // Muted blue
  frameHighlight: fg256(75), // Brighter blue
  gold: fg256(220),          // Gold

  // HP colors
  hpFull: fg256(46),         // Bright green
  hpMed: fg256(226),         // Yellow
  hpLow: fg256(196),         // Red
  hpCrit: fg256(196),        // Red + blink
};

/**
 * Get threat-based color for monster
 */
function getMonsterColor(monster: Monster, playerAttack: number): string {
  const turnsToKill = Math.ceil(monster.stats.hp / Math.max(1, playerAttack - monster.stats.defense));
  if (turnsToKill <= 1) return PALETTE.monsterLow;
  if (turnsToKill <= 2) return PALETTE.monsterMed;
  if (turnsToKill <= 4) return PALETTE.monsterHigh;
  return PALETTE.monsterDeadly;
}

/**
 * Render a viewport centered on the player
 */
export function renderViewport(state: GameState): string[] {
  const { map, player, monsters, items } = state;
  const lines: string[] = [];

  // Calculate viewport bounds centered on player
  const halfW = Math.floor(VIEWPORT_WIDTH / 2);
  const halfH = Math.floor(VIEWPORT_HEIGHT / 2);

  const startX = Math.max(0, Math.min(map.width - VIEWPORT_WIDTH, player.position.x - halfW));
  const startY = Math.max(0, Math.min(map.height - VIEWPORT_HEIGHT, player.position.y - halfH));
  const endX = Math.min(map.width, startX + VIEWPORT_WIDTH);
  const endY = Math.min(map.height, startY + VIEWPORT_HEIGHT);

  // Top frame with level indicator
  const levelText = ` LEVEL ${state.dungeonLevel} `;
  const frameTopLeft = CHARS.frameTopLeft + CHARS.frameHorizontal.repeat(3);
  const frameTopRight = CHARS.frameHorizontal.repeat(VIEWPORT_WIDTH - 7 - levelText.length) + CHARS.frameTopRight;
  lines.push(
    `${PALETTE.frame}${frameTopLeft}${colors.reset}` +
    `${PALETTE.gold}${colors.bold}${levelText}${colors.reset}` +
    `${PALETTE.frame}${frameTopRight}${colors.reset}`
  );

  // Render each row
  for (let y = startY; y < endY; y++) {
    let line = `${PALETTE.frame}${CHARS.frameVertical}${colors.reset}`;

    for (let x = startX; x < endX; x++) {
      const tile = map.tiles[y][x];

      // Check for entities at this position
      const isPlayer = player.position.x === x && player.position.y === y;
      const monster = monsters.find(m => m.position.x === x && m.position.y === y);
      const item = items.find(i => i.position?.x === x && i.position?.y === y);

      // Calculate distance from player for lighting
      const dist = Math.abs(x - player.position.x) + Math.abs(y - player.position.y);

      if (isPlayer) {
        // Player with glowing background
        line += `${PALETTE.playerBg}${PALETTE.player}${colors.bold}${CHARS.player}${colors.reset}`;
      } else if (!tile.visible && !tile.explored) {
        // Unexplored - solid dark
        line += `${PALETTE.unexplored} ${colors.reset}`;
      } else if (monster && tile.visible) {
        // Monster with threat coloring
        const mColor = getMonsterColor(monster, player.stats.attack + (player.equippedWeapon?.attackBonus || 0));
        line += `${mColor}${colors.bold}${monster.char.toUpperCase()}${colors.reset}`;
      } else if (item && tile.visible) {
        // Items pop with color
        const iColor = item.type === 'potion' ? PALETTE.potion : PALETTE.weapon;
        const iChar = item.type === 'potion' ? '!' : '/';
        line += `${iColor}${colors.bold}${iChar}${colors.reset}`;
      } else if (!tile.visible && tile.explored) {
        // Explored but not visible - dim
        line += `${PALETTE.explored}${getTileChar(tile.type, false)}${colors.reset}`;
      } else {
        // Visible tiles with lighting gradient
        const char = getTileChar(tile.type, true);

        if (tile.type === TileType.Wall) {
          // Walls with subtle variation
          const wallColor = dist < 3 ? PALETTE.wallHighlight : PALETTE.wall;
          line += `${wallColor}${char}${colors.reset}`;
        } else if (tile.type === TileType.StairsDown) {
          // Stairs really pop
          line += `${PALETTE.stairsBg}${PALETTE.stairs}${colors.bold}${char}${colors.reset}`;
        } else {
          // Floor with lighting - brighter near player
          const floorColor = dist < 2 ? PALETTE.floorLit : PALETTE.floor;
          line += `${floorColor}${char}${colors.reset}`;
        }
      }
    }

    line += `${PALETTE.frame}${CHARS.frameVertical}${colors.reset}`;
    lines.push(line);
  }

  // Bottom frame with turn counter
  const turnText = ` TURN ${state.turn} `;
  const frameBottomLeft = CHARS.frameBottomLeft + CHARS.frameHorizontal.repeat(VIEWPORT_WIDTH - turnText.length - 1);
  lines.push(
    `${PALETTE.frame}${frameBottomLeft}${colors.reset}` +
    `${fg256(240)}${turnText}${colors.reset}` +
    `${PALETTE.frame}${CHARS.frameBottomRight}${colors.reset}`
  );

  return lines;
}

function getTileChar(type: TileType, visible: boolean): string {
  switch (type) {
    case TileType.Wall: return visible ? CHARS.wall : '▒';
    case TileType.Floor: return visible ? CHARS.floorDot : ' ';
    case TileType.StairsDown: return CHARS.stairs;
    case TileType.StairsUp: return '▲';
    case TileType.Door: return CHARS.door;
    default: return ' ';
  }
}

/**
 * Render polished status panel
 */
export function renderStatusPanel(state: GameState): string[] {
  const { player, dungeonLevel, turn } = state;
  const lines: string[] = [];
  const panelWidth = 32;

  // Panel frame top
  lines.push(`${PALETTE.frameHighlight}╔${'═'.repeat(panelWidth - 2)}╗${colors.reset}`);
  lines.push(`${PALETTE.frameHighlight}║${colors.reset}  ${PALETTE.gold}${colors.bold}⚔ HERO STATUS ⚔${colors.reset}${' '.repeat(panelWidth - 20)}${PALETTE.frameHighlight}║${colors.reset}`);
  lines.push(`${PALETTE.frameHighlight}╠${'═'.repeat(panelWidth - 2)}╣${colors.reset}`);

  // HP with visual bar
  const hpPercent = player.stats.hp / player.stats.maxHp;
  const hpColor = hpPercent > 0.6 ? PALETTE.hpFull : hpPercent > 0.25 ? PALETTE.hpMed : PALETTE.hpLow;
  const hpBarWidth = 18;
  const hpFilled = Math.round(hpPercent * hpBarWidth);
  const hpBar = `${hpColor}${'█'.repeat(hpFilled)}${fg256(240)}${'░'.repeat(hpBarWidth - hpFilled)}${colors.reset}`;

  lines.push(`${PALETTE.frameHighlight}║${colors.reset}  ${fg256(196)}♥${colors.reset} HP  ${hpBar}   ${PALETTE.frameHighlight}║${colors.reset}`);
  lines.push(`${PALETTE.frameHighlight}║${colors.reset}       ${hpColor}${player.stats.hp.toString().padStart(3)}${colors.reset} / ${player.stats.maxHp}${' '.repeat(panelWidth - 20)}${PALETTE.frameHighlight}║${colors.reset}`);

  // Divider
  lines.push(`${PALETTE.frameHighlight}╟${'─'.repeat(panelWidth - 2)}╢${colors.reset}`);

  // Combat stats
  const totalAtk = player.stats.attack + (player.equippedWeapon?.attackBonus || 0);
  lines.push(`${PALETTE.frameHighlight}║${colors.reset}  ${fg256(208)}⚔ ATTACK${colors.reset}  ${fg256(255)}${totalAtk.toString().padStart(2)}${colors.reset}${' '.repeat(panelWidth - 17)}${PALETTE.frameHighlight}║${colors.reset}`);
  lines.push(`${PALETTE.frameHighlight}║${colors.reset}  ${fg256(75)}🛡 DEFENSE${colors.reset} ${fg256(255)}${player.stats.defense.toString().padStart(2)}${colors.reset}${' '.repeat(panelWidth - 17)}${PALETTE.frameHighlight}║${colors.reset}`);

  // Weapon if equipped
  if (player.equippedWeapon) {
    lines.push(`${PALETTE.frameHighlight}╟${'─'.repeat(panelWidth - 2)}╢${colors.reset}`);
    lines.push(`${PALETTE.frameHighlight}║${colors.reset}  ${fg256(255)}${colors.bold}/ ${player.equippedWeapon.name}${colors.reset}${' '.repeat(Math.max(0, panelWidth - player.equippedWeapon.name.length - 7))}${PALETTE.frameHighlight}║${colors.reset}`);
    lines.push(`${PALETTE.frameHighlight}║${colors.reset}    ${fg256(208)}+${player.equippedWeapon.attackBonus} attack bonus${colors.reset}${' '.repeat(panelWidth - 21)}${PALETTE.frameHighlight}║${colors.reset}`);
  }

  // Inventory
  lines.push(`${PALETTE.frameHighlight}╟${'─'.repeat(panelWidth - 2)}╢${colors.reset}`);
  lines.push(`${PALETTE.frameHighlight}║${colors.reset}  ${fg256(219)}${colors.bold}INVENTORY${colors.reset} ${fg256(240)}(${player.inventory.length}/10)${colors.reset}${' '.repeat(panelWidth - 21)}${PALETTE.frameHighlight}║${colors.reset}`);

  if (player.inventory.length === 0) {
    lines.push(`${PALETTE.frameHighlight}║${colors.reset}  ${fg256(240)}  (empty)${colors.reset}${' '.repeat(panelWidth - 13)}${PALETTE.frameHighlight}║${colors.reset}`);
  } else {
    for (const item of player.inventory.slice(0, 4)) {
      const icon = item.type === 'potion' ? `${PALETTE.potion}!` : `${PALETTE.weapon}/`;
      const name = item.name.length > 18 ? item.name.slice(0, 15) + '...' : item.name;
      lines.push(`${PALETTE.frameHighlight}║${colors.reset}   ${icon}${colors.reset} ${fg256(250)}${name}${colors.reset}${' '.repeat(Math.max(0, panelWidth - name.length - 8))}${PALETTE.frameHighlight}║${colors.reset}`);
    }
    if (player.inventory.length > 4) {
      lines.push(`${PALETTE.frameHighlight}║${colors.reset}   ${fg256(240)}...and ${player.inventory.length - 4} more${colors.reset}${' '.repeat(panelWidth - 19)}${PALETTE.frameHighlight}║${colors.reset}`);
    }
  }

  // Panel frame bottom
  lines.push(`${PALETTE.frameHighlight}╚${'═'.repeat(panelWidth - 2)}╝${colors.reset}`);

  return lines;
}

/**
 * Render event log with dramatic formatting
 */
export function renderEventLog(events: string[], aiThinking: string | null = null): string[] {
  const lines: string[] = [];
  const logWidth = 72;

  // Header
  lines.push(`${fg256(99)}╔${'═'.repeat(logWidth - 2)}╗${colors.reset}`);
  lines.push(`${fg256(99)}║${colors.reset}  ${fg256(141)}${colors.bold}◈ ADVENTURE LOG ◈${colors.reset}${' '.repeat(logWidth - 24)}${fg256(99)}║${colors.reset}`);
  lines.push(`${fg256(99)}╟${'─'.repeat(logWidth - 2)}╢${colors.reset}`);

  // AI thinking state (if any)
  if (aiThinking) {
    lines.push(`${fg256(99)}║${colors.reset}  ${fg256(141)}◐ ${aiThinking}${colors.reset}${' '.repeat(Math.max(0, logWidth - aiThinking.length - 7))}${fg256(99)}║${colors.reset}`);
    lines.push(`${fg256(99)}╟${'─'.repeat(logWidth - 2)}╢${colors.reset}`);
  }

  // Recent events with icons and colors
  const recentEvents = events.slice(-6);
  for (let i = 0; i < recentEvents.length; i++) {
    const event = recentEvents[i];
    const formatted = formatEvent(event);
    const opacity = 255 - (recentEvents.length - 1 - i) * 25;
    const textColor = fg256(Math.max(240, opacity));
    const paddedEvent = formatted.text.length > logWidth - 6
      ? formatted.text.slice(0, logWidth - 9) + '...'
      : formatted.text;
    const padding = Math.max(0, logWidth - paddedEvent.length - 6);
    lines.push(`${fg256(99)}║${colors.reset}  ${formatted.icon} ${textColor}${paddedEvent}${colors.reset}${' '.repeat(padding)}${fg256(99)}║${colors.reset}`);
  }

  // Fill remaining space if fewer than 6 events
  for (let i = recentEvents.length; i < 6; i++) {
    lines.push(`${fg256(99)}║${colors.reset}${' '.repeat(logWidth - 2)}${fg256(99)}║${colors.reset}`);
  }

  // Footer
  lines.push(`${fg256(99)}╚${'═'.repeat(logWidth - 2)}╝${colors.reset}`);

  return lines;
}

/**
 * Format event with icon and color
 */
function formatEvent(event: string): { icon: string; text: string } {
  // Combat events
  if (event.includes('Attacked') || event.includes('⚔')) {
    return { icon: `${fg256(208)}⚔${colors.reset}`, text: event.replace('⚔ ', '') };
  }
  if (event.includes('defeated') || event.includes('💀')) {
    return { icon: `${fg256(196)}💀${colors.reset}`, text: event.replace('💀 ', '') };
  }
  if (event.includes('damage') || event.includes('hit')) {
    return { icon: `${fg256(196)}✦${colors.reset}`, text: event };
  }

  // Item events
  if (event.includes('potion') || event.includes('Healed') || event.includes('Used')) {
    return { icon: `${fg256(199)}✦${colors.reset}`, text: event.replace('✦ ', '') };
  }
  if (event.includes('weapon') || event.includes('Equipped')) {
    return { icon: `${fg256(255)}/${colors.reset}`, text: event };
  }
  if (event.includes('picked up') || event.includes('Found')) {
    return { icon: `${fg256(226)}★${colors.reset}`, text: event };
  }

  // Movement/exploration
  if (event.includes('Descended') || event.includes('▼')) {
    return { icon: `${fg256(226)}▼${colors.reset}`, text: event.replace('▼ ', '') };
  }
  if (event.includes('moved') || event.includes('Moving')) {
    return { icon: `${fg256(51)}→${colors.reset}`, text: event };
  }

  // Game events
  if (event.includes('started') || event.includes('Begin')) {
    return { icon: `${fg256(46)}◆${colors.reset}`, text: event };
  }

  // Default
  return { icon: `${fg256(240)}▸${colors.reset}`, text: event };
}

/**
 * Render AI decision panel
 */
export function renderAIDecision(decision: string | null, reasoning: string | null = null): string[] {
  const lines: string[] = [];
  const panelWidth = 72;

  if (!decision) {
    return [];
  }

  lines.push(`${fg256(141)}╔${'═'.repeat(panelWidth - 2)}╗${colors.reset}`);
  lines.push(`${fg256(141)}║${colors.reset}  ${fg256(51)}${colors.bold}◉ AI DECISION${colors.reset}${' '.repeat(panelWidth - 18)}${fg256(141)}║${colors.reset}`);
  lines.push(`${fg256(141)}╟${'─'.repeat(panelWidth - 2)}╢${colors.reset}`);

  // Format the decision
  let displayDecision = decision;
  let decisionColor = fg256(51);
  let icon = '▸';

  if (decision.includes('move:')) {
    const dir = decision.split(':')[1];
    const arrows: Record<string, string> = { up: '↑', down: '↓', left: '←', right: '→' };
    displayDecision = `MOVE ${arrows[dir] || dir.toUpperCase()}`;
    icon = arrows[dir] || '→';
  } else if (decision === 'descend') {
    displayDecision = 'DESCEND STAIRS';
    decisionColor = fg256(226);
    icon = '▼';
  } else if (decision.includes('use_item')) {
    displayDecision = 'USE ITEM';
    decisionColor = fg256(199);
    icon = '✦';
  } else if (decision === 'wait') {
    displayDecision = 'WAIT';
    decisionColor = fg256(240);
    icon = '◆';
  } else if (decision === 'observe') {
    displayDecision = 'OBSERVING...';
    decisionColor = fg256(141);
    icon = '◎';
  }

  lines.push(`${fg256(141)}║${colors.reset}    ${decisionColor}${colors.bold}${icon} ${displayDecision}${colors.reset}${' '.repeat(Math.max(0, panelWidth - displayDecision.length - 10))}${fg256(141)}║${colors.reset}`);

  // Add reasoning if provided
  if (reasoning) {
    lines.push(`${fg256(141)}╟${'─'.repeat(panelWidth - 2)}╢${colors.reset}`);
    const reasoningLines = reasoning.split('\n').slice(0, 2);
    for (const rLine of reasoningLines) {
      const truncated = rLine.length > panelWidth - 6 ? rLine.slice(0, panelWidth - 9) + '...' : rLine;
      lines.push(`${fg256(141)}║${colors.reset}  ${fg256(240)}${truncated}${colors.reset}${' '.repeat(Math.max(0, panelWidth - truncated.length - 4))}${fg256(141)}║${colors.reset}`);
    }
  }

  lines.push(`${fg256(141)}╚${'═'.repeat(panelWidth - 2)}╝${colors.reset}`);

  return lines;
}

/**
 * Render legend showing what symbols mean
 */
export function renderLegend(): string[] {
  return [
    `${fg256(240)}╭──────────────────────────────╮${colors.reset}`,
    `${fg256(240)}│${colors.reset} ${PALETTE.player}@${colors.reset} You  ${PALETTE.wall}▓${colors.reset} Wall  ${PALETTE.stairs}▼${colors.reset} Stairs ${fg256(240)}│${colors.reset}`,
    `${fg256(240)}│${colors.reset} ${PALETTE.monsterLow}r${colors.reset} Rat  ${PALETTE.monsterMed}g${colors.reset} Goblin ${PALETTE.monsterHigh}o${colors.reset} Orc    ${fg256(240)}│${colors.reset}`,
    `${fg256(240)}│${colors.reset} ${PALETTE.potion}!${colors.reset} Potion  ${PALETTE.weapon}/${colors.reset} Weapon       ${fg256(240)}│${colors.reset}`,
    `${fg256(240)}╰──────────────────────────────╯${colors.reset}`,
  ];
}

/**
 * Full cinematic render - combines everything
 */
export function cinematicRender(
  state: GameState,
  events: string[] = [],
  aiDecision: string | null = null,
  aiThinking: string | null = null
): void {
  clearScreen();
  hideCursor();

  // Header
  console.log(`${fg256(99)}${colors.bold}╔════════════════════════════════════════════════════════════════════════════╗${colors.reset}`);
  console.log(`${fg256(99)}║${colors.reset}  ${fg256(51)}${colors.bold}⚔ ASCII DUNGEON ⚔${colors.reset}  ${fg256(240)}━━━ An AI Agent Adventure ━━━${colors.reset}                       ${fg256(99)}║${colors.reset}`);
  console.log(`${fg256(99)}${colors.bold}╚════════════════════════════════════════════════════════════════════════════╝${colors.reset}`);
  console.log('');

  // Map viewport
  const mapLines = renderViewport(state);
  const statusLines = renderStatusPanel(state);

  // Render map and status side by side
  const maxLines = Math.max(mapLines.length, statusLines.length);
  for (let i = 0; i < maxLines; i++) {
    const mapLine = mapLines[i] || '';
    const statusLine = statusLines[i] || '';
    console.log(`  ${mapLine}  ${statusLine}`);
  }

  console.log('');

  // Legend
  const legendLines = renderLegend();
  legendLines.forEach(line => console.log(`  ${line}`));

  console.log('');

  // Event log
  const logLines = renderEventLog(events, aiThinking);
  logLines.forEach(line => console.log(`  ${line}`));

  // AI decision (if any)
  if (aiDecision) {
    console.log('');
    const decisionLines = renderAIDecision(aiDecision);
    decisionLines.forEach(line => console.log(`  ${line}`));
  }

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
  // Simplified for now - just flash
  await flash(50);
}

/**
 * Monster death animation
 */
export async function animateMonsterDeath(x: number, y: number, monsterChar: string): Promise<void> {
  await sleep(100);
}

/**
 * Level transition animation
 */
export async function animateLevelTransition(fromLevel: number, toLevel: number): Promise<void> {
  clearScreen();
  hideCursor();

  console.log('\n\n\n');

  const transitionLines = LEVEL_TRANSITION.split('\n');
  for (const line of transitionLines) {
    console.log(`${fg256(99)}${line}${colors.reset}`);
    await sleep(30);
  }

  console.log('\n');
  await typewriter(`${fg256(226)}${colors.bold}          ▼ DESCENDING TO LEVEL ${toLevel} ▼${colors.reset}`, 40);
  console.log('\n');

  // Progress bar
  process.stdout.write(`          ${fg256(240)}`);
  for (let i = 0; i < 20; i++) {
    process.stdout.write('█');
    await sleep(50);
  }
  console.log(colors.reset);

  await sleep(300);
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

  const stats = [
    `${fg256(226)}━━━━━━━━━━━━━━ FINAL STATISTICS ━━━━━━━━━━━━━━${colors.reset}`,
    '',
    `  ${fg256(51)}Turns Taken:${colors.reset}     ${state.turn}`,
    `  ${fg256(196)}Monsters Slain:${colors.reset}  ${state.stats.monstersKilled}`,
    `  ${fg256(199)}Items Used:${colors.reset}      ${state.stats.itemsUsed}`,
    `  ${fg256(208)}Damage Dealt:${colors.reset}    ${state.stats.damageDealt}`,
    `  ${fg256(33)}Damage Taken:${colors.reset}    ${state.stats.damageTaken}`,
  ];

  for (const line of stats) {
    console.log('                    ' + line);
    await sleep(150);
  }

  showCursor();
}

/**
 * Death screen
 */
export async function showDeathScreen(state: GameState): Promise<void> {
  clearScreen();
  hideCursor();

  console.log(coloredDeath());
  console.log('\n');

  const stats = [
    `${fg256(160)}━━━━━━━━━━━ YOUR JOURNEY ENDS ━━━━━━━━━━━${colors.reset}`,
    '',
    `  ${fg256(240)}Reached Level:${colors.reset}     ${state.dungeonLevel}`,
    `  ${fg256(240)}Survived:${colors.reset}          ${state.turn} turns`,
    `  ${fg256(240)}Monsters Defeated:${colors.reset} ${state.stats.monstersKilled}`,
  ];

  for (const line of stats) {
    console.log('                    ' + line);
    await sleep(200);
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

  await typewriter(`${fg256(240)}          An AI Agent descends into the darkness...${colors.reset}`, 25);
  console.log('\n');

  for (let i = 0; i < 3; i++) {
    process.stdout.write(`\r${fg256(240)}          Initializing...${colors.reset}`);
    await sleep(200);
    process.stdout.write(`\r${fg256(255)}          Initializing...${colors.reset}`);
    await sleep(200);
  }

  console.log('\n');
  showCursor();
}

// Legacy exports for compatibility
export function renderFrame(state: GameState, messages: string[] = []): string {
  return renderViewport(state).join('\n');
}

export function renderStatus(state: GameState): string[] {
  return renderStatusPanel(state);
}

export function renderMessages(messages: string[]): string[] {
  return renderEventLog(messages);
}

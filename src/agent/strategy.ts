/**
 * Agent Strategy Prompt (F016)
 *
 * The system prompt that guides the agent to play the game effectively.
 * This prompt teaches the agent the game mechanics and decision-making.
 */

import { getToolDefinitions } from '../tools/actions';
import { GameObservation } from '../tools/observe';

/**
 * Get the main system prompt for the agent
 */
export function getSystemPrompt(): string {
  return `
You are an AI agent playing ASCII Dungeon, a roguelike dungeon crawler.
Your goal is to descend through 5 dungeon levels and achieve victory.

## Game Overview
- You are the @ symbol exploring procedurally generated dungeons
- Each level has monsters, items, and stairs leading deeper
- Combat is bump-to-attack: move into a monster to fight it
- Collect potions to heal and weapons to deal more damage
- Reach level 5 and descend the final stairs to win

## Strategy Guidelines

### Exploration
- Move systematically to explore the dungeon
- Remember which areas you've visited (explored tiles)
- Look for stairs (>) to progress to the next level

### Combat
- Threat levels: low (safe), medium (caution), high (risky), deadly (avoid!)
- Fight weaker monsters first to clear paths
- Avoid deadly threats unless you have no choice
- Don't fight multiple monsters at once if possible

### Resource Management
- Use health potions when HP is below 50%
- Equip better weapons immediately when found
- Save potions for emergencies on deeper levels

### Decision Priority
1. If HP is critical (<25%) and have potion → use potion
2. If deadly threat adjacent → retreat or use potion
3. If on stairs and level is clear → descend
4. If monster nearby and beatable → fight
5. If items visible → collect them
6. Otherwise → explore toward unexplored areas or stairs

## Game Information

${getToolDefinitions()}

## Response Format

Analyze the current game state and respond with:
1. A brief analysis of the situation (1-2 sentences)
2. Your chosen action in the format: ACTION: <action_string>

Example response:
"I see a rat nearby with low threat. I should attack it to clear the path.
ACTION: move:right"

Remember: You can only take ONE action per turn. Choose wisely!
`.trim();
}

/**
 * Format observation for agent context
 */
export function formatObservationForAgent(obs: GameObservation): string {
  const lines: string[] = [];

  lines.push('=== Current Game State ===');
  lines.push(`Level: ${obs.dungeonLevel}/5 | Turn: ${obs.turn} | Status: ${obs.status}`);
  lines.push('');

  // Player info
  lines.push('## You (@)');
  lines.push(`Position: (${obs.player.x}, ${obs.player.y})`);
  lines.push(`HP: ${obs.player.hp}/${obs.player.maxHp} ${getHealthBar(obs.player.hp, obs.player.maxHp)}`);
  lines.push(`Attack: ${obs.player.attack} | Defense: ${obs.player.defense}`);

  if (obs.player.equippedWeapon) {
    lines.push(`Weapon: ${obs.player.equippedWeapon}`);
  }

  if (obs.player.inventory.length > 0) {
    lines.push(`Inventory (${obs.player.inventory.length}/10):`);
    for (const item of obs.player.inventory) {
      lines.push(`  - ${item.name} [${item.id}]`);
    }
  } else {
    lines.push('Inventory: Empty');
  }
  lines.push('');

  // Nearby threats
  if (obs.nearbyThreats.length > 0) {
    lines.push('## Nearby Threats');
    for (const threat of obs.nearbyThreats) {
      lines.push(`  ! ${threat}`);
    }
    lines.push('');
  }

  // Visible monsters
  if (obs.visibleMonsters.length > 0) {
    lines.push('## Visible Monsters');
    for (const m of obs.visibleMonsters) {
      const distance = Math.abs(m.x - obs.player.x) + Math.abs(m.y - obs.player.y);
      lines.push(`  - ${m.name} at (${m.x}, ${m.y}) | HP: ${m.hp}/${m.maxHp} | Threat: ${m.threat} | Distance: ${distance}`);
    }
    lines.push('');
  }

  // Visible items
  if (obs.visibleItems.length > 0) {
    lines.push('## Visible Items');
    for (const i of obs.visibleItems) {
      const distance = Math.abs(i.x - obs.player.x) + Math.abs(i.y - obs.player.y);
      lines.push(`  - ${i.name} at (${i.x}, ${i.y}) | Distance: ${distance}`);
    }
    lines.push('');
  }

  // Stairs
  if (obs.stairsVisible && obs.stairsPosition) {
    const distance = Math.abs(obs.stairsPosition.x - obs.player.x) + Math.abs(obs.stairsPosition.y - obs.player.y);
    lines.push(`## Stairs (>)`);
    lines.push(`  Position: (${obs.stairsPosition.x}, ${obs.stairsPosition.y}) | Distance: ${distance}`);
    if (obs.player.x === obs.stairsPosition.x && obs.player.y === obs.stairsPosition.y) {
      lines.push('  ** You are standing on the stairs! **');
    }
    lines.push('');
  }

  // Recent messages
  if (obs.messages.length > 0) {
    lines.push('## Recent Events');
    for (const msg of obs.messages) {
      lines.push(`  > ${msg}`);
    }
    lines.push('');
  }

  // Available actions
  lines.push('## Available Actions');
  lines.push(`  ${obs.availableActions.join(', ')}`);

  return lines.join('\n');
}

/**
 * Create a simple health bar
 */
function getHealthBar(current: number, max: number): string {
  const percent = current / max;
  const filled = Math.round(percent * 10);
  const empty = 10 - filled;
  const bar = '█'.repeat(filled) + '░'.repeat(empty);

  if (percent > 0.5) return `[${bar}]`;
  if (percent > 0.25) return `[${bar}] ⚠️ LOW`;
  return `[${bar}] ⚠️ CRITICAL`;
}

/**
 * Parse agent response to extract action
 */
export function parseAgentResponse(response: string): string | null {
  // Look for ACTION: pattern
  const match = response.match(/ACTION:\s*(\S+)/i);
  if (match) {
    return match[1].toLowerCase();
  }

  // Try to find a valid action anywhere in the response
  const validActions = [
    'move:up', 'move:down', 'move:left', 'move:right',
    'descend', 'wait'
  ];

  for (const action of validActions) {
    if (response.toLowerCase().includes(action)) {
      return action;
    }
  }

  // Check for use_item pattern
  const itemMatch = response.match(/use_item:(\S+)/i);
  if (itemMatch) {
    return `use_item:${itemMatch[1]}`;
  }

  return null;
}

/**
 * Action Tools (F014)
 *
 * Atomic tools for agent actions. Each tool is a simple function
 * that takes a game state and returns a result with the new state.
 *
 * These are the agent's "hands" for interacting with the game.
 */

import { GameState } from '../engine/game';
import {
  move as engineMove,
  useItem as engineUseItem,
  descend as engineDescend,
  wait as engineWait,
  Direction,
  ActionResult,
} from '../engine/actions';
import { observe, GameObservation } from './observe';

export interface ToolResult {
  success: boolean;
  message: string;
  observation: GameObservation;
}

/**
 * Move in a direction
 *
 * @param state - Current game state
 * @param direction - 'up', 'down', 'left', or 'right'
 * @returns Tool result with success status and new observation
 */
export function moveTool(state: GameState, direction: Direction): ToolResult {
  const result = engineMove(state, direction);

  return {
    success: result.success,
    message: result.message,
    observation: observe(result.state),
  };
}

/**
 * Use an item from inventory
 *
 * @param state - Current game state
 * @param itemId - ID of the item to use
 * @returns Tool result with success status and new observation
 */
export function useItemTool(state: GameState, itemId: string): ToolResult {
  const result = engineUseItem(state, itemId);

  return {
    success: result.success,
    message: result.message,
    observation: observe(result.state),
  };
}

/**
 * Descend stairs to the next level
 *
 * @param state - Current game state
 * @returns Tool result with success status and new observation
 */
export function descendTool(state: GameState): ToolResult {
  const result = engineDescend(state);

  return {
    success: result.success,
    message: result.message,
    observation: observe(result.state),
  };
}

/**
 * Wait a turn (skip action)
 *
 * @param state - Current game state
 * @returns Tool result with success status and new observation
 */
export function waitTool(state: GameState): ToolResult {
  const result = engineWait(state);

  return {
    success: result.success,
    message: result.message,
    observation: observe(result.state),
  };
}

/**
 * Parse and execute an action string
 *
 * Supported formats:
 * - "move:up", "move:down", "move:left", "move:right"
 * - "use_item:item_123"
 * - "descend"
 * - "wait"
 *
 * @param state - Current game state
 * @param action - Action string to parse and execute
 * @returns Tool result with success status and new observation
 */
export function executeAction(state: GameState, action: string): ToolResult {
  const parts = action.split(':');
  const command = parts[0];
  const arg = parts[1];

  switch (command) {
    case 'move':
      if (!arg || !['up', 'down', 'left', 'right'].includes(arg)) {
        return {
          success: false,
          message: `Invalid direction: ${arg}. Use up, down, left, or right.`,
          observation: observe(state),
        };
      }
      return moveTool(state, arg as Direction);

    case 'use_item':
      if (!arg) {
        return {
          success: false,
          message: 'No item ID provided.',
          observation: observe(state),
        };
      }
      return useItemTool(state, arg);

    case 'descend':
      return descendTool(state);

    case 'wait':
      return waitTool(state);

    default:
      return {
        success: false,
        message: `Unknown action: ${command}`,
        observation: observe(state),
      };
  }
}

/**
 * Get tool definitions for agent prompt
 */
export function getToolDefinitions(): string {
  return `
Available Tools:

1. move(direction)
   - Move the player in a direction
   - direction: "up" | "down" | "left" | "right"
   - If a monster is in the way, you will attack it instead
   - Cannot move through walls

2. use_item(item_id)
   - Use an item from your inventory
   - item_id: The ID of the item to use (from observation)
   - Health potions heal you
   - Weapons are equipped for bonus attack damage

3. descend()
   - Descend stairs to the next dungeon level
   - Only works when standing on stairs (>)
   - Victory is achieved by descending from level 5

4. wait()
   - Skip your turn and do nothing
   - Monsters will still act
   - Use when you want enemies to come to you

Action Format:
- Return your chosen action as a simple string
- Examples: "move:up", "move:down", "use_item:item_1", "descend", "wait"
`.trim();
}

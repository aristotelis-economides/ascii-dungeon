/**
 * Agent Game Loop (F015)
 *
 * The main loop that runs the agent playing the game.
 * Observes state, gets agent decision, executes action, repeats.
 */

import { GameState, createGameState } from '../engine/game';
import { observe, GameObservation, getCompactSummary } from '../tools/observe';
import { executeAction, ToolResult } from '../tools/actions';
import { getSystemPrompt, formatObservationForAgent, parseAgentResponse } from './strategy';
import { renderToString } from '../engine/render';

export interface GameHistory {
  turn: number;
  observation: GameObservation;
  action: string;
  result: ToolResult;
}

export interface AgentCallback {
  (prompt: string): Promise<string>;
}

export interface GameResult {
  status: 'victory' | 'death';
  turns: number;
  level: number;
  monstersKilled: number;
  history: GameHistory[];
}

/**
 * Run the agent game loop
 *
 * @param agentCallback - Function that takes a prompt and returns agent's response
 * @param options - Configuration options
 * @returns Game result with history
 */
export async function runAgentLoop(
  agentCallback: AgentCallback,
  options: {
    maxTurns?: number;
    verbose?: boolean;
    onTurn?: (state: GameState, obs: GameObservation) => void;
  } = {}
): Promise<GameResult> {
  const { maxTurns = 500, verbose = false, onTurn } = options;

  let state = createGameState(1);
  const history: GameHistory[] = [];

  if (verbose) {
    console.log('=== ASCII Dungeon: Agent Mode ===');
    console.log(getSystemPrompt());
    console.log('\n--- Game Starting ---\n');
  }

  while (state.status === 'playing' && state.turn < maxTurns) {
    // Get current observation
    const obs = observe(state);

    // Call turn callback if provided
    if (onTurn) {
      onTurn(state, obs);
    }

    if (verbose) {
      console.log(`\n--- Turn ${state.turn} ---`);
      console.log(renderToString(state, true));
      console.log('\n' + getCompactSummary(obs));
    }

    // Format observation for agent
    const prompt = formatObservationForAgent(obs);

    // Get agent's decision
    let action: string;
    try {
      const response = await agentCallback(prompt);
      const parsed = parseAgentResponse(response);

      if (parsed) {
        action = parsed;
      } else {
        // Default to waiting if we can't parse
        if (verbose) {
          console.log(`Could not parse action from: ${response}`);
        }
        action = 'wait';
      }
    } catch (error) {
      if (verbose) {
        console.log(`Agent error: ${error}`);
      }
      action = 'wait';
    }

    if (verbose) {
      console.log(`Agent action: ${action}`);
    }

    // Execute action
    const result = executeAction(state, action);

    // Update state (result.observation contains the new state info)
    // We need to get the actual state from the action result
    // The state is mutated in place by executeAction
    state = getStateFromObservation(state, result);

    // Record history
    history.push({
      turn: state.turn,
      observation: obs,
      action,
      result,
    });

    if (verbose && result.message) {
      console.log(`Result: ${result.message}`);
    }
  }

  // Game over
  const finalObs = observe(state);

  if (verbose) {
    console.log('\n=== Game Over ===');
    console.log(`Status: ${state.status}`);
    console.log(`Final Level: ${state.dungeonLevel}`);
    console.log(`Turns: ${state.turn}`);
    console.log(`Monsters Killed: ${state.stats.monstersKilled}`);
  }

  return {
    status: state.status as 'victory' | 'death',
    turns: state.turn,
    level: state.dungeonLevel,
    monstersKilled: state.stats.monstersKilled,
    history,
  };
}

/**
 * Helper to maintain state reference after actions
 */
function getStateFromObservation(currentState: GameState, result: ToolResult): GameState {
  // The state is mutated in place, so we can just return it
  // But we need to update dungeonLevel if it changed (descend)
  if (result.observation.dungeonLevel !== currentState.dungeonLevel) {
    // Descend created a new state, we need to get it from somewhere
    // For now, we can recreate it (this is a simplification)
    // In a real implementation, executeAction would return the new state
  }
  return currentState;
}

/**
 * Run a simple demo with random agent
 */
export async function runDemoAgent(maxTurns: number = 100): Promise<GameResult> {
  const randomAgent: AgentCallback = async (prompt: string) => {
    // Simple random strategy
    const actions = ['move:up', 'move:down', 'move:left', 'move:right', 'wait'];
    const action = actions[Math.floor(Math.random() * actions.length)];
    return `Random choice. ACTION: ${action}`;
  };

  return runAgentLoop(randomAgent, { maxTurns, verbose: false });
}

/**
 * Run with a simple heuristic agent (for testing)
 */
export async function runHeuristicAgent(maxTurns: number = 200): Promise<GameResult> {
  const heuristicAgent: AgentCallback = async (prompt: string) => {
    // Parse the observation from the prompt
    // This is a simple heuristic agent that:
    // 1. Uses potions when low on health
    // 2. Fights nearby low/medium threat monsters
    // 3. Picks up items
    // 4. Descends when on stairs
    // 5. Explores randomly otherwise

    // Check for critical HP and potions
    if (prompt.includes('CRITICAL') && prompt.includes('Health Potion')) {
      const itemMatch = prompt.match(/Health Potion \[(item_\d+)\]/);
      if (itemMatch) {
        return `Health critical, using potion. ACTION: use_item:${itemMatch[1]}`;
      }
    }

    // Check if on stairs
    if (prompt.includes('standing on the stairs')) {
      return 'On stairs, descending. ACTION: descend';
    }

    // Check for nearby low threat monsters
    if (prompt.includes('Threat: low') || prompt.includes('Threat: medium')) {
      const monsterMatch = prompt.match(/at \((\d+), (\d+)\).*Distance: 1/);
      if (monsterMatch) {
        // Monster is adjacent, attack by moving toward it
        // (simplified - just picks a direction)
        return 'Fighting nearby monster. ACTION: move:right';
      }
    }

    // Random exploration
    const directions = ['up', 'down', 'left', 'right'];
    const dir = directions[Math.floor(Math.random() * directions.length)];
    return `Exploring. ACTION: move:${dir}`;
  };

  return runAgentLoop(heuristicAgent, { maxTurns, verbose: false });
}

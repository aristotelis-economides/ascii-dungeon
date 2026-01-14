/**
 * Agent Runner
 *
 * Entry point for running the AI agent to play the game.
 * Supports different agent modes: random, heuristic, or external.
 */

import { runAgentLoop, runDemoAgent, runHeuristicAgent, GameResult, AgentCallback } from './loop';
import { getSystemPrompt } from './strategy';

async function main() {
  const args = process.argv.slice(2);
  const mode = args[0] || 'heuristic';
  const maxTurns = parseInt(args[1] || '200', 10);

  console.log('=== ASCII Dungeon: Agent Mode ===');
  console.log(`Mode: ${mode}`);
  console.log(`Max Turns: ${maxTurns}`);
  console.log('');

  let result: GameResult;

  switch (mode) {
    case 'random':
      console.log('Running random agent...');
      result = await runDemoAgent(maxTurns);
      break;

    case 'heuristic':
      console.log('Running heuristic agent...');
      result = await runHeuristicAgent(maxTurns);
      break;

    case 'verbose':
      console.log('Running heuristic agent with verbose output...');
      result = await runAgentLoop(
        async (prompt) => {
          // Simple heuristic
          if (prompt.includes('standing on the stairs')) {
            return 'ACTION: descend';
          }
          const dirs = ['up', 'down', 'left', 'right'];
          return `ACTION: move:${dirs[Math.floor(Math.random() * dirs.length)]}`;
        },
        { maxTurns, verbose: true }
      );
      break;

    case 'prompt':
      // Just print the system prompt (for integration with external agents)
      console.log(getSystemPrompt());
      process.exit(0);

    default:
      console.log(`Unknown mode: ${mode}`);
      console.log('Available modes: random, heuristic, verbose, prompt');
      process.exit(1);
  }

  console.log('');
  console.log('=== Game Results ===');
  console.log(`Status: ${result.status}`);
  console.log(`Final Level: ${result.level}`);
  console.log(`Total Turns: ${result.turns}`);
  console.log(`Monsters Killed: ${result.monstersKilled}`);

  if (result.status === 'victory') {
    console.log('🎉 The agent won!');
  } else {
    console.log('💀 The agent died.');
  }
}

main().catch(console.error);

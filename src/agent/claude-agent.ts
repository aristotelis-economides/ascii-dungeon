/**
 * Real Claude Agent Implementation
 *
 * Uses the Claude Agent SDK to create an autonomous agent that plays
 * the dungeon crawler by making actual Claude API calls for decisions.
 */

import {
  query,
  tool,
  createSdkMcpServer,
} from "@anthropic-ai/claude-agent-sdk";
import { z } from "zod";
import { GameState, createGameState } from "../engine/game";
import { observe, getCompactSummary } from "../tools/observe";
import { renderToString } from "../engine/render";
import { displayGameSummary } from "../engine/statistics";
import {
  move as engineMove,
  useItem as engineUseItem,
  descend as engineDescend,
  wait as engineWait,
  Direction,
} from "../engine/actions";

/**
 * Create an MCP server with game tools that operate on a shared game state
 */
function createGameMcpServer(
  getState: () => GameState,
  setState: (s: GameState) => void
) {
  return createSdkMcpServer({
    name: "dungeon-game",
    version: "1.0.0",
    tools: [
      // Observe the current game state
      tool(
        "observe",
        "Get a detailed observation of the current game state including your position, health, nearby monsters, items, and available actions. Call this to understand your situation before acting.",
        {},
        async () => {
          const state = getState();
          const obs = observe(state);
          const summary = getCompactSummary(obs);
          const map = renderToString(state, true); // Color-free for agent

          const response = [
            `=== Turn ${state.turn} | Level ${state.dungeonLevel}/5 ===`,
            "",
            map,
            "",
            summary,
            "",
            `Status: ${state.status}`,
          ];

          if (obs.nearbyThreats.length > 0) {
            response.push(
              "",
              "THREATS:",
              ...obs.nearbyThreats.map((t) => `  - ${t}`)
            );
          }

          if (obs.visibleItems.length > 0) {
            response.push(
              "",
              "VISIBLE ITEMS:",
              ...obs.visibleItems.map(
                (i) => `  - ${i.name} at (${i.x}, ${i.y})`
              )
            );
          }

          if (obs.stairsPosition) {
            const onStairs =
              obs.player.x === obs.stairsPosition.x &&
              obs.player.y === obs.stairsPosition.y;
            response.push(
              "",
              `STAIRS: at (${obs.stairsPosition.x}, ${obs.stairsPosition.y})${
                onStairs ? " - YOU ARE HERE!" : ""
              }`
            );
          }

          response.push(
            "",
            "INVENTORY:",
            obs.player.inventory.length > 0
              ? obs.player.inventory
                  .map((i) => `  - ${i.name} [${i.id}]`)
                  .join("\n")
              : "  (empty)"
          );

          return {
            content: [
              {
                type: "text",
                text: response.join("\n"),
              },
            ],
          };
        }
      ),

      // Move in a direction (or attack if monster is there)
      tool(
        "move",
        "Move in a direction. If a monster is in that direction, you will attack it instead. Cannot move through walls.",
        {
          direction: z
            .enum(["up", "down", "left", "right"])
            .describe("Direction to move"),
        },
        async (args) => {
          const state = getState();
          const result = engineMove(state, args.direction as Direction);
          setState(result.state);

          return {
            content: [
              {
                type: "text",
                text: result.success
                  ? `${result.message} (HP: ${result.state.player.stats.hp}/${result.state.player.stats.maxHp})`
                  : `Failed: ${result.message}`,
              },
            ],
          };
        }
      ),

      // Use an item from inventory
      tool(
        "use_item",
        "Use an item from your inventory. Health potions restore HP. Weapons are equipped for bonus attack.",
        {
          item_id: z
            .string()
            .describe('The ID of the item to use (e.g., "item_1")'),
        },
        async (args) => {
          const state = getState();
          const result = engineUseItem(state, args.item_id);
          setState(result.state);

          return {
            content: [
              {
                type: "text",
                text: result.success
                  ? `${result.message} (HP: ${result.state.player.stats.hp}/${result.state.player.stats.maxHp})`
                  : `Failed: ${result.message}`,
              },
            ],
          };
        }
      ),

      // Descend stairs
      tool(
        "descend",
        "Descend the stairs to the next dungeon level. Only works when standing on stairs (>). Victory is achieved by descending from level 5.",
        {},
        async () => {
          const state = getState();
          const result = engineDescend(state);
          setState(result.state);

          return {
            content: [
              {
                type: "text",
                text: result.success
                  ? `${result.message} Now on level ${result.state.dungeonLevel}.`
                  : `Failed: ${result.message}`,
              },
            ],
          };
        }
      ),

      // Wait/skip turn
      tool(
        "wait",
        "Skip your turn and do nothing. Monsters will still act. Use to let enemies come to you.",
        {},
        async () => {
          const state = getState();
          const result = engineWait(state);
          setState(result.state);

          return {
            content: [
              {
                type: "text",
                text: `Waited. Turn ${result.state.turn}. (HP: ${result.state.player.stats.hp}/${result.state.player.stats.maxHp})`,
              },
            ],
          };
        }
      ),
    ],
  });
}

/**
 * Run the real Claude agent
 */
export async function runClaudeAgent(
  options: {
    maxTurns?: number;
    verbose?: boolean;
  } = {}
): Promise<{
  status: "victory" | "death" | "timeout";
  turns: number;
  level: number;
  monstersKilled: number;
}> {
  const { maxTurns = 200, verbose = true } = options;

  // Game state - shared between tools
  let gameState = createGameState(1);

  // Create MCP server with tools that access game state
  const gameServer = createGameMcpServer(
    () => gameState,
    (s) => {
      gameState = s;
    }
  );

  if (verbose) {
    console.log("=== ASCII Dungeon: Claude Agent Mode ===\n");
    console.log("Starting game with real Claude agent...\n");
  }

  const systemPrompt = `You are an AI agent playing ASCII Dungeon, a roguelike dungeon crawler.

## Your Goal
Descend through 5 dungeon levels and achieve victory by descending the stairs on level 5.

## Game Mechanics
- You are @ on the map. Walls are #, floors are ., stairs are >.
- Monsters: r=rat, g=goblin, o=orc, T=troll
- Items: !=potion, /=weapon
- Combat: Move into a monster to attack it. Combat is automatic.
- Moving to an item picks it up automatically.

## Strategy
1. ALWAYS call observe first to see your surroundings
2. If HP is below 50% and you have a potion, use it
3. Fight weaker monsters (rats, goblins) to clear the path
4. Avoid trolls unless necessary - they're deadly
5. Find and descend stairs to progress
6. If on stairs and area is safe, descend immediately

## Tool Usage
- observe: See the current game state (call this frequently!)
- move: Move up/down/left/right (attacks if monster is there)
- use_item: Use an inventory item by ID
- descend: Go down stairs (only when standing on them)
- wait: Skip turn

Think step by step. Call observe, analyze the situation, then act.`;

  const userPrompt = `Play the dungeon game! Start by observing, then make decisions to explore, fight monsters, collect items, and descend through all 5 levels to win. The game ends when you reach victory (descend from level 5), die (HP reaches 0), or run out of turns (${maxTurns} max).

Begin by calling observe to see the dungeon.`;

  try {
    for await (const message of query({
      prompt: userPrompt,
      options: {
        model: "claude-haiku-4-5",
        mcpServers: {
          "dungeon-game": gameServer,
        },
        allowedTools: [
          "mcp__dungeon-game__observe",
          "mcp__dungeon-game__move",
          "mcp__dungeon-game__use_item",
          "mcp__dungeon-game__descend",
          "mcp__dungeon-game__wait",
        ],
        permissionMode: "bypassPermissions",
        maxTurns: maxTurns,
        systemPrompt,
      },
    })) {
      // Handle agent messages
      if (message.type === "assistant" && message.message?.content) {
        for (const block of message.message.content) {
          if ("text" in block && verbose) {
            console.log(`[Claude] ${block.text}`);
          } else if ("name" in block && verbose) {
            console.log(`[Tool] ${block.name}`);
          }
        }
      }

      // Check for game over
      if (gameState.status !== "playing") {
        break;
      }

      // Handle result
      if (message.type === "result") {
        if (verbose) {
          console.log(`\n[Agent finished: ${message.subtype}]`);
        }
        break;
      }
    }
  } catch (error) {
    if (verbose) {
      console.error("Agent error:", error);
    }
  }

  // Game complete
  const finalStatus =
    gameState.status === "victory"
      ? "victory"
      : gameState.status === "death"
      ? "death"
      : "timeout";

  if (verbose) {
    console.log("\n" + displayGameSummary(gameState));
  }

  return {
    status: finalStatus,
    turns: gameState.turn,
    level: gameState.dungeonLevel,
    monstersKilled: gameState.stats.monstersKilled,
  };
}

/**
 * Main entry point
 */
async function main() {
  const args = process.argv.slice(2);
  const maxTurns = parseInt(args[0]) || 200;
  const verbose = args[1] !== "quiet";

  console.log(`Running Claude agent with max ${maxTurns} turns...\n`);

  const result = await runClaudeAgent({ maxTurns, verbose });

  console.log("\n=== Final Result ===");
  console.log(`Status: ${result.status}`);
  console.log(`Turns: ${result.turns}`);
  console.log(`Level Reached: ${result.level}`);
  console.log(`Monsters Killed: ${result.monstersKilled}`);

  process.exit(result.status === "victory" ? 0 : 1);
}

// Run if executed directly
if (require.main === module) {
  main().catch(console.error);
}

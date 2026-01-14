/**
 * Cinematic Claude Agent
 *
 * Runs the Claude agent with full cinematic visual effects.
 * Designed to look spectacular for video recording.
 */

import 'dotenv/config';

import {
  query,
  tool,
  createSdkMcpServer,
} from "@anthropic-ai/claude-agent-sdk";
import { z } from "zod";
import { GameState, createGameState } from "../engine/game";
import { observe, getCompactSummary } from "../tools/observe";
import { displayGameSummary } from "../engine/statistics";
import {
  move as engineMove,
  useItem as engineUseItem,
  descend as engineDescend,
  wait as engineWait,
  Direction,
} from "../engine/actions";
import {
  colors,
  fg256,
  cursor,
  clearScreen,
  hideCursor,
  showCursor,
  sleep,
  writeAt,
  typewriter,
  progressBar,
  box,
} from "./effects";
import {
  cinematicRender,
  animateCombat,
  animateMonsterDeath,
  animateLevelTransition,
  showTitleScreen,
  showVictoryScreen,
  showDeathScreen,
} from "./cinematic-renderer";

// Frame rate for smooth animation
const FRAME_DELAY = 300;

// AI thinking indicator frames (ASCII spinner)
const THINKING_FRAMES = ["|", "/", "-", "\\"];
const THINKING_MESSAGES = [
  "Analyzing dungeon...",
  "Calculating threats...",
  "Planning next move...",
  "Evaluating options...",
  "Strategizing...",
];

// Store for tracking game events
interface GameEvent {
  type: "combat" | "death" | "item" | "descend" | "move";
  data: any;
}

let pendingEvents: GameEvent[] = [];
let messageLog: string[] = [];

/**
 * Add message to log with timestamp feel
 */
function addMessage(msg: string): void {
  messageLog.push(msg);
  if (messageLog.length > 10) {
    messageLog.shift();
  }
}

// Current AI status for display
let currentAiStatus: string | null = null;

/**
 * Show AI thinking animation - now integrated into main render
 */
async function showThinking(duration: number = 800): Promise<void> {
  const message =
    THINKING_MESSAGES[Math.floor(Math.random() * THINKING_MESSAGES.length)];
  currentAiStatus = message;
  await sleep(duration);
}

/**
 * Show AI decision with dramatic reveal
 */
async function showDecision(action: string): Promise<void> {
  // Format action for display
  let displayAction = action;

  if (action.startsWith("move:")) {
    const dir = action.split(":")[1];
    const arrows: Record<string, string> = {
      up: "^",
      down: "v",
      left: "<",
      right: ">",
    };
    displayAction = `MOVE ${arrows[dir] || dir.toUpperCase()}`;
  } else if (action === "descend") {
    displayAction = "DESCEND STAIRS";
  } else if (action.startsWith("use_item:")) {
    displayAction = "USE ITEM";
  } else if (action === "wait") {
    displayAction = "WAIT";
  } else if (action === "observe") {
    displayAction = "OBSERVING...";
  }

  currentAiStatus = `>> ${displayAction}`;
  await sleep(500);
}

/**
 * Create MCP server with cinematic tools
 */
function createCinematicMcpServer(
  getState: () => GameState,
  setState: (s: GameState) => void,
  onAction: (action: string, result: any) => Promise<void>
) {
  return createSdkMcpServer({
    name: "dungeon-game",
    version: "1.0.0",
    tools: [
      tool(
        "observe",
        "Get a detailed observation of the current game state.",
        {},
        async () => {
          const state = getState();
          const obs = observe(state);
          const summary = getCompactSummary(obs);

          return {
            content: [
              {
                type: "text",
                text: [
                  `Turn ${state.turn} | Level ${state.dungeonLevel}/5`,
                  `HP: ${obs.player.hp}/${obs.player.maxHp}`,
                  `Position: (${obs.player.x}, ${obs.player.y})`,
                  "",
                  obs.nearbyThreats.length > 0
                    ? `THREATS: ${obs.nearbyThreats.join(", ")}`
                    : "No immediate threats",
                  obs.visibleItems.length > 0
                    ? `ITEMS: ${obs.visibleItems.map((i) => i.name).join(", ")}`
                    : "",
                  obs.stairsPosition
                    ? `STAIRS: (${obs.stairsPosition.x}, ${
                        obs.stairsPosition.y
                      })${
                        obs.player.x === obs.stairsPosition.x &&
                        obs.player.y === obs.stairsPosition.y
                          ? " - STANDING ON STAIRS"
                          : ""
                      }`
                    : "",
                  "",
                  `Status: ${state.status}`,
                ]
                  .filter(Boolean)
                  .join("\n"),
              },
            ],
          };
        }
      ),

      tool(
        "move",
        "Move in a direction or attack.",
        { direction: z.enum(["up", "down", "left", "right"]) },
        async (args) => {
          const state = getState();
          const oldPos = { ...state.player.position };

          // Check if there's a monster in that direction
          const dx =
            args.direction === "left" ? -1 : args.direction === "right" ? 1 : 0;
          const dy =
            args.direction === "up" ? -1 : args.direction === "down" ? 1 : 0;
          const targetX = oldPos.x + dx;
          const targetY = oldPos.y + dy;
          const targetMonster = state.monsters.find(
            (m) => m.position.x === targetX && m.position.y === targetY
          );

          const result = engineMove(state, args.direction as Direction);
          setState(result.state);

          // Track combat events
          if (targetMonster && result.success) {
            pendingEvents.push({
              type: "combat",
              data: {
                attackerX: oldPos.x,
                attackerY: oldPos.y,
                targetX,
                targetY,
                damage: Math.max(
                  1,
                  state.player.stats.attack - targetMonster.stats.defense
                ),
                isPlayerAttacking: true,
                monsterDied: !result.state.monsters.find(
                  (m) => m.id === targetMonster.id
                ),
                monsterChar: targetMonster.char,
              },
            });
            addMessage(`⚔ Attacked ${targetMonster.name}!`);

            if (!result.state.monsters.find((m) => m.id === targetMonster.id)) {
              addMessage(`💀 ${targetMonster.name} defeated!`);
            }
          }

          await onAction(`move:${args.direction}`, result);

          return {
            content: [
              {
                type: "text",
                text: result.message,
              },
            ],
          };
        }
      ),

      tool(
        "use_item",
        "Use an item from inventory.",
        { item_id: z.string() },
        async (args) => {
          const state = getState();
          const item = state.player.inventory.find(
            (i) => i.id === args.item_id
          );
          const result = engineUseItem(state, args.item_id);
          setState(result.state);

          if (item) {
            addMessage(`✦ Used ${item.name}!`);
          }

          await onAction(`use_item:${args.item_id}`, result);

          return {
            content: [
              {
                type: "text",
                text: result.message,
              },
            ],
          };
        }
      ),

      tool("descend", "Descend stairs to next level.", {}, async () => {
        const state = getState();
        const oldLevel = state.dungeonLevel;
        const result = engineDescend(state);
        setState(result.state);

        if (result.success && result.state.dungeonLevel > oldLevel) {
          pendingEvents.push({
            type: "descend",
            data: { fromLevel: oldLevel, toLevel: result.state.dungeonLevel },
          });
          addMessage(`▼ Descended to level ${result.state.dungeonLevel}!`);
        }

        await onAction("descend", result);

        return {
          content: [
            {
              type: "text",
              text: result.message,
            },
          ],
        };
      }),

      tool("wait", "Skip turn.", {}, async () => {
        const state = getState();
        const result = engineWait(state);
        setState(result.state);

        await onAction("wait", result);

        return {
          content: [
            {
              type: "text",
              text: "Waited.",
            },
          ],
        };
      }),
    ],
  });
}

/**
 * Process pending visual events
 */
async function processPendingEvents(): Promise<void> {
  for (const event of pendingEvents) {
    if (event.type === "combat") {
      await animateCombat(
        event.data.attackerX,
        event.data.attackerY,
        event.data.targetX,
        event.data.targetY,
        event.data.damage,
        event.data.isPlayerAttacking
      );

      if (event.data.monsterDied) {
        await animateMonsterDeath(
          event.data.targetX,
          event.data.targetY,
          event.data.monsterChar
        );
      }
    } else if (event.type === "descend") {
      await animateLevelTransition(event.data.fromLevel, event.data.toLevel);
    }
  }
  pendingEvents = [];
}

/**
 * Main cinematic agent runner
 */
export async function runCinematicAgent(
  options: {
    maxTurns?: number;
  } = {}
): Promise<void> {
  const { maxTurns = 200 } = options;

  // Initialize
  let gameState = createGameState(1);
  messageLog = [];
  pendingEvents = [];

  // Setup signal handlers
  process.on("SIGINT", () => {
    showCursor();
    clearScreen();
    process.exit(0);
  });

  // Show title screen
  await showTitleScreen();
  await sleep(1000);

  // Create MCP server
  const gameServer = createCinematicMcpServer(
    () => gameState,
    (s) => {
      gameState = s;
    },
    async (action: string, result: any) => {
      // Process visual events
      await processPendingEvents();

      // Clear AI status after action completes
      currentAiStatus = null;

      // Re-render
      cinematicRender(gameState, messageLog, null, null);
    }
  );

  const systemPrompt = `You are an AI agent playing ASCII Dungeon. Your goal is to descend through 5 dungeon levels and win.

STRATEGY:
1. Call observe first to see the dungeon
2. If HP < 50% and you have a potion, use it immediately
3. Kill monsters blocking your path (prefer weaker ones)
4. Find and descend stairs when safe
5. Move efficiently - don't wander aimlessly

You are being recorded. Play strategically and decisively.`;

  const userPrompt = `Play ASCII Dungeon! Observe first, then act decisively. Win by descending all 5 levels.`;

  try {
    hideCursor();

    // Initial render
    cinematicRender(gameState, messageLog, null, null);
    addMessage("Game started!");

    for await (const message of query({
      prompt: userPrompt,
      options: {
        model: "claude-haiku-4-5",
        mcpServers: { "dungeon-game": gameServer },
        allowedTools: [
          "mcp__dungeon-game__observe",
          "mcp__dungeon-game__move",
          "mcp__dungeon-game__use_item",
          "mcp__dungeon-game__descend",
          "mcp__dungeon-game__wait",
        ],
        permissionMode: "bypassPermissions",
        maxTurns,
        systemPrompt,
      },
    })) {
      // Handle AI thinking
      if (message.type === "assistant") {
        await showThinking(400);

        if (message.message?.content) {
          for (const block of message.message.content) {
            if ("name" in block) {
              // Tool being called
              let actionDisplay = block.name.replace("mcp__dungeon-game__", "");
              if (
                "input" in block &&
                typeof block.input === "object" &&
                block.input !== null
              ) {
                const input = block.input as Record<string, unknown>;
                if ("direction" in input) {
                  actionDisplay = `move:${input.direction}`;
                } else if ("item_id" in input) {
                  actionDisplay = `use_item`;
                }
              }
              await showDecision(actionDisplay);
            }
          }
        }
      }

      // Check for game over
      if (gameState.status !== "playing") {
        break;
      }

      // Update display with AI status
      cinematicRender(gameState, messageLog, null, currentAiStatus);
      await sleep(FRAME_DELAY);

      if (message.type === "result") {
        break;
      }
    }

    // Show ending screen
    if (gameState.status === "victory") {
      await showVictoryScreen(gameState);
    } else if (gameState.status === "death") {
      await showDeathScreen(gameState);
    }
  } catch (error) {
    console.error("Error:", error);
  } finally {
    showCursor();
  }
}

// Main entry point
async function main() {
  const args = process.argv.slice(2);
  const maxTurns = parseInt(args[0]) || 200;

  await runCinematicAgent({ maxTurns });
}

if (require.main === module) {
  main().catch(console.error);
}

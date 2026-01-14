# ASCII Dungeon - Agent-Played Roguelike

## Project Overview

A terminal-based dungeon crawler where a **real Claude agent** plays the game autonomously using the **Claude Agent SDK**. This project demonstrates agent-native design principles:

- **Atomic MCP Tools**: Simple primitives (observe, move, use_item, descend, wait) exposed via MCP
- **Real AI Decision-Making**: Claude makes actual decisions each turn via API calls
- **Emergent Strategy**: Agent discovers tactics based on system prompt guidelines
- **Tool Composition**: Agent combines atomic tools to achieve complex goals

## Quick Start

```bash
./init.sh              # Set up environment
npm run dev            # Run game with human controls (testing)
npm run agent          # Let Claude play the game (requires ANTHROPIC_API_KEY)
npm run agent:heuristic  # Run simple heuristic agent (no API key needed)
```

## How the Real Agent Works

The agent uses the **Claude Agent SDK** with custom MCP tools:

```
┌─────────────────────────────────────────────────────────────┐
│                 Claude Agent SDK Loop                        │
│                                                             │
│   Claude receives: system prompt + user task                │
│              ↓                                              │
│   Claude calls: observe tool → sees dungeon state           │
│              ↓                                              │
│   Claude reasons: "I see a rat nearby, low threat..."       │
│              ↓                                              │
│   Claude calls: move tool → attacks or moves                │
│              ↓                                              │
│   Repeat until: victory, death, or max turns                │
└─────────────────────────────────────────────────────────────┘
```

### MCP Tools (src/agent/claude-agent.ts)

| Tool | Description |
|------|-------------|
| `observe` | See the dungeon map, player stats, monsters, items |
| `move` | Move up/down/left/right (or attack if monster is there) |
| `use_item` | Use a potion or equip a weapon from inventory |
| `descend` | Go down stairs to the next level |
| `wait` | Skip a turn |

### Key Files

- `src/agent/claude-agent.ts` - Real Claude Agent SDK implementation
- `src/agent/run.ts` - Heuristic/demo agent (no API calls)
- `src/tools/observe.ts` - Observation formatting
- `src/engine/actions.ts` - Game action logic

## Session Workflow

This project follows the **agentic-harness** pattern for multi-session development.

### Starting a Session
```bash
head -50 sessions.md           # See recent history
cat progress.md                # Current project state
./init.sh                      # Set up environment
```

### Ending a Session
1. Ensure code compiles: `npm run typecheck`
2. Run tests: `npm test`
3. Commit changes
4. Update sessions.md and progress.md

## Code Conventions

- TypeScript with strict mode
- Functional style where practical
- All game mutations go through GameState
- MCP tools return structured content blocks

## File Structure

```
ascii-dungeon/
├── src/
│   ├── engine/           # Core game logic
│   │   ├── game.ts       # GameState management
│   │   ├── map.ts        # Procedural generation
│   │   ├── entity.ts     # Player, monsters, items
│   │   ├── actions.ts    # Movement, combat, items
│   │   ├── fov.ts        # Field of view
│   │   ├── render.ts     # ASCII rendering
│   │   └── statistics.ts # Run tracking
│   ├── agent/
│   │   ├── claude-agent.ts  # REAL Claude Agent SDK
│   │   ├── loop.ts          # Game loop abstraction
│   │   ├── strategy.ts      # System prompt
│   │   └── run.ts           # Heuristic agent
│   ├── tools/
│   │   ├── observe.ts    # Observation tool
│   │   └── actions.ts    # Action tools
│   └── index.ts          # Entry point
├── tests/                # 81 tests
├── features.json         # Feature specifications
├── progress.md           # Current project state
└── sessions.md           # Session history
```

## Testing

```bash
npm test        # Run all 81 tests
npm run typecheck  # TypeScript check
```

## Current State

All 18 features complete (100%). See `progress.md` for details.

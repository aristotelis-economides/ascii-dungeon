# ASCII Dungeon - Agent-Played Roguelike

## Project Overview

A terminal-based dungeon crawler where an **AI agent** plays the game autonomously. This project demonstrates agent-native design principles:

- **Atomic Tools**: Simple primitives (move, attack, use_item) that agent combines
- **Observation**: Agent sees game state as structured JSON
- **Autonomy**: Agent decides strategy without hand-holding
- **Emergent Behavior**: Agent discovers tactics we didn't explicitly program

## Quick Start

```bash
./init.sh              # Set up environment
npm run dev            # Run game with human controls (testing)
npm run agent          # Let the AI agent play
```

## Session Workflow

This project follows the **agentic-harness** pattern for multi-session development:

### Starting a Session
```bash
head -50 sessions.md           # See recent history
cat progress.md                # Current project state
./init.sh                      # Set up environment
cat features.json | jq '.features[] | select(.passes == false) | .id' | head -5
# Pick ONE feature to work on
```

### Ending a Session
1. Ensure code compiles without errors
2. `git add -A && git commit -m "feat: implement [feature]"`
3. Add session block to TOP of sessions.md
4. Update progress.md
5. Set `passes: true` in features.json for completed feature
6. **If more features remain and no blockers → continue to next feature**

## Code Conventions

- TypeScript with strict mode
- Functional style where practical
- All game mutations go through GameState
- Tools return `{ success: boolean, state: GameState, message: string }`

## File Structure

```
ascii-dungeon/
├── src/
│   ├── engine/       # Core game logic
│   ├── agent/        # AI player logic
│   ├── tools/        # Agent-callable actions
│   └── index.ts      # Entry point
├── tests/            # Test files
├── features.json     # Feature specifications
├── progress.md       # Current project state
├── sessions.md       # Session history
└── init.sh           # Environment setup
```

## Agent Interface Design

The agent interacts through atomic tools:

```typescript
// Observation - what the agent sees
observe(): {
  map: Tile[][];           // Visible tiles
  player: { x, y, hp, attack, inventory };
  monsters: { x, y, hp, type }[];
  items: { x, y, type }[];
  level: number;
  gameOver: boolean;
}

// Actions - what the agent can do
move(direction: 'up' | 'down' | 'left' | 'right'): ActionResult;
useItem(itemId: string): ActionResult;
descend(): ActionResult;  // Use stairs
wait(): ActionResult;     // Skip turn
```

## Testing

Each feature has tests defined in features.json. Verify by:
1. Running unit tests: `npm test`
2. E2E verification: Actually play the game and confirm behavior
3. Agent verification: Let agent play and confirm it can use the feature

## Current Focus

Check `progress.md` for current feature and `sessions.md` for recent context.

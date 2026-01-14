# ASCII Dungeon - Working Instructions

## Session Start Protocol

```bash
head -50 sessions.md           # Recent session history
cat progress.md                # Current project state
cat features.json | jq '.features[] | select(.passes == false) | .id' | head -5
git log --oneline -10          # Recent commits
./init.sh                      # Set up environment
npm run typecheck              # Verify nothing broken
```

## Session End Protocol

1. Ensure code compiles: `npm run typecheck`
2. Run tests: `npm test`
3. Commit with descriptive message
4. Add new session block to TOP of sessions.md
5. Update progress.md to reflect current state
6. Set `passes: true` in features.json for completed features

## Commands

```bash
npm run typecheck     # TypeScript check
npm test              # Run all 81 tests
npm run dev           # Human-playable game (testing)
npm run play          # Watch Claude play (needs .env with ANTHROPIC_API_KEY)
npm run agent:heuristic  # Heuristic agent (no API key needed)
```

## Environment

API key is loaded from `.env` file (not exported):
```bash
cp .env.example .env
# Add your ANTHROPIC_API_KEY to .env
```

## Key Files

| File | Purpose |
|------|---------|
| `src/visual/cinematic-renderer.ts` | Main visual rendering for cinematic mode |
| `src/visual/cinematic-agent.ts` | Agent loop with visual effects |
| `src/agent/claude-agent.ts` | Real Claude Agent SDK implementation |
| `src/engine/actions.ts` | Game action logic (move, combat, items) |
| `src/engine/game.ts` | GameState management |
| `src/tools/observe.ts` | Observation tool for agent |

## Code Conventions

- TypeScript strict mode
- Functional style where practical
- All game mutations go through GameState
- MCP tools return structured content blocks
- Box-drawing characters (`╔═╗║╚╝`) are single-width, safe to use
- Emojis are double-width in terminal, avoid in fixed-width layouts

## Known Issues

- Terminal character width: emojis like `🛡` take 2 columns but count as 1 in JS string.length
- Use single-width Unicode symbols (`⚔☠✦★▼→◆▸`) or text labels instead

## State Files

- `sessions.md` - Chronological session log (newest first)
- `progress.md` - Living snapshot of project state
- `features.json` - Structured feature list with pass/fail status

## Auto-Continue

After completing a task:
1. Verify (typecheck, tests)
2. Commit
3. Update state files
4. If incomplete features remain AND no blockers → continue to next
5. Only stop when: all done, blocked, or need clarification

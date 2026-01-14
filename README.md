# ASCII Dungeon

![alt text](<logo.png>)

**A roguelike where Claude plays itself.**

Built with the [Claude Agent SDK](https://github.com/anthropics/claude-agent-sdk) to demonstrate the effectiveness of the [agentic-harness]() skill. I asked Claude Code to read the skill and come up with a project that best exemplifies the principles outlines in the skill. Claude proceeded to one-shot the entire thing, without any intervention from me at all apart from permission approvals.

Then we had some back and forth for polishing and nits.

When you run the game, Claude plays the game itself. Like Claude said, "No scripted behaviors. No hardcoded strategies. Just an AI making real decisions every turn."

## Screenshot

![alt text](<gameplay-screenshot.png>)

## How It Works

Claude gets 5 atomic tools. That's it.

| Tool | What it does |
|------|-------------|
| `observe` | See the dungeon |
| `move` | Go somewhere (or attack) |
| `use_item` | Drink potion, equip weapon |
| `descend` | Take the stairs down |
| `wait` | Skip turn |

Everything else—strategy, threat assessment, when to heal, when to run—emerges from the model reasoning about the game state.

```
┌──────────────────────────────────────────────────────────────────┐
│                                                                  │
│   Claude receives: "You see a goblin blocking the stairs..."     │
│                              ↓                                   │
│   Claude thinks: "HP is 35/50, I have a potion, goblin is        │
│                   medium threat. I should fight."                │
│                              ↓                                   │
│   Claude calls: move("right") → attacks goblin                   │
│                              ↓                                   │
│   Repeat until: victory or death                                 │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
```

## Run It

```bash
# Setup
git clone https://github.com/anthropics/ascii-dungeon
cd ascii-dungeon
npm install

# Add your API key
cp .env.example .env
# Edit .env and add your ANTHROPIC_API_KEY

# Watch Claude play
npm run play

# Play it yourself
npm run dev
```

## Agent-Native Design

This isn't a game with an AI bolted on. It's built from the ground up for agent play:

- **Atomic tools** — Simple primitives, not god-mode functions
- **Structured observations** — JSON state the model can reason about
- **No hints** — Agent figures out strategy from the system prompt alone
- **Real decisions** — Every move is an API call, not a lookup table

## The Stack

- TypeScript
- [Claude Agent SDK](https://github.com/anthropics/claude-agent-sdk) for the agent loop
- MCP tools for game actions
- 81 tests across 18 features

---

*Built to demonstrate what agent-native design looks like in practice.*

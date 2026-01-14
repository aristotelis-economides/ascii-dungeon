import { createGameState } from '../src/engine/game';
import { observe, getCompactSummary } from '../src/tools/observe';
import { executeAction, getToolDefinitions } from '../src/tools/actions';
import { getSystemPrompt, formatObservationForAgent, parseAgentResponse } from '../src/agent/strategy';

describe('Observation Tool (F013)', () => {
  test('returns visible map tiles', () => {
    const state = createGameState(1);
    const obs = observe(state);

    expect(obs.visibleTiles.length).toBeGreaterThan(0);

    // All visible tiles should have coordinates and types
    for (const tile of obs.visibleTiles.slice(0, 10)) { // Check first 10
      expect(typeof tile.x).toBe('number');
      expect(typeof tile.y).toBe('number');
      expect(['wall', 'floor', 'stairs_down', 'stairs_up', 'door', 'unknown']).toContain(tile.type);
    }
  });

  test('returns player stats and inventory', () => {
    const state = createGameState(1);
    const obs = observe(state);

    expect(obs.player).toBeDefined();
    expect(obs.player.hp).toBeGreaterThan(0);
    expect(obs.player.maxHp).toBeGreaterThan(0);
    expect(obs.player.attack).toBeGreaterThan(0);
    expect(Array.isArray(obs.player.inventory)).toBe(true);
  });

  test('returns visible monsters and items', () => {
    const state = createGameState(1);
    const obs = observe(state);

    expect(Array.isArray(obs.visibleMonsters)).toBe(true);
    expect(Array.isArray(obs.visibleItems)).toBe(true);

    for (const monster of obs.visibleMonsters) {
      expect(monster.id).toBeDefined();
      expect(monster.type).toBeDefined();
      expect(['low', 'medium', 'high', 'deadly']).toContain(monster.threat);
    }
  });

  test('output is structured JSON', () => {
    const state = createGameState(1);
    const obs = observe(state);

    expect(() => JSON.stringify(obs)).not.toThrow();
    expect(obs.dungeonLevel).toBeDefined();
    expect(obs.turn).toBeDefined();
    expect(obs.status).toBeDefined();
    expect(obs.availableActions).toBeDefined();
  });

  test('getCompactSummary returns readable string', () => {
    const state = createGameState(1);
    const obs = observe(state);
    const summary = getCompactSummary(obs);

    expect(typeof summary).toBe('string');
    expect(summary).toContain('HP:');
    expect(summary).toContain('Level');
  });
});

describe('Action Tools (F014)', () => {
  test('move(direction) tool works', () => {
    const state = createGameState(1);
    state.monsters = [];

    const result = executeAction(state, 'move:down');

    expect(typeof result.success).toBe('boolean');
    expect(typeof result.message).toBe('string');
    expect(result.observation).toBeDefined();
  });

  test('use_item(item_id) tool works', () => {
    const state = createGameState(1);
    state.monsters = [];
    state.player.stats.hp = 10;

    const { createHealthPotion } = require('../src/engine/entity');
    const potion = createHealthPotion({ x: 0, y: 0 });
    potion.position = null;
    state.player.inventory.push(potion);

    const result = executeAction(state, `use_item:${potion.id}`);

    expect(result.success).toBe(true);
  });

  test('descend() tool works on stairs', () => {
    const state = createGameState(1);
    state.monsters = [];

    const { TileType } = require('../src/engine/map');
    for (let y = 0; y < state.map.height; y++) {
      for (let x = 0; x < state.map.width; x++) {
        if (state.map.tiles[y][x].type === TileType.StairsDown) {
          state.player.position = { x, y };
          break;
        }
      }
    }

    const result = executeAction(state, 'descend');

    expect(result.success).toBe(true);
  });

  test('actions return result and new state', () => {
    const state = createGameState(1);
    state.monsters = [];

    const result = executeAction(state, 'wait');

    expect(result).toHaveProperty('success');
    expect(result).toHaveProperty('message');
    expect(result).toHaveProperty('observation');
  });

  test('getToolDefinitions returns documentation', () => {
    const docs = getToolDefinitions();

    expect(docs).toContain('move');
    expect(docs).toContain('use_item');
    expect(docs).toContain('descend');
    expect(docs).toContain('wait');
  });
});

describe('Agent Game Loop (F015)', () => {
  test('observation can be formatted for agent', () => {
    const state = createGameState(1);
    const obs = observe(state);
    const formatted = formatObservationForAgent(obs);

    expect(formatted).toContain('Current Game State');
    expect(formatted).toContain('HP:');
    expect(formatted).toContain('Available Actions');
  });

  test('actions can be executed in sequence', () => {
    const state = createGameState(1);
    state.monsters = [];

    // Execute a few actions
    let result = executeAction(state, 'wait');
    expect(result.success).toBe(true);

    result = executeAction(state, 'move:down');
    // May or may not succeed depending on map
    expect(result.observation).toBeDefined();
  });
});

describe('Agent Strategy Prompt (F016)', () => {
  test('system prompt contains game rules', () => {
    const prompt = getSystemPrompt();

    expect(prompt).toContain('ASCII Dungeon');
    expect(prompt).toContain('victory');
  });

  test('parseAgentResponse extracts action', () => {
    expect(parseAgentResponse('I will move up. ACTION: move:up')).toBe('move:up');
    expect(parseAgentResponse('ACTION: descend')).toBe('descend');
    expect(parseAgentResponse('Using potion. ACTION: use_item:item_1')).toBe('use_item:item_1');
  });

  test('parseAgentResponse handles various formats', () => {
    expect(parseAgentResponse('move:down is my choice')).toBe('move:down');
    expect(parseAgentResponse('let me wait here')).toBe('wait');
  });
});

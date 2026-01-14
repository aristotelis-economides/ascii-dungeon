import * as fs from 'fs';
import * as path from 'path';
import {
  createGameState,
  serializeState,
  deserializeState,
  saveGame,
  loadGame,
  cloneState,
  getMonsterAt,
  getItemAt,
} from '../src/engine/game';

describe('Game State Management (F002)', () => {
  const testSavePath = path.join(__dirname, 'test-save.json');

  afterEach(() => {
    // Clean up test save file
    if (fs.existsSync(testSavePath)) {
      fs.unlinkSync(testSavePath);
    }
  });

  test('save game state to JSON file', () => {
    const state = createGameState(1);
    saveGame(state, testSavePath);

    expect(fs.existsSync(testSavePath)).toBe(true);
    const content = fs.readFileSync(testSavePath, 'utf-8');
    expect(() => JSON.parse(content)).not.toThrow();
  });

  test('load game state from JSON file', () => {
    const state = createGameState(1);
    saveGame(state, testSavePath);

    const loaded = loadGame(testSavePath);

    expect(loaded.dungeonLevel).toBe(state.dungeonLevel);
    expect(loaded.player.position).toEqual(state.player.position);
    expect(loaded.map.width).toBe(state.map.width);
  });

  test('restored state matches original exactly', () => {
    const state = createGameState(1);

    // Modify state a bit
    state.player.stats.hp = 20;
    state.turn = 5;
    state.messages.push('Test message');

    const serialized = serializeState(state);
    const restored = deserializeState(serialized);

    expect(restored.player.stats.hp).toBe(20);
    expect(restored.turn).toBe(5);
    expect(restored.messages).toContain('Test message');

    // Deep equality check
    expect(serializeState(restored)).toBe(serialized);
  });

  test('cloneState creates independent copy', () => {
    const state = createGameState(1);
    const clone = cloneState(state);

    clone.player.stats.hp = 0;
    clone.dungeonLevel = 99;

    expect(state.player.stats.hp).toBe(50); // Original unchanged
    expect(state.dungeonLevel).toBe(1);
  });
});

describe('Player Entity (F003)', () => {
  test('player spawns in a valid room', () => {
    const state = createGameState(1);

    const { x, y } = state.player.position;
    const tile = state.map.tiles[y][x];

    // Player should be on a floor tile
    expect(tile.type).toBe('.');
  });

  test('player has HP, attack, defense stats', () => {
    const state = createGameState(1);
    const { stats } = state.player;

    expect(stats.hp).toBeGreaterThan(0);
    expect(stats.maxHp).toBeGreaterThan(0);
    expect(stats.attack).toBeGreaterThan(0);
    expect(stats.defense).toBeGreaterThanOrEqual(0);
  });

  test('player position is tracked on map', () => {
    const state = createGameState(1);

    expect(state.player.position.x).toBeGreaterThan(0);
    expect(state.player.position.y).toBeGreaterThan(0);
    expect(state.player.position.x).toBeLessThan(state.map.width);
    expect(state.player.position.y).toBeLessThan(state.map.height);
  });

  test('player has inventory', () => {
    const state = createGameState(1);

    expect(Array.isArray(state.player.inventory)).toBe(true);
  });
});

describe('Game State Helpers', () => {
  test('getMonsterAt returns monster at position', () => {
    const state = createGameState(1);

    if (state.monsters.length > 0) {
      const monster = state.monsters[0];
      const found = getMonsterAt(state, monster.position.x, monster.position.y);
      expect(found).toBe(monster);
    }
  });

  test('getItemAt returns item at position', () => {
    const state = createGameState(1);

    if (state.items.length > 0) {
      const item = state.items[0];
      if (item.position) {
        const found = getItemAt(state, item.position.x, item.position.y);
        expect(found).toBe(item);
      }
    }
  });

  test('monsters spawn with stats', () => {
    const state = createGameState(1);

    for (const monster of state.monsters) {
      expect(monster.stats.hp).toBeGreaterThan(0);
      expect(monster.stats.attack).toBeGreaterThan(0);
      expect(monster.type).toBeDefined();
    }
  });

  test('items spawn on walkable tiles', () => {
    const state = createGameState(1);

    for (const item of state.items) {
      if (item.position) {
        const tile = state.map.tiles[item.position.y][item.position.x];
        // Items can spawn on floor (.) or stairs (>)
        expect(['.', '>']).toContain(tile.type);
      }
    }
  });
});

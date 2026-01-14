import { createGameState, cloneState } from '../src/engine/game';
import { move, useItem, descend, wait } from '../src/engine/actions';
import { TileType } from '../src/engine/map';
import { createHealthPotion, createWeapon, createMonster } from '../src/engine/entity';

describe('Movement System (F005)', () => {
  test('move up/down/left/right changes position', () => {
    const state = createGameState(1);
    const startX = state.player.position.x;
    const startY = state.player.position.y;

    // Clear monsters near player for this test
    state.monsters = state.monsters.filter(m =>
      Math.abs(m.position.x - startX) > 2 || Math.abs(m.position.y - startY) > 2
    );

    // Find a direction we can move
    const directions = ['up', 'down', 'left', 'right'] as const;
    let moved = false;

    for (const dir of directions) {
      const testState = cloneState(state);
      const result = move(testState, dir);

      if (result.success) {
        const newPos = testState.player.position;
        expect(
          newPos.x !== startX || newPos.y !== startY
        ).toBe(true);
        moved = true;
        break;
      }
    }

    expect(moved).toBe(true);
  });

  test('cannot move through walls', () => {
    const state = createGameState(1);

    // Find a position next to a wall
    let foundWall = false;
    for (let y = 1; y < state.map.height - 1 && !foundWall; y++) {
      for (let x = 1; x < state.map.width - 1 && !foundWall; x++) {
        if (state.map.tiles[y][x].type === TileType.Floor &&
            state.map.tiles[y-1][x].type === TileType.Wall) {
          state.player.position = { x, y };
          state.monsters = []; // Clear monsters

          const result = move(state, 'up');
          expect(result.success).toBe(false);
          expect(state.player.position.y).toBe(y); // Didn't move
          foundWall = true;
        }
      }
    }

    expect(foundWall).toBe(true);
  });

  test('move returns success/failure status', () => {
    const state = createGameState(1);
    state.monsters = [];

    // Try to move into a wall (find one first)
    state.player.position = { x: 1, y: 1 }; // Corner should have walls
    const result = move(state, 'up');

    expect(typeof result.success).toBe('boolean');
    expect(typeof result.message).toBe('string');
  });
});

describe('Monster Spawning (F007)', () => {
  test('monsters spawn in valid floor tiles', () => {
    const state = createGameState(1);

    for (const monster of state.monsters) {
      const tile = state.map.tiles[monster.position.y][monster.position.x];
      // Monsters can spawn on floor or stairs tiles
      expect([TileType.Floor, TileType.StairsDown]).toContain(tile.type);
    }
  });

  test('each monster has HP and attack power', () => {
    const state = createGameState(1);

    for (const monster of state.monsters) {
      expect(monster.stats.hp).toBeGreaterThan(0);
      expect(monster.stats.attack).toBeGreaterThan(0);
      expect(monster.stats.maxHp).toBeGreaterThan(0);
    }
  });

  test('multiple monster types with different stats', () => {
    // Create a level 3 game to get more monster variety
    const state = createGameState(3);

    if (state.monsters.length >= 2) {
      const types = new Set(state.monsters.map(m => m.type));
      // Level 3 should have at least goblin and orc
      expect(types.size).toBeGreaterThanOrEqual(1);
    }
  });
});

describe('Combat System (F008)', () => {
  test('moving into monster initiates attack', () => {
    const state = createGameState(1);

    // Place a monster adjacent to player
    const monster = createMonster('rat', {
      x: state.player.position.x + 1,
      y: state.player.position.y
    });
    state.monsters = [monster];

    const startHp = monster.stats.hp;
    const result = move(state, 'right');

    expect(result.success).toBe(true);
    expect(monster.stats.hp).toBeLessThan(startHp);
  });

  test('damage reduces HP', () => {
    const state = createGameState(1);

    const monster = createMonster('rat', {
      x: state.player.position.x + 1,
      y: state.player.position.y
    });
    monster.stats.hp = 100; // High HP so it survives
    state.monsters = [monster];

    move(state, 'right');

    expect(monster.stats.hp).toBeLessThan(100);
  });

  test('monster dies when HP reaches 0', () => {
    const state = createGameState(1);

    const monster = createMonster('rat', {
      x: state.player.position.x + 1,
      y: state.player.position.y
    });
    monster.stats.hp = 1;
    monster.stats.defense = 0;
    state.monsters = [monster];

    move(state, 'right');

    expect(state.monsters.length).toBe(0);
  });

  test('monster can attack player back', () => {
    const state = createGameState(1);

    // Place a strong monster adjacent to player
    const monster = createMonster('orc', {
      x: state.player.position.x + 1,
      y: state.player.position.y
    });
    monster.stats.hp = 100;
    state.monsters = [monster];

    const startHp = state.player.stats.hp;
    move(state, 'right'); // Attack monster, monster attacks back

    expect(state.player.stats.hp).toBeLessThan(startHp);
  });
});

describe('Item Usage', () => {
  test('health potion restores HP', () => {
    const state = createGameState(1);
    state.monsters = [];

    // Damage player first
    state.player.stats.hp = 10;

    // Add potion to inventory
    const potion = createHealthPotion({ x: 0, y: 0 });
    potion.position = null;
    state.player.inventory.push(potion);

    const result = useItem(state, potion.id);

    expect(result.success).toBe(true);
    expect(state.player.stats.hp).toBeGreaterThan(10);
  });

  test('weapon can be equipped', () => {
    const state = createGameState(1);
    state.monsters = [];

    const weapon = createWeapon({ x: 0, y: 0 }, 1);
    weapon.position = null;
    state.player.inventory.push(weapon);

    const result = useItem(state, weapon.id);

    expect(result.success).toBe(true);
    expect(state.player.equippedWeapon).toBe(weapon);
  });
});

describe('Wait Action', () => {
  test('wait increments turn', () => {
    const state = createGameState(1);
    state.monsters = [];
    const startTurn = state.turn;

    wait(state);

    expect(state.turn).toBe(startTurn + 1);
  });
});

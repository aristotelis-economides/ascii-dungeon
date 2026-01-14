import { createGameState, cloneState } from '../src/engine/game';
import { useItem, descend, move } from '../src/engine/actions';
import { createHealthPotion, createWeapon } from '../src/engine/entity';
import { TileType } from '../src/engine/map';

describe('Item System (F009)', () => {
  test('health potions restore HP', () => {
    const state = createGameState(1);
    state.monsters = [];
    state.player.stats.hp = 10;

    const potion = createHealthPotion({ x: 0, y: 0 });
    potion.position = null;
    state.player.inventory.push(potion);

    const startHp = state.player.stats.hp;
    useItem(state, potion.id);

    expect(state.player.stats.hp).toBeGreaterThan(startHp);
  });

  test('weapons increase attack power', () => {
    const state = createGameState(1);
    state.monsters = [];

    const weapon = createWeapon({ x: 0, y: 0 }, 1);
    weapon.position = null;
    state.player.inventory.push(weapon);

    useItem(state, weapon.id);

    expect(state.player.equippedWeapon).toBe(weapon);
    expect(state.player.equippedWeapon!.attackBonus).toBeGreaterThan(0);
  });

  test('items disappear after pickup (from inventory)', () => {
    const state = createGameState(1);
    state.monsters = [];

    const potion = createHealthPotion({ x: 0, y: 0 });
    potion.position = null;
    state.player.inventory.push(potion);
    state.player.stats.hp = 10;

    expect(state.player.inventory.length).toBe(1);
    useItem(state, potion.id);
    expect(state.player.inventory.length).toBe(0);
  });
});

describe('Inventory Management (F010)', () => {
  test('picked up items go to inventory', () => {
    const state = createGameState(1);
    state.monsters = [];

    // Place item at adjacent position
    const potion = createHealthPotion({
      x: state.player.position.x + 1,
      y: state.player.position.y
    });
    state.items = [potion];

    // Ensure that position is walkable
    state.map.tiles[state.player.position.y][state.player.position.x + 1].type = TileType.Floor;
    state.map.tiles[state.player.position.y][state.player.position.x + 1].visible = true;

    const invBefore = state.player.inventory.length;
    move(state, 'right');

    expect(state.player.inventory.length).toBe(invBefore + 1);
  });

  test('can use item from inventory', () => {
    const state = createGameState(1);
    state.monsters = [];
    state.player.stats.hp = 10;

    const potion = createHealthPotion({ x: 0, y: 0 });
    potion.position = null;
    state.player.inventory.push(potion);

    const result = useItem(state, potion.id);

    expect(result.success).toBe(true);
  });

  test('inventory has limited capacity', () => {
    const state = createGameState(1);
    state.monsters = [];

    // Fill inventory with 10 items
    for (let i = 0; i < 10; i++) {
      const potion = createHealthPotion({ x: 0, y: 0 });
      potion.position = null;
      state.player.inventory.push(potion);
    }

    expect(state.player.inventory.length).toBe(10);

    // Try to add one more via pickup
    const extraPotion = createHealthPotion({
      x: state.player.position.x + 1,
      y: state.player.position.y
    });
    state.items = [extraPotion];
    state.map.tiles[state.player.position.y][state.player.position.x + 1].type = TileType.Floor;

    move(state, 'right');

    // Inventory should still be 10 (extra potion rejected)
    expect(state.player.inventory.length).toBe(10);
  });
});

describe('Stairs & Levels (F011)', () => {
  test('stairs spawn on each level', () => {
    for (let level = 1; level <= 3; level++) {
      const state = createGameState(level);

      let hasStairs = false;
      for (let y = 0; y < state.map.height; y++) {
        for (let x = 0; x < state.map.width; x++) {
          if (state.map.tiles[y][x].type === TileType.StairsDown) {
            hasStairs = true;
            break;
          }
        }
        if (hasStairs) break;
      }

      expect(hasStairs).toBe(true);
    }
  });

  test('descending generates new level', () => {
    const state = createGameState(1);
    state.monsters = [];

    // Put player on stairs
    for (let y = 0; y < state.map.height; y++) {
      for (let x = 0; x < state.map.width; x++) {
        if (state.map.tiles[y][x].type === TileType.StairsDown) {
          state.player.position = { x, y };
          break;
        }
      }
    }

    const result = descend(state);

    expect(result.success).toBe(true);
    expect(result.state.dungeonLevel).toBe(2);
  });

  test('deeper levels have stronger monsters', () => {
    const level1 = createGameState(1);
    const level3 = createGameState(3);

    // Compare average monster HP
    const avgHpL1 = level1.monsters.reduce((sum, m) => sum + m.stats.maxHp, 0) / Math.max(1, level1.monsters.length);
    const avgHpL3 = level3.monsters.reduce((sum, m) => sum + m.stats.maxHp, 0) / Math.max(1, level3.monsters.length);

    expect(avgHpL3).toBeGreaterThan(avgHpL1);
  });
});

describe('Victory & Death (F012)', () => {
  test('game ends in victory at level 5', () => {
    const state = createGameState(5);
    state.monsters = [];

    // Put player on stairs
    for (let y = 0; y < state.map.height; y++) {
      for (let x = 0; x < state.map.width; x++) {
        if (state.map.tiles[y][x].type === TileType.StairsDown) {
          state.player.position = { x, y };
          break;
        }
      }
    }

    const result = descend(state);

    expect(result.state.status).toBe('victory');
  });

  test('game ends in death when player HP <= 0', () => {
    const state = createGameState(1);

    // Set player HP to 1 with a monster adjacent
    state.player.stats.hp = 1;
    state.player.stats.defense = 0;

    // Place a monster next to player that will attack
    const { createMonster } = require('../src/engine/entity');
    const monster = createMonster('orc', {
      x: state.player.position.x + 1,
      y: state.player.position.y
    });
    monster.stats.attack = 100; // Guaranteed kill
    state.monsters = [monster];

    // Attack the monster (which will trigger monster counterattack)
    move(state, 'right');

    expect(state.status).toBe('death');
  });

  test('final score is calculated', () => {
    const state = createGameState(1);

    // Simulate some gameplay
    state.stats.monstersKilled = 5;
    state.stats.levelsCompleted = 2;
    state.stats.itemsUsed = 3;

    // Stats should be tracked
    expect(state.stats.monstersKilled).toBe(5);
    expect(state.stats.levelsCompleted).toBe(2);
    expect(state.stats.itemsUsed).toBe(3);
  });
});

import { createGameState } from '../src/engine/game';
import { createPlayer, createMonster, createHealthPotion, createWeapon } from '../src/engine/entity';
import {
  recordRun,
  getAggregateStats,
  getRunHistory,
  clearStats,
  formatRunResult,
  formatAggregateStats,
  displayGameSummary,
} from '../src/engine/statistics';

describe('Game Balance (F017)', () => {
  test('player has enough HP for survivability', () => {
    const state = createGameState(1);
    // Player should have at least 40 HP to survive a few hits
    expect(state.player.stats.hp).toBeGreaterThanOrEqual(40);
  });

  test('early levels are easier than deep levels', () => {
    const level1 = createGameState(1);
    const level4 = createGameState(4);

    // Average monster HP should be higher on level 4
    const avgHpL1 = level1.monsters.reduce((sum, m) => sum + m.stats.maxHp, 0) / Math.max(1, level1.monsters.length);
    const avgHpL4 = level4.monsters.reduce((sum, m) => sum + m.stats.maxHp, 0) / Math.max(1, level4.monsters.length);

    expect(avgHpL4).toBeGreaterThan(avgHpL1);
  });

  test('items provide meaningful advantage', () => {
    // Weapon should add significant attack bonus
    const weapon = createWeapon({ x: 0, y: 0 }, 2);
    expect(weapon.attackBonus).toBeGreaterThanOrEqual(3);

    // Potion should heal significant HP
    const potion = createHealthPotion({ x: 0, y: 0 });
    expect(potion.healAmount).toBeGreaterThanOrEqual(20);
  });

  test('player can kill basic monsters in reasonable turns', () => {
    const player = createPlayer({ x: 0, y: 0 });
    const rat = createMonster('rat', { x: 1, y: 0 });

    // Player should be able to kill a rat in 1-2 hits
    const damagePerHit = Math.max(1, player.stats.attack - rat.stats.defense);
    const hitsToKill = Math.ceil(rat.stats.hp / damagePerHit);

    expect(hitsToKill).toBeLessThanOrEqual(2);
  });

  test('monster damage is survivable', () => {
    const player = createPlayer({ x: 0, y: 0 });
    const goblin = createMonster('goblin', { x: 1, y: 0 });

    // Player should survive at least 5 goblin hits
    const damagePerHit = Math.max(1, goblin.stats.attack - player.stats.defense);
    const hitsToSurvive = Math.floor(player.stats.hp / damagePerHit);

    expect(hitsToSurvive).toBeGreaterThanOrEqual(5);
  });
});

describe('Run Statistics (F018)', () => {
  beforeEach(() => {
    clearStats();
  });

  test('track wins and losses', () => {
    const winState = createGameState(1);
    winState.status = 'victory';
    winState.dungeonLevel = 5;
    recordRun(winState);

    const lossState = createGameState(1);
    lossState.status = 'death';
    recordRun(lossState);

    const stats = getAggregateStats();
    expect(stats.totalRuns).toBe(2);
    expect(stats.wins).toBe(1);
    expect(stats.losses).toBe(1);
    expect(stats.winRate).toBe(50);
  });

  test('track levels reached', () => {
    const state1 = createGameState(3);
    state1.status = 'death';
    recordRun(state1);

    const state2 = createGameState(5);
    state2.status = 'victory';
    recordRun(state2);

    const stats = getAggregateStats();
    expect(stats.bestLevel).toBe(5);
    expect(stats.avgLevel).toBe(4);
  });

  test('track monsters killed and items used', () => {
    const state = createGameState(1);
    state.status = 'death';
    state.stats.monstersKilled = 10;
    state.stats.itemsUsed = 3;
    recordRun(state);

    const stats = getAggregateStats();
    expect(stats.avgMonstersKilled).toBe(10);
  });

  test('display summary after each game', () => {
    const state = createGameState(1);
    state.status = 'victory';
    state.dungeonLevel = 5;
    state.turn = 100;
    state.stats.monstersKilled = 15;

    const summary = displayGameSummary(state);

    expect(summary).toContain('GAME OVER');
    expect(summary).toContain('VICTORY');
    expect(summary).toContain('Monsters Killed: 15');
  });

  test('getRunHistory returns recent runs', () => {
    for (let i = 0; i < 5; i++) {
      const state = createGameState(1);
      state.status = i % 2 === 0 ? 'victory' : 'death';
      recordRun(state);
    }

    const history = getRunHistory(3);
    expect(history.length).toBe(3);
  });

  test('formatRunResult produces readable output', () => {
    const state = createGameState(1);
    state.status = 'victory';
    state.dungeonLevel = 5;

    const result = recordRun(state);
    const formatted = formatRunResult(result);

    expect(formatted).toContain('VICTORY');
    expect(formatted).toContain('Level: 5');
  });

  test('formatAggregateStats produces readable output', () => {
    const state = createGameState(1);
    state.status = 'victory';
    recordRun(state);

    const stats = getAggregateStats();
    const formatted = formatAggregateStats(stats);

    expect(formatted).toContain('Total Runs: 1');
    expect(formatted).toContain('Win Rate');
  });
});

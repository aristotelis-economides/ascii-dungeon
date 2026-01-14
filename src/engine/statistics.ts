/**
 * Run Statistics (F018)
 *
 * Track and display game statistics across runs.
 */

import { GameState, GameStats } from './game';

export interface RunResult {
  id: number;
  status: 'victory' | 'death';
  level: number;
  turns: number;
  monstersKilled: number;
  itemsUsed: number;
  damageDealt: number;
  damageTaken: number;
  timestamp: Date;
}

export interface AggregateStats {
  totalRuns: number;
  wins: number;
  losses: number;
  winRate: number;
  avgLevel: number;
  avgTurns: number;
  avgMonstersKilled: number;
  bestLevel: number;
  fastestWin: number | null;
}

let runHistory: RunResult[] = [];
let runCounter = 0;

/**
 * Record a completed game run
 */
export function recordRun(state: GameState): RunResult {
  const result: RunResult = {
    id: ++runCounter,
    status: state.status as 'victory' | 'death',
    level: state.dungeonLevel,
    turns: state.turn,
    monstersKilled: state.stats.monstersKilled,
    itemsUsed: state.stats.itemsUsed,
    damageDealt: state.stats.damageDealt,
    damageTaken: state.stats.damageTaken,
    timestamp: new Date(),
  };

  runHistory.push(result);
  return result;
}

/**
 * Get aggregate statistics from all runs
 */
export function getAggregateStats(): AggregateStats {
  if (runHistory.length === 0) {
    return {
      totalRuns: 0,
      wins: 0,
      losses: 0,
      winRate: 0,
      avgLevel: 0,
      avgTurns: 0,
      avgMonstersKilled: 0,
      bestLevel: 0,
      fastestWin: null,
    };
  }

  const wins = runHistory.filter(r => r.status === 'victory');
  const losses = runHistory.filter(r => r.status === 'death');

  const totalLevel = runHistory.reduce((sum, r) => sum + r.level, 0);
  const totalTurns = runHistory.reduce((sum, r) => sum + r.turns, 0);
  const totalMonsters = runHistory.reduce((sum, r) => sum + r.monstersKilled, 0);
  const bestLevel = Math.max(...runHistory.map(r => r.level));

  const winTurns = wins.map(r => r.turns);
  const fastestWin = winTurns.length > 0 ? Math.min(...winTurns) : null;

  return {
    totalRuns: runHistory.length,
    wins: wins.length,
    losses: losses.length,
    winRate: (wins.length / runHistory.length) * 100,
    avgLevel: totalLevel / runHistory.length,
    avgTurns: totalTurns / runHistory.length,
    avgMonstersKilled: totalMonsters / runHistory.length,
    bestLevel,
    fastestWin,
  };
}

/**
 * Get recent run history
 */
export function getRunHistory(limit: number = 10): RunResult[] {
  return runHistory.slice(-limit);
}

/**
 * Clear all statistics
 */
export function clearStats(): void {
  runHistory = [];
  runCounter = 0;
}

/**
 * Format a single run result for display
 */
export function formatRunResult(result: RunResult): string {
  const icon = result.status === 'victory' ? '🏆' : '💀';
  const lines = [
    `${icon} Run #${result.id}: ${result.status.toUpperCase()}`,
    `   Level: ${result.level}/5 | Turns: ${result.turns}`,
    `   Monsters Killed: ${result.monstersKilled}`,
    `   Items Used: ${result.itemsUsed}`,
    `   Damage: ${result.damageDealt} dealt / ${result.damageTaken} taken`,
  ];
  return lines.join('\n');
}

/**
 * Format aggregate statistics for display
 */
export function formatAggregateStats(stats: AggregateStats): string {
  if (stats.totalRuns === 0) {
    return 'No games played yet.';
  }

  const lines = [
    '=== AGGREGATE STATISTICS ===',
    `Total Runs: ${stats.totalRuns}`,
    `Wins: ${stats.wins} | Losses: ${stats.losses}`,
    `Win Rate: ${stats.winRate.toFixed(1)}%`,
    '',
    `Average Level Reached: ${stats.avgLevel.toFixed(1)}`,
    `Best Level Reached: ${stats.bestLevel}`,
    `Average Turns: ${stats.avgTurns.toFixed(0)}`,
    `Average Monsters Killed: ${stats.avgMonstersKilled.toFixed(1)}`,
  ];

  if (stats.fastestWin !== null) {
    lines.push(`Fastest Victory: ${stats.fastestWin} turns`);
  }

  return lines.join('\n');
}

/**
 * Display summary after a game ends
 */
export function displayGameSummary(state: GameState): string {
  const result = recordRun(state);
  const aggregate = getAggregateStats();

  const lines = [
    '',
    '=== GAME OVER ===',
    '',
    formatRunResult(result),
    '',
    formatAggregateStats(aggregate),
    '',
  ];

  return lines.join('\n');
}

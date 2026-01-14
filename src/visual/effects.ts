/**
 * Visual Effects System
 *
 * Cinematic visual effects for the ASCII dungeon crawler.
 * Makes the game look spectacular for video recording.
 */

// ANSI escape codes
const ESC = '\x1b';
const CSI = `${ESC}[`;

// Colors (256-color mode for rich gradients)
export const colors = {
  reset: `${CSI}0m`,
  bold: `${CSI}1m`,
  dim: `${CSI}2m`,
  blink: `${CSI}5m`,

  // Foreground
  black: `${CSI}30m`,
  red: `${CSI}31m`,
  green: `${CSI}32m`,
  yellow: `${CSI}33m`,
  blue: `${CSI}34m`,
  magenta: `${CSI}35m`,
  cyan: `${CSI}36m`,
  white: `${CSI}37m`,

  // Bright foreground
  brightRed: `${CSI}91m`,
  brightGreen: `${CSI}92m`,
  brightYellow: `${CSI}93m`,
  brightBlue: `${CSI}94m`,
  brightMagenta: `${CSI}95m`,
  brightCyan: `${CSI}96m`,
  brightWhite: `${CSI}97m`,

  // Background
  bgRed: `${CSI}41m`,
  bgGreen: `${CSI}42m`,
  bgYellow: `${CSI}43m`,
  bgBlue: `${CSI}44m`,
  bgMagenta: `${CSI}45m`,
  bgCyan: `${CSI}46m`,
  bgWhite: `${CSI}47m`,
  bgBlack: `${CSI}40m`,
};

// 256-color support
export function fg256(n: number): string {
  return `${CSI}38;5;${n}m`;
}

export function bg256(n: number): string {
  return `${CSI}48;5;${n}m`;
}

// RGB colors (true color)
export function fgRgb(r: number, g: number, b: number): string {
  return `${CSI}38;2;${r};${g};${b}m`;
}

export function bgRgb(r: number, g: number, b: number): string {
  return `${CSI}48;2;${r};${g};${b}m`;
}

// Cursor control
export const cursor = {
  hide: `${CSI}?25l`,
  show: `${CSI}?25h`,
  home: `${CSI}H`,
  clear: `${CSI}2J`,
  clearLine: `${CSI}2K`,
  up: (n = 1) => `${CSI}${n}A`,
  down: (n = 1) => `${CSI}${n}B`,
  right: (n = 1) => `${CSI}${n}C`,
  left: (n = 1) => `${CSI}${n}D`,
  moveTo: (x: number, y: number) => `${CSI}${y};${x}H`,
  saveCursor: `${ESC}7`,
  restoreCursor: `${ESC}8`,
};

// Screen utilities
export function clearScreen(): void {
  process.stdout.write(cursor.clear + cursor.home);
}

export function hideCursor(): void {
  process.stdout.write(cursor.hide);
}

export function showCursor(): void {
  process.stdout.write(cursor.show);
}

export function moveCursor(x: number, y: number): void {
  process.stdout.write(cursor.moveTo(x, y));
}

// Sleep utility
export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Gradient text
export function gradientText(text: string, startColor: number, endColor: number): string {
  const chars = text.split('');
  const step = (endColor - startColor) / Math.max(1, chars.length - 1);

  return chars.map((char, i) => {
    const color = Math.round(startColor + step * i);
    return `${fg256(color)}${char}`;
  }).join('') + colors.reset;
}

// Fire gradient (red -> orange -> yellow)
export function fireText(text: string): string {
  const fireColors = [196, 202, 208, 214, 220, 226]; // Red to yellow
  const chars = text.split('');

  return chars.map((char, i) => {
    const colorIndex = Math.floor((i / chars.length) * fireColors.length);
    return `${fg256(fireColors[Math.min(colorIndex, fireColors.length - 1)])}${char}`;
  }).join('') + colors.reset;
}

// Blood/damage gradient (dark red to bright red)
export function bloodText(text: string): string {
  return `${fg256(160)}${text}${colors.reset}`;
}

// Health color based on percentage
export function healthColor(current: number, max: number): string {
  const percent = current / max;
  if (percent > 0.6) return fg256(46);   // Green
  if (percent > 0.3) return fg256(226);  // Yellow
  return fg256(196);                      // Red
}

// Animated progress bar
export function progressBar(
  current: number,
  max: number,
  width: number = 20,
  filled: string = '█',
  empty: string = '░',
  showPercent: boolean = true
): string {
  const percent = Math.max(0, Math.min(1, current / max));
  const filledCount = Math.round(percent * width);
  const emptyCount = width - filledCount;

  const color = healthColor(current, max);
  const bar = color + filled.repeat(filledCount) + fg256(240) + empty.repeat(emptyCount) + colors.reset;

  if (showPercent) {
    return `${bar} ${Math.round(percent * 100)}%`;
  }
  return bar;
}

// Fancy box drawing
export function box(content: string[], width: number = 50, title?: string): string[] {
  const lines: string[] = [];
  const horizontal = '═'.repeat(width - 2);

  if (title) {
    const titlePadded = ` ${title} `;
    const leftPad = Math.floor((width - 2 - titlePadded.length) / 2);
    const rightPad = width - 2 - titlePadded.length - leftPad;
    lines.push(`╔${'═'.repeat(leftPad)}${colors.brightYellow}${titlePadded}${colors.reset}${'═'.repeat(rightPad)}╗`);
  } else {
    lines.push(`╔${horizontal}╗`);
  }

  for (const line of content) {
    const stripped = line.replace(/\x1b\[[0-9;]*m/g, '');
    const padding = width - 4 - stripped.length;
    lines.push(`║ ${line}${' '.repeat(Math.max(0, padding))} ║`);
  }

  lines.push(`╚${horizontal}╝`);
  return lines;
}

// Particle effects characters
export const particles = {
  spark: ['*', '✦', '✧', '·', '•'],
  blood: ['▪', '▫', '░', '▒', '▓'],
  smoke: ['░', '▒', '▓', '█'],
  magic: ['✦', '✧', '★', '☆', '◇', '◆'],
  explosion: ['*', '#', '@', '█', '▓', '▒', '░', '.'],
};

// Combat effect frames
export const combatFrames = {
  slash: [
    '    ',
    ' ╲  ',
    '  ╲ ',
    '   ╲',
  ],
  slashHit: [
    '  * ',
    ' ╲* ',
    ' *╲ ',
    '*  ╲',
  ],
  stab: [
    '    ',
    ' ─  ',
    ' ── ',
    ' ───',
    ' ══►',
  ],
  impact: [
    '  ·  ',
    ' ·*· ',
    '·*█*·',
    ' ·*· ',
    '  ·  ',
  ],
  death: [
    ' \\|/ ',
    '──█──',
    ' /|\\ ',
  ],
};

// Damage number animation positions (float upward)
export const damagePositions = [
  { x: 0, y: 0 },
  { x: 0, y: -1 },
  { x: 1, y: -1 },
  { x: 1, y: -2 },
  { x: 0, y: -2 },
];

// Write at position
export function writeAt(x: number, y: number, text: string): void {
  process.stdout.write(cursor.moveTo(x, y) + text);
}

// Typewriter effect
export async function typewriter(text: string, delay: number = 30): Promise<void> {
  for (const char of text) {
    process.stdout.write(char);
    await sleep(delay);
  }
}

// Flash effect (invert colors briefly)
export async function flash(duration: number = 100): Promise<void> {
  process.stdout.write(`${CSI}7m`); // Invert
  await sleep(duration);
  process.stdout.write(`${CSI}27m`); // Un-invert
}

// Screen shake effect (simulated by adding random spaces)
export function shakeText(lines: string[], intensity: number = 2): string[] {
  return lines.map(line => {
    const offset = Math.floor(Math.random() * intensity);
    return ' '.repeat(offset) + line;
  });
}

// Transition wipe (horizontal)
export async function wipeTransition(width: number, height: number, delay: number = 20): Promise<void> {
  for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; y++) {
      writeAt(x + 1, y + 1, `${bg256(232)}${fg256(232)}█${colors.reset}`);
    }
    await sleep(delay);
  }
}

// Random sparkle effect
export function addSparkles(text: string, density: number = 0.05): string {
  const sparkleChars = ['✦', '✧', '*', '·'];
  return text.split('').map(char => {
    if (char === ' ' && Math.random() < density) {
      const sparkle = sparkleChars[Math.floor(Math.random() * sparkleChars.length)];
      return `${fg256(226)}${sparkle}${colors.reset}`;
    }
    return char;
  }).join('');
}

// Glyph sets. Every glyph carries meaning: a state, a quantity or a direction.
const quiet = {
  fill: '█', track: '·', left: '░', target: '│',
  done: '✓', now: '▸', next: '○', item: '•', mark: '◂',
  chosen: '✓', rejected: '×', option: '○',
  checked: '[x]', unchecked: '[ ]', yes: 'yes', no: 'no',
  arrow: '→', rule: '─', dash: '—', open: '“', close: '”',
  branch: '├─ ', lastBranch: '└─ ', pipe: '│  ',
  box: ['┌', '┐', '└', '┘', '─', '│'],
  full: '●', half: '◐', empty: '○',
  up: '█', slow: '▄', down: '▁', unknown: '·',
  heat: ['·', '▂', '▄', '▆', '█'],
  segments: ['█', '▄', '░', '▀', '▒', '▓'],
  columns: [' ', '▁', '▂', '▃', '▄', '▅', '▆', '▇', '█'],
  braille: true,
};

export const THEMES = {
  quiet,
  light: { ...quiet, fill: '━', left: '╌' },
  playful: {
    ...quiet,
    fill: '🟩', track: '⬜', left: '🟨', target: '🎯',
    done: '✅', now: '👉', next: '⏳', item: '🔹', mark: '👈',
    chosen: '✅', rejected: '❌', option: '🤔',
    checked: '✅', unchecked: '⬜', yes: '✅', no: '❌',
    full: '🌕', half: '🌗', empty: '🌑',
    up: '🟩', slow: '🟨', down: '🟥', unknown: '⬜',
    heat: ['⬜', '🟨', '🟧', '🟥', '🟪'],
    segments: ['🟦', '🟧', '🟩', '🟪', '🟨', '🟥'],
  },
};

export const ASCII = {
  fill: '#', track: '.', left: '=', target: '|',
  done: 'x', now: '>', next: 'o', item: '-', mark: '<',
  chosen: '+', rejected: 'x', option: 'o',
  checked: '[x]', unchecked: '[ ]', yes: 'yes', no: 'no',
  arrow: '->', rule: '-', dash: '--', open: '"', close: '"',
  branch: '|- ', lastBranch: '`- ', pipe: '|  ',
  box: ['+', '+', '+', '+', '-', '|'],
  full: '*', half: '+', empty: '.',
  up: '#', slow: '=', down: '!', unknown: '.',
  heat: ['.', '1', '2', '3', '4'],
  segments: ['#', '=', '+', 'o', '%', '~'],
  columns: [' ', '#'],
  braille: false,
};

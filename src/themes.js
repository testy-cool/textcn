// Glyph sets. Every glyph carries meaning: a state, a quantity or a direction.
const quiet = {
  fill: '█', track: '·', left: '░', planned: '═', target: '│',
  done: '✓', now: '▸', next: '○', item: '•', mark: '◂',
  chosen: '✓', rejected: '×', option: '○',
  checked: '[x]', unchecked: '[ ]', yes: 'yes', no: 'no',
  arrow: '→', to: '→', of: '/', add: '+ ', remove: '- ', ring: '○', rule: '─', dash: '—', open: '“', close: '”',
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
  light: { ...quiet, fill: '━', left: '╌', planned: '░' },
  playful: {
    ...quiet,
    fill: '🟩', track: '⬜', left: '🟨', planned: '🟦', target: '🎯',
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
  fill: '#', track: '.', left: '=', planned: '-', target: '|',
  done: 'x', now: '>', next: 'o', item: '-', mark: '<',
  chosen: '+', rejected: 'x', option: 'o',
  checked: '[x]', unchecked: '[ ]', yes: 'yes', no: 'no',
  arrow: '->', to: '->', of: '/', add: '+ ', remove: '- ', ring: 'o', rule: '-', dash: '--', open: '"', close: '"',
  branch: '|- ', lastBranch: '`- ', pipe: '|  ',
  box: ['+', '+', '+', '+', '-', '|'],
  full: '*', half: '+', empty: '.',
  up: '#', slow: '=', down: '!', unknown: '.',
  heat: ['.', '1', '2', '3', '4'],
  segments: ['#', '=', '+', 'o', '%', '~'],
  columns: [' ', '#'],
  braille: false,
};

const uwu = {
  ...THEMES.playful,
  fill: '💗', track: '🤍', left: '💛', planned: '💙', target: '🎀',
  done: '💖', now: '🐾', next: '🌙', item: '🌸', mark: '✨',
  chosen: '💖', rejected: '💔', option: '💭',
  checked: '💖', unchecked: '🤍', yes: '💖', no: '💔',
  full: '💗', half: '💞', empty: '🤍',
  up: '💚', slow: '💛', down: '💔', unknown: '🤍',
  heat: ['🤍', '💛', '🧡', '💗', '💜'],
  segments: ['💗', '💙', '💚', '💜', '🧡', '💛'],
};

/** States and signs as words, for screen readers and for readers who do not want to learn a key. */
const spoken = {
  ...ASCII,
  done: 'Done:', now: 'Now:', next: 'Next:', mark: '(highlighted)',
  chosen: 'Chosen:', rejected: 'Rejected:', option: 'Open:',
  checked: 'Done:', unchecked: 'To do:',
  arrow: 'then', to: 'to', of: 'of', add: 'Added: ', remove: 'Removed: ', rule: '', dash: 'By',
};

/** The few words textcn adds to the data. */
export const WORDS = {
  normal: {
    low: 'Low', high: 'high', last: 'last', order: 'In order', today: 'today', marked: 'marked',
    gap: (total, by) => `Steps add up to ${total}, result differs by ${by}`,
    progress: 'Progress', totals: 'Totals', days: 'Workout days', volume: 'Monthly volume', milestones: 'Milestones',
    sessions: 'sessions reported', distinct: 'distinct workout days counted from dates',
    differ: (by) => `These differ by ${by}. Sessions are as reported, days are counted from the dates. This need not be an error.`,
    missing: (names) => `No volume given for ${names}`,
  },
  uwu: {
    low: 'Smol', high: 'big', last: 'now', order: 'In owdew', today: 'today', marked: 'marked',
    gap: (total, by) => `Steps add up to ${total}, wesult is off by ${by}`,
    progress: 'Pwogwess', totals: 'Totaws', days: 'Wowkout days', volume: 'Monthwy vowume', milestones: 'Miwestones',
    sessions: 'sessions wepowted', distinct: 'distinct wowkout days counted fwom dates',
    differ: (by) => `These diffew by ${by}. Sessions awe as wepowted, days awe counted fwom the dates. That can be okay uwu`,
    missing: (names) => `No vowume given fow ${names}`,
  },
  plain: {
    low: 'Lowest', high: 'highest', last: 'latest', order: 'From first to last', today: 'today', marked: 'marked',
    gap: (total, by) => `The steps add up to ${total}. The result given is different by ${by}`,
    progress: 'How far along', totals: 'In total', days: 'Days with a workout', volume: 'Amount per month', milestones: 'Big moments',
    sessions: 'sessions reported', distinct: 'different days with a workout, counted from the dates',
    differ: (by) => `These two numbers are ${by} apart. The sessions were reported. The days were counted from the dates. This may be fine.`,
    missing: (names) => `No amount was given for ${names}`,
  },
};

/**
 * Looks made for a phone. bars: draw quantities as bars. charts: draw anything at all.
 * dense: no blank lines inside a figure. underline: a line under each title.
 */
export const PRESETS = {
  minimal: { g: quiet, bars: false, charts: true, words: 'normal' },
  dashboard: { g: quiet, bars: true, charts: true, underline: true, words: 'normal' },
  dense: { g: quiet, bars: true, charts: true, dense: true, words: 'normal' },
  uwu: { g: uwu, bars: true, charts: true, words: 'uwu' },
  accessible: { g: spoken, bars: false, charts: false, words: 'plain' },
};

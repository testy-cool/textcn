---
name: textcn
description: Use when a chat message for WhatsApp, Telegram, Discord or a terminal would read better as a table, chart, timeline, checklist, tree or other aligned text figure. Also use it for ideas when you want your own reply in the terminal to look good: it has a gallery of finished layouts to copy. Renders structured JSON to plain Unicode text that fits a phone.
---

# textcn

Never draw aligned text by hand: you will miscount emoji and long labels.

Never use styled Unicode letters such as 𝐛𝐨𝐥𝐝 or 𝘪𝘵𝘢𝘭𝘪𝘤. They are hard to read, and nobody can search or copy them. Write headings in plain capitals. Put symbols and lines on headings, not on every row.

## Look at the gallery first

Before you print a status, report, comparison, plan or list of results, look at what it could look like. Everything there is already drawn:

- `examples/rendered/blocks.md`: whole screens, such as agents at work, a pull request, a benchmark, a day or a budget.
- `examples/rendered/terminal.md`: every single component, 72 columns wide.

Both are in the project folder. This prints where that is: `dirname "$(dirname "$(readlink -f "$(command -v textcn)")")"`. Find the closest one by its `## name`, then draw it with your data: `textcn example NAME` prints the input to change, and `textcn render --mode terminal` draws it. Put the result in a code block in your reply. Mix parts freely. Most replies need one figure and a few plain sentences, and a short answer needs none.

## With the Hermes tools

Use these when you have a tool named `textcn_render`. Do not use the command line then.

1. A workout log: call `textcn_workout_tracker` once. It draws progress, totals, calendars, monthly volume and milestones.
2. Anything else: pick a component from the table below. Call `textcn_schema` with its name for its fields and an example, then `textcn_render`.
3. Send each string in `messages` unchanged, with its fence. The tools do not send anything themselves.

Pass long IDs as text or whole numbers. A result with `error` names the field to fix.

## Workout data

- `sessions` is the number of sessions as reported. `days` are the dates you know. Copy both. Never change one to match the other.
- The distinct days are counted from `days`. The figure says which number is reported and which is counted.
- When they differ, the figure says so. Do not call it a mistake unless the reader says it is one.
- Leave out `volume`, `progress` or `milestones` when you do not have them.

## With the command line

`TEXTCN` below is the folder that holds `bin/textcn.js`. If this skill is still inside the project, that is two folders up from this file.
If `textcn` is on your `PATH`, type `textcn` instead of `node TEXTCN/bin/textcn.js`.

1. Pick one component from the table. One figure per message, two at most, with a sentence of plain text around it. Skip the figure when a sentence is enough.
2. Print its working input: `node TEXTCN/bin/textcn.js example rank`. For all fields: `node TEXTCN/bin/textcn.js schema rank`.
3. Replace the data with real values from your source. Pass numbers as numbers. Never invent or round values to fill a chart.
4. Render it:

```bash
node TEXTCN/bin/textcn.js render --mode whatsapp --json <<'JSON'
{"component": "rank", "props": {"title": "Visits", "items": [{"label": "/docs", "value": 12400}]}}
JSON
```

5. Send each string in `messages` as its own message, unchanged, with its fence. For Telegram set `parse_mode` to `MarkdownV2`.

Exit status 2 means the input is wrong. The error names the field. Fix the data, do not drop the row.

Recipes take plain data and draw a whole message. `node TEXTCN/bin/textcn.js recipes` lists them and `example NAME` prints the input of one:

| The message is about | Recipe |
| --- | --- |
| Items to keep, fix or drop | `decide` |
| What agents or people are doing | `agents` |
| What ran while the reader was away | `overnight` |
| One scrape of a site | `crawl` |
| A trip | `trip` |
| A month of money | `budget` |
| A pull request | `pull-request` |
| Services that are up or down | `status` |
| Tools or models tested on the same cases | `benchmark` |
| A stock | `stock` |
| One day | `today` |
| A new version | `release` |
| A computer | `machine` |
| A workout log | `workout-tracker` |

Leave out the optional parts you have no data for. For another mix, put components side by side with `panels`.

## Choose a component

| The reader needs | Component |
| --- | --- |
| Rows and columns | `table`, with sections `sheet`, yes or no `compare`, two labelled axes `matrix` |
| Label and value pairs | `spec`, big numbers `stat`, one number with a trend `kpi` |
| Biggest first | `rank` |
| Drop-off between steps | `funnel` |
| Before and after | numbers `slope`, two series `bars`, items added or removed `diff` |
| Against a goal | `bullet`, share of a whole `meter` or `waffle`, rating `score` |
| Parts of a whole | `stack` |
| How a total came about | `waterfall` |
| A series over time | `plot`, without an axis `spark` |
| Intensity in a grid | `heatmap`, by day `activity`, on or off `cells` |
| Service status per day | `uptime` |
| One number to notice | `big` |
| A few values side by side | `columns` |
| Items on two scales, such as effort and value | `quadrant` |
| What takes up the space | `treemap` |
| Stock prices | `candles` |
| Many measurements of the same thing | `spread`, or `ridge` when they have more than one peak |
| Where time or tokens went, parts in parts | `flame` |
| Which groups share the same things | `overlap` |
| Appointments and free time | `day` |
| Events with dates | `timeline`, overlapping work `gantt`, one month `calendar` |
| Time since or until | `timer`, `countdown` |
| Work to do | `check`, in columns `board`, a procedure `steps` |
| A process or hierarchy | `flow`, `tree` |
| Messages between systems | `sequence` |
| Commits and merges | `branches` |
| How far along something is | `track` |
| A link to open on a phone | `qr`, only for a terminal or Discord |
| A choice and its reasons | `decision` |
| Release notes | `changelog` |
| Code or commands | `annotate`, `terminal`, `endpoint`, `env`, `keys` |
| Words | `callout`, `quote`, `faq`, `chat` |
| A bill | `invoice` |
| A border around one of these | `frame` |

## Options

The Hermes tools take `mode`, `width`, `preset` and `plain` as fields.

- `--preset`: `minimal` (no bars), `dashboard` (underlined titles), `dense` (fewest lines), `uwu` (emoji and cute words, only when asked), `accessible` (words instead of marks, for screen readers).
- `--plain`: simpler wording for the words textcn adds.
- `--mode`: `whatsapp` (28 columns), `telegram` (32), `discord` (40), `terminal` (72).
- `--width 24` when the reader uses large text and lines wrap.
- `--ascii` when columns look crooked in the reader's app.
- `--theme playful` only when asked for emoji. Keep the quiet default otherwise.
- `calendar`: set `compact: true` for chat. `marker` is `star`, `bracket` or `circled`.
- `gantt`: leave out `complete` when you do not know it. Never send 0 for unknown.
- `display: "12.4k"` shortens a number. The exact one is printed after it.
- Code and JSON lines are never broken, so they can be wider than the screen. Keep them short when you can.
- `accent: true` marks the one row to read. Use it once per figure.
- `timer` and `countdown` are snapshots. They do not update after sending.

`env` hides values that look secret. The other components print everything, so keep passwords, tokens and private data out of the input.

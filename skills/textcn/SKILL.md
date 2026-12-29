---
name: textcn
description: Use when a chat message for WhatsApp, Telegram, Discord or a terminal would read better as a table, chart, timeline, checklist, tree or other aligned text figure. Renders structured JSON to plain Unicode text that fits a phone.
---

# textcn

Render figures with the textcn command. Never draw aligned text by hand: you will miscount emoji and long labels.

`TEXTCN` below is the folder that holds `bin/textcn.js`. If this skill is still inside the project, that is two folders up from this file.

## Steps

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
| Events with dates | `timeline`, overlapping work `gantt`, one month `calendar` |
| Time since or until | `timer`, `countdown` |
| Work to do | `check`, in columns `board`, a procedure `steps` |
| A process or hierarchy | `flow`, `tree` |
| A choice and its reasons | `decision` |
| Release notes | `changelog` |
| Code or commands | `annotate`, `terminal`, `endpoint`, `env`, `keys` |
| Words | `callout`, `quote`, `faq`, `chat` |
| A bill | `invoice` |
| A border around one of these | `frame` |

## Options

- `--mode`: `whatsapp` (28 columns), `telegram` (32), `discord` (40), `terminal` (72).
- `--width 24` when the reader uses large text and lines wrap.
- `--ascii` when columns look crooked in the reader's app.
- `--theme playful` only when asked for emoji. Keep the quiet default otherwise.
- `accent: true` marks the one row to read. Use it once per figure.
- `timer` and `countdown` are snapshots. They do not update after sending.

`env` hides values that look secret. The other components print everything, so keep passwords, tokens and private data out of the input.

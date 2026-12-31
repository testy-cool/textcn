# textcn

textcn turns JSON into tables, charts, timelines and other components made of plain Unicode text. The output is meant for WhatsApp, Telegram, Discord and terminals. It adapts all 47 components of [MDXCN](https://mdxcn.dev) and adds 15 of its own, such as `treemap`, `sequence` and `qr`. Blocks put several of them on one screen.

It needs Node.js 20 or newer and has no dependencies. The Hermes plugin needs Node.js 22.13 or newer.

```console
$ echo '{"component":"rank","props":{"items":[{"label":"/docs","value":12400},{"label":"/install","value":4100}]}}' | node bin/textcn.js render
```

Send the output as it is, including the fence:

````
```
/docs     ■■■■■■■■■■  12,400
/install  ■■■          4,100
```
````

## Command line

```console
$ node bin/textcn.js list                          # component names
$ node bin/textcn.js example gantt                 # working input to copy
$ node bin/textcn.js schema gantt                  # JSON Schema of its props
$ node bin/textcn.js render examples/demo.json     # several components, one message each
$ node bin/textcn.js render data.json --mode telegram --json
$ node bin/textcn.js render examples/recipes/workout-tracker.json --preset dashboard
```

`node bin/textcn.js plain reply.md` turns Markdown into plain text with headings and bullets, without Markdown signs, lines or boxes.

`node bin/textcn.js --help` lists every option. Bad input exits with status 2 and names the field. To type `textcn` instead of `node bin/textcn.js`, link `bin/textcn.js` into a folder on your `PATH`.

## Components of its own

| Component | Draws |
| --- | --- |
| `big` | One number in large digits |
| `columns` | Tall columns with the value on top |
| `quadrant` | Items on two scales, such as easy to hard and less to more useful |
| `treemap` | Boxes sized by their share of the whole |
| `sequence` | Who calls whom, from top to bottom |
| `candles` | Prices with open, high, low and close |
| `spread` | Lowest, median and highest of many measurements |
| `ridge` | The shape of many measurements, such as two separate peaks |
| `flame` | What a total is made of, parts under their whole |
| `overlap` | How many things belong to which combination of groups |
| `day` | Appointments as long as they last, with the free time between |
| `branches` | Commits and merges, like `git log --graph` |
| `track` | Stops on a line: passed, here and ahead |
| `qr` | A code to scan, with the link under it |
| `panels` | Any components in boxes, side by side |

When a drawing does not fit, the same data is written as a list. A QR code holds up to 271 bytes. It is drawn for a dark background. Set `"on": "light"` for a light one, or the phone sees it inverted.

## Blocks

A block is a whole screen made of components. You give it plain data, and it chooses the parts.

| Block | Shows |
| --- | --- |
| `agents` | Who waits for you, who works, what is done, and how much of each limit is used |
| `overnight` | What ran while you slept, what waits for you, what is ready and what it cost |
| `pull-request` | What it does, its checks, its files and the decision |
| `status` | One line per service with its last days, then what went wrong |
| `crawl` | How many pages arrived, why others failed, how speed changed and the likely cause |
| `benchmark` | The best tool, how many cases each passed, time and cost |
| `stock` | Last price, facts, candles and news |
| `today` | Numbers, plan and to-do list |
| `trip` | Rides, where you stay, the plan and what to do before you go |
| `budget` | In, out and left, each category against its cap, and bills to come |
| `release` | Version, what changed and the commits |
| `machine` | Processor, memory, disk and the busiest programs |

```console
$ node bin/textcn.js example machine | node bin/textcn.js render --mode terminal
```

From 60 columns the parts stand side by side in boxes. In a narrower message they follow each other under plain headings. `examples/rendered/blocks.md` shows both. Blocks are recipes, so `render --recipe` and `"recipe"` work as with `decide`.

To arrange your own, use the `panels` component. Each row is a list of panels. A panel has a `title` and either `component` with `props`, or `list` for lines with a bullet. `span` makes one wider than its neighbours, `strong` gives the most important one a double border, and `footer` adds a last line such as a question.

## Playground

```console
$ node bin/textcn.js play              # every component with example data
$ node bin/textcn.js play data.json    # your own file beside the examples
```

Choose a component on the left and change its data on the right. The message in the middle is redrawn while you type. Press `1` to `4` for the app, `g` to see all eight looks at once, `r` for new numbers and `?` for all keys. `←` and `→` change the width, and so does dragging the `↔` beside the message. Your file is never changed. `y` copies the message and `c` copies the data.

It needs [uv](https://docs.astral.sh/uv/), which installs [Textual](https://textual.textualize.io) on the first start. The rest of textcn still has no dependencies. The code is in `play/`, and `uv run pytest` there runs its tests.

## Library

```js
import { rank, render, renderMessages } from './src/index.js';

const props = { items: [{ label: '/docs', value: 12400 }] };
rank(props);                                       // WhatsApp, 28 columns
render('rank', props, { mode: 'terminal' });
renderMessages('rank', props, { mode: 'discord' }); // array, split at the length limit
```

Every component has a named export. `check` is exported as `checklist`.

## Options

| Option | Values | Default |
| --- | --- | --- |
| `mode` | `whatsapp`, `telegram`, `discord`, `terminal` | `whatsapp` |
| `width` | 12 to 200 columns | 28, 32, 40 or 72 by mode |
| `preset` | `minimal`, `dashboard`, `dense`, `uwu`, `accessible`. Replaces `theme` | none |
| `plain` | `true` for simpler wording of the words textcn adds | `true` in `accessible` |
| `theme` | `quiet`, `light` (thin bars), `playful` (emoji) | `quiet` |
| `charset` | `unicode`, `ascii` (`--ascii`) | `unicode` |
| `now` | ISO time for `timer` and `countdown`. Replaces `now` in their props | `now` in the props, else the current time |

Telegram output is escaped for `parse_mode: MarkdownV2`. The other modes need no parse mode.

ASCII mode changes what textcn draws. Your own text stays as written, so Japanese labels stay Japanese.

## Presets

They are made for WhatsApp at 28 columns, and work in every mode and with every component.

| Preset | Look |
| --- | --- |
| `minimal` | Numbers instead of bars. Line charts, grids and calendars are still drawn |
| `dashboard` | Bars, and a line under each title |
| `dense` | No blank lines inside a figure |
| `uwu` | Emoji marks and cute words. Your own text and numbers stay as they are |
| `accessible` | Words such as "Done:" instead of marks, and lists instead of charts. For screen readers and for readers who do not want to learn a key |

`examples/rendered/preset-*.md` shows all of them.

## Workout tracker in one call

The `workout-tracker` recipe draws progress, totals, a calendar per month, monthly volume and milestones as one message. Only `months` is required.

```js
import { renderRecipe } from './src/index.js';

renderRecipe('workout-tracker', {
  sessions: 69,                                          // as reported
  months: [{ month: '2026-10', days: [1, 2, 4], volume: 48312.5 }],
}, { preset: 'dashboard' });                             // array of messages
```

It counts distinct workout days from `days`. When that differs from `sessions`, it prints both, points out the difference and does not call it an error. The totals say which number is reported and which is counted from the dates. `examples/recipes/workout-tracker.json` is a full input with made-up data.

To compose your own message, put components and recipes in `blocks` and add `"combine": true`. New recipes go into `src/recipes.js`: a schema and a function that returns blocks.

## A list to decide on

The `decide` recipe groups items by what to do with them and ends in one question. Only `title` and `label` are required.

```console
$ node bin/textcn.js example decide | node bin/textcn.js render --mode terminal
```

On a narrow screen each note moves under its item. `examples/rendered/decide.md` shows both.

## Calendars

`marker` is `star` (`12*`), `bracket` (`[12]`) or `circled` (`⑫`). Below 28 columns, all three become a star. ASCII mode turns circles into stars.

`"compact": true` leaves out the list of marked dates that the grid already shows. Labels stay: one label shared by all days is printed once, and different labels are listed with their dates. Accented days are always listed.

## Hermes plugin

`hermes/textcn` is a Hermes plugin with three tools:

- `textcn_render` draws one or more components as one message.
- `textcn_workout_tracker` draws the workout recipe in one call.
- `textcn_schema` returns the fields and an example of one component.

`pnpm run plugin` builds a standalone copy in `dist/hermes/textcn`. To turn it on, copy that folder to `~/.hermes/plugins/textcn`, run `hermes plugins enable textcn` and restart Hermes. To remove it, run `hermes plugins disable textcn` and delete the folder.

The tools only return text. They start one fixed program, `render.js`, which gets JSON on standard input. Node's permission model stops it from reading files outside the plugin, writing files or starting programs. Input is limited to 200,000 bytes, output to 100,000 characters and a call to 15 seconds.

Hermes reads the JSON before the plugin sees it. Whole numbers arrive exactly. A decimal that arrives with more than 15 digits may have been rounded, so the plugin refuses it. A longer decimal that rounds to a short one, such as `0.10000000000000000001`, cannot be noticed. Send such a value as text.

`scripts/hermes-smoke.py` loads the built plugin into a real Hermes with a temporary home folder.

## What it guarantees

- No line of prose or chart is wider than the chosen width, and no emoji or accented letter is cut in half.
- Code and JSON are the exception: `terminal`, `annotate` and the payloads of `endpoint` keep every line whole, even when it is wider. What the reader copies still runs or parses. A line longer than a whole message is an error. A `frame` puts lines above and below code instead of a box, so no border is copied with it.
- A number is never cut. In records and label and value rows, a long ID drops its indentation to fit. An ID that is wider than the message itself still sticks out.
- `gantt` draws a task without `complete` in its own mark, "scheduled, % unknown". It never looks like 0%.
- Numbers keep every digit. JSON input with more digits than JavaScript can hold is read exactly, and sums are decimal. In the library, a whole number above 9,007,199,254,740,991 is refused because JavaScript may already have rounded it. Pass a string, a BigInt or the result of `parseJson`.
- A `display` text such as `12.4k` is followed by the exact value: `12.4k (12,437)`.
- Text wraps. It is never shortened with an ellipsis.
- Bars show proportions, and the exact number is printed next to them. `plot`, `spark` and `kpi` print low, high and last. Set `values: true` on `plot` to list every point.
- `heatmap` and `activity` show ranges with a key. Use `matrix` when readers need each number.

## Limits

- Three or more backticks in a row would end the message's code block. In JSON they are escaped as `\u0060`. Other code with them is refused in WhatsApp and Discord mode, because textcn does not change code. Telegram and terminal mode print it. In prose, an invisible character is placed between them.
- Long output is split into several messages, which can also split a long payload between two lines.
- Chat apps pick their own font. Emoji, Asian text, circled numbers, block characters and Braille can come from a fallback font with another width, which shifts columns to their right. The default theme avoids emoji for this reason, and `ascii` is the safest choice.
- In a desktop browser test, Braille came out about a quarter wider than the text around it. In chat modes `plot` leaves a fifth of the line free for that and writes its x axis labels as text.
- The default widths are cautious choices, not measurements of each app. A large text setting on the phone may need a smaller `width`.
- Right-to-left text is kept, but the app decides its order inside a line.
- `env` hides values that look secret: names such as `API_KEY` and URLs with a password. Set `"secret": false` to show one, or `true` to hide any other. The other components print what they are given.

## Files

- `docs/catalog.md`: component map, props and what was left out
- `examples/components/`: one input per component
- `examples/recipes/`: input for each recipe
- `examples/rendered/`: all components in each mode, theme, preset and in ASCII
- `hermes/textcn/`: the Hermes plugin
- `skills/textcn/SKILL.md`: instructions for agents

`pnpm test` runs the tests, `pnpm run examples` rebuilds the rendered files, and `pnpm run archive` builds `dist/textcn-0.2.0.tar.gz`.

## License

MIT License, Copyright (c) 2026 Keshav Bagaade. textcn is adapted from [shadcn-labs/mdxcn](https://github.com/shadcn-labs/mdxcn), and most example data comes from its docs. Keep `LICENSE` with every copy.

# textcn

textcn turns JSON into tables, charts, timelines and other components made of plain Unicode text. The output is meant for WhatsApp, Telegram, Discord and terminals. It adapts all 47 components of [MDXCN](https://mdxcn.dev).

It needs Node.js 20 or newer and has no dependencies.

```console
$ echo '{"component":"rank","props":{"items":[{"label":"/docs","value":12400},{"label":"/install","value":4100}]}}' | node bin/textcn.js render
```

Send the output as it is, including the fence:

````
```
/docs     ██████████  12,400
/install  ███          4,100
```
````

## Command line

```console
$ node bin/textcn.js list                          # component names
$ node bin/textcn.js example gantt                 # working input to copy
$ node bin/textcn.js schema gantt                  # JSON Schema of its props
$ node bin/textcn.js render examples/demo.json     # several components, one message each
$ node bin/textcn.js render data.json --mode telegram --json
```

`node bin/textcn.js --help` lists every option. Bad input exits with status 2 and names the field. To type `textcn` instead of `node bin/textcn.js`, link `bin/textcn.js` into a folder on your `PATH`.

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
| `theme` | `quiet`, `light` (thin bars), `playful` (emoji) | `quiet` |
| `charset` | `unicode`, `ascii` (`--ascii`) | `unicode` |
| `now` | ISO time for `timer` and `countdown`. Replaces `now` in their props | `now` in the props, else the current time |

Telegram output is escaped for `parse_mode: MarkdownV2`. The other modes need no parse mode.

ASCII mode changes what textcn draws. Your own text stays as written, so Japanese labels stay Japanese.

## What it guarantees

- No line is wider than the chosen width, and no emoji or accented letter is cut in half.
- Text wraps. It is never shortened with an ellipsis.
- Bars show proportions, and the exact number is printed next to them. `plot`, `spark` and `kpi` print low, high and last. Set `values: true` on `plot` to list every point.
- `heatmap` and `activity` show ranges with a key. Use `matrix` when readers need each number.

## Limits

- Chat apps pick their own font. Emoji, Asian text, block characters and Braille can come from a fallback font with another width, which shifts columns to their right. The default theme avoids emoji for this reason, and `ascii` is the safest choice.
- In a desktop browser test, Braille came out about a quarter wider than the text around it. In chat modes `plot` leaves a fifth of the line free for that and writes its x axis labels as text.
- The default widths are cautious choices, not measurements of each app. A large text setting on the phone may need a smaller `width`.
- Right-to-left text is kept, but the app decides its order inside a line.
- `env` hides values that look secret: names such as `API_KEY` and URLs with a password. Set `"secret": false` to show one, or `true` to hide any other. The other components print what they are given.

## Files

- `docs/catalog.md`: component map, props and what was left out
- `examples/components/`: one input per component
- `examples/rendered/`: all 47 components in each mode, theme and in ASCII
- `skills/textcn/SKILL.md`: instructions for agents

`pnpm test` runs the tests, `pnpm run examples` rebuilds the rendered files, and `pnpm run archive` builds `dist/textcn-0.1.0.tar.gz`.

## License

MIT License, Copyright (c) 2026 Keshav Bagaade. textcn is adapted from [shadcn-labs/mdxcn](https://github.com/shadcn-labs/mdxcn), and most example data comes from its docs. Keep `LICENSE` with every copy.

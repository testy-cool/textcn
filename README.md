# textcn

Good-looking tables, charts and status screens made of plain text. You or your AI agent give it data, and it prints something you can paste into a terminal, WhatsApp, Telegram or Discord.

```console
$ textcn example agents | textcn render --mode terminal
AGENTS AT 14:20

╔═ NEEDS YOU (1) ══════════════════════════════════════════════════════╗
║ Login fix  Should old sessions be signed out? (waiting 12 min)       ║
║                                                                      ║
║ ▸ Sign out old sessions?  yes / no                                   ║
╚══════════════════════════════════════════════════════════════════════╝
╭─ WORKING (2) ────────────────────────────────────────────────────────╮
│ Search page  Adding filters by date (6 min)                          │
│ Docs         Rewriting the start guide (21 min)                      │
╰──────────────────────────────────────────────────────────────────────╯
╭─ DONE (2) ──────────────────────╮ ╭─ LIMITS ─────────────────────────╮
│ Import  Reads 40,000 rows in 3  │ │ Claude  ■■■■■■■■······ 56%       │
│         seconds                 │ │ GPT     ■■■■■■········ 43%       │
│ Tests   All 212 pass            │ │                                  │
╰─────────────────────────────────╯ ╰──────────────────────────────────╯
```

The same data for WhatsApp, where a line holds about 28 characters:

```console
$ textcn example agents | textcn render
AGENTS AT 14:20

NEEDS YOU (1) ══════════════
Login fix  Should old
           sessions be
           signed out?
           (waiting 12 min)

▸ Sign out old sessions?
  yes / no

WORKING (2) ────────────────
Search page  Adding filters
             by date (6 min)
Docs         Rewriting the
             start guide (21
             min)

DONE (2) ───────────────────
Import  Reads 40,000 rows in
        3 seconds
Tests   All 212 pass

LIMITS ─────────────────────
Claude  ■■■■■■···· 56%
GPT     ■■■■······ 43%
```

WhatsApp output also comes with the three backticks that keep its columns straight. They are left out above.

## Try it

You need [Node.js](https://nodejs.org) 20 or newer. There is nothing else to install.

```bash
git clone https://github.com/testy-cool/textcn.git
cd textcn
mkdir -p ~/.local/bin
ln -s "$PWD/bin/textcn.js" ~/.local/bin/textcn   # this folder must be on your PATH
textcn example agents | textcn render --mode terminal
```

## Play with everything

```bash
textcn play
```

![The textcn playground: a list of blocks on the left and the chosen one drawn in the middle](docs/playground.png)

Pick something on the left and see it drawn. Press `1` to `4` for the app, `g` for all eight looks at once, `r` for new numbers, `e` to edit the data and `y` to copy the result. The playground also needs [uv](https://docs.astral.sh/uv/), which downloads the rest on the first start.

## Use your own data

```console
$ echo '{"component": "rank", "props": {"title": "VISITS", "items": [
  {"label": "/docs", "value": 12400},
  {"label": "/install", "value": 4100}
]}}' | textcn render --mode terminal
VISITS

/docs     ■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■  12,400
/install  ■■■■■■■■■■■■■                              4,100
```

`textcn example NAME` prints input that works, so the easy way is to start from that and change it. If something is wrong with your data, the error names the field.

## Let your agent use it

The skill tells an agent which layouts exist, where to see them drawn and how to fill one with real data. Link it into your agent's skill folder, here for Claude Code:

```bash
mkdir -p ~/.claude/skills
ln -s "$PWD/skills/textcn" ~/.claude/skills/textcn
```

Then ask for a status or a comparison, or say "use textcn". There is also a [plugin for Hermes](docs/reference.md#hermes-plugin).

## What it can draw

**Whole screens:** agents at work, what ran overnight, a pull request, service status, a scrape, a benchmark, a stock, your day, a trip, a budget, a release, a computer. [See them all drawn](examples/rendered/blocks.md).

**Single pieces, 62 of them:** tables, bars, line charts, heatmaps, calendars, timelines, trees, checklists, treemaps, candles, QR codes and more. [See them all drawn](examples/rendered/terminal.md).

A part that doesn't fit the width is written as a list instead. Text wraps and is never cut short.

## Turn Markdown into plain text

```bash
textcn plain reply.md
```

It keeps the words, headings and bullets, and drops the Markdown signs.

## Good to know

- Chat apps choose their own font. If columns look crooked, add `--ascii`.
- If lines wrap on your phone, make them shorter with `--width 24`.
- textcn only prints text. It never sends anything.
- It prints what you give it, so keep passwords out. Only the `env` component hides values that look secret.

The [reference](docs/reference.md) has every option, the looks, use from JavaScript and the exact limits. The [catalog](docs/catalog.md) lists the fields of every component.

## Credits

textcn is adapted from [MDXCN](https://mdxcn.dev) ([source](https://github.com/shadcn-labs/mdxcn)). It redraws all 47 of its components as plain text and adds 15 of its own. MIT License, Copyright (c) 2026 Keshav Bagaade. Keep `LICENSE` with every copy.

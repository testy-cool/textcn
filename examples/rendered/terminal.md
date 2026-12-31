# terminal

## callout

```
Warning

The CLI copies files into `registry/default`. Edit the source — there is
nothing to update later.
```

## quote

```
“A thousand barely audible voices all singing in tune.”
— Paul Graham, Taste for Makers
```

## steps

```
Install

✓ 1. Copy the source
     Run the shadcn CLI.

▸ 2. Register it
     Add it to the components map.

○ 3. Write
     Use it between paragraphs.
```

## terminal

```
Shell

$ pnpm dlx shadcn@latest add @mdxcn/all
✓ 51 files written
```

## changelog

```
1.3.0, Oct 02

Added
• Board, Score, Chat, Env, Endpoint, Keys, FAQ

Changed
• Every graph reads Markdown children

Fixed
• Overridden tags in mdx-components
```

## annotate

```
retry.py

def fetch(url, times=3):  # (1)
    for attempt in range(times):
        try:
            return get(url)
        except TimeoutError:  # (2)
            sleep(2 ** attempt)

(1) Three tries.
(2) Only timeouts retry.
```

## decision

```
Database

accepted, Mar 12

✓ Postgres
  we already run it
× Mongo
  no joins we trust
○ SQLite
  fine until the second writer

Revisit if writes pass 2k a second.
```

## chat

```
Session

you    which graph shows a rollback?
agent  Timeline. Bold the rollback row.
you    and on GitHub?
agent  Paste the fenced ASCII.
```

## env

```
.env

DATABASE_URL (required)
  postgres://localhost:5432/app
  Postgres connection string.

ANALYTICS_ID
  (empty)
  Leave empty to turn analytics off
```

## endpoint

```
Endpoint

GET /api/v1/components/:slug
One component from the catalog.

slug: string (required)
  Registry slug

Response
{
  "slug": "callout",
  "name": "Callout"
}
```

## keys

```
Shortcuts

⌘K ◂          search the docs
Ctrl+Shift+P  command palette
g then d      go to docs
```

## faq

```
FAQ

Is this an npm package?
  No. The CLI copies the source.

Does it need MDX?
  No. Comark reads blocks from plain .md.
```

## flow

```
OPTIMISTIC UI

tap → server → update

tap → update (now) → server syncs
```

## timeline

```
SHIPPED

• Mar 12  CLI copies the files
▸ Mar 18  Docs, live previews
○ Apr 02  Registry listed
```

## tree

```
REGISTRY

registry/default
├─ graph-frame
│  ├─ graph-frame.tsx  ui
│  └─ graph-motion.ts  lib
└─ graph-tree
   └─ graph-tree.tsx ◂  ui
```

## board

```
ROADMAP

Now (2)                  Next (2)                 Later (1)
▸ Children for every     • Board                  ○ Figma kit
  graph                  • Score
• Comark parity
```

## spec

```
TYPE

Family    Geist Mono
Size      14 / 21
Tracking  +0.02em
Figures   tabular
Accent    --graph-accent
```

## check

```
LAUNCH

[x] freeze tokens
[x] ship registry json
[ ] write the postmortem
    still open
```

## diff

```
BUNDLE

  vendor       84 kb
+ app          31 kb
- sourcemaps   12 kb
────────────────────
  shipped     103 kb
```

## table

```
WHAT THE RESEARCH COST

Agent                 Tokens  Tool calls  Time
──────────────────────────────────────────────
Inks and paper       115,207         120   16m
Overprint and drift  135,218         164   16m
Naming the patterns  186,716         112   18m
──────────────────────────────────────────────
Total                437,141         396  ~50m
```

## sheet

```
RFC

Item              Owner  Status
───────────────────────────────
Scope
CLI copies files  priya  done
Docs previews     jon    now

Out of scope
npm package       —      later
Figma kit         —      later
```

## compare

```
PLANS

                Solo  Studio
────────────────────────────
Registry         yes     yes
Accent picker    yes     yes
Private source    no     yes
Price             $0     $24
```

## matrix

```
DETECT

     Pos  Neg
─────────────
Pos   41    3
Neg    2   54
```

## invoice

```
INVOICE 0041

From                                 Bill to
mdxcn                                Acme Studio
kshv.me                              14 Market Street
GSTIN 29AXXXXX1234Z5                 San Francisco, CA

No.     0041
Issued  Mar 12, 2026
Due     Apr 11, 2026

Description    Qty   Rate  Amount
─────────────────────────────────
Design system    1  4,200   4,200
Motion pass      1  1,800   1,800
Docs rewrite    8h    180   1,440

────────────────────────────────────────
Subtotal    7,440
Tax             0
Amount due  7,440

Net 30. Wire to the account on file.
```

## frame

```
Release note

┌──────────────────────────┐
│ [x] freeze tokens        │
│ [ ] write the postmortem │
│     still open           │
└──────────────────────────┘
```

## stat

```
THIS WEEK

12,400  docs
 4,100  copies
   860  shipped
```

## kpi

```
READS

12,400
this week  +18%

▂▃▃▃▅▄▅▅▆▆▇█
Low 4, high 14, last 14
```

## rank

```
ROUTES

/docs     ■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■  12,400
/install  ■■■■■■■■■■■■■                              4,100
/plot     ■■■                                          860
/rank     ■                                            420
```

## funnel

```
INSTALL

docs  ■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■  12,400
copy  ■■■■■■■■■■■■■···························   4,100  33.1%
ship  ■■■·····································     860   6.9%
```

## slope

```
TRAFFIC

2025 → 2026, change

docs  8,200 → 12,400  +4,200
copy  5,100 →  4,100  -1,000
ship    640 →    860    +220
```

## bullet

```
BUDGET

Design  ■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■│■  42 / 40
Motion  ■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■·········│  18 / 24
Docs    ■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■·········│   9 / 12

│ target
```

## score

```
REVIEW

Performance    ●●●●○                                       4/5
Accessibility  ●●●●●                                       5/5
Docs ◂         ●●◐○○                                     2.5/5
```

## waterfall

```
MARGIN

Revenue  ■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■  48
Refunds  ···································■■■■■  -6
Hosting  ································■■■·····  -4
Profit   ■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■········  38
```

## stack

```
BUNDLE

marketing
███████████████████▄▄▄▄▄▄▄▄▄░░░░░░░░░░░░
█ js 48  ▄ css 22  ░ images 30

docs
███████████▄▄▄▄▄▄▄░░░░░░░░░░░░░░░░░░░░░░
█ js 28  ▄ css 18  ░ images 54
```

## spark

```
LATENCY

▂▂▃▂▅▄▆▆▇▅█▆
Low 2, high 10, last 8
12 readings
```

## plot

```
P95

9 ⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢀⡀⠀⠀⠀⠀⠀⠀⠀⠀⡠⠊⠑⠢⢄⡀
  ⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢀⡠⠒⠤⠤⣀⣀⠀⢀⡠⠔⠊⠁⠈⠑⢄⡀⠀⠀⠀⢀⠎⠀⠀⠀⠀⠀⠈⠑⠒⠤⠤⣀⣀
  ⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢀⣀⠀⠀⠀⠀⠀⠀⢀⠔⠁⠀⠀⠀⠀⠀⠀⠉⠁⠀⠀⠀⠀⠀⠀⠀⠈⠢⢄⠔⠁⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠉
  ⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢀⡠⠔⠊⠁⠀⠉⠉⠒⠒⠤⠊⠁
2 ⣀⠤⠤⠒⠒⠉⠉⠉⠉⠉⠉⠁
  jan                                                      dec

Low 2, high 9, last 6
```

## meter

```
SHIPPED

■■■■■■■■■■■■■■■■■■■■■■···········  67%
characters, not a progress bar
```

## waffle

```
COVERAGE

■ ■ ■ ■ ■ ■ ■ ■ ■ ■
■ ■ ■ ■ ■ ■ ■ ■ ■ ■
■ ■ ■ ■ ■ ■ ■ ■ ■ ■
■ ■ ■ ■ ■ ■ ■ ■ ■ ■
■ ■ ■ ■ ■ ■ ■ ■ ■ ■
■ ■ ■ ■ ■ ■ ■ ■ ■ ■
■ ■ ■ ■ ■ ■ ■ ■ ■ ■
■ ■ ■ · · · · · · ·
· · · · · · · · · ·
· · · · · · · · · ·
73%
73 of 100 tests green
```

## cells

```
TWO WAYS TO LEARN

fragments
■ · ■ · ·
· ■ · ■ ·
■ · · · ■

a system
■ ■ ■ ■ ■
■ ■ ■ ■ ■
■ ■ ■ ■ ■
```

## bars

```
THROUGHPUT

before      after
  ▂   █       ▂   █
  █ ▃ █       █ ▃ █
▅ █ █ █ ▅   ▅ █ █ █ ▅
█ █ █ █ █   █ █ █ █ █
2 4 3 5 2   2 4 3 5 2
```

## heatmap

```
DEPLOYS

     0  4  8 12 16 20
Mon  ·  ▂  ▄  ▆  ▄  ▂
Tue  ·  ·  ▄  ▆  ▄  ▂
Wed  ▂  ·  ▄  █  ▄  ▂
Thu  ·  ▂  ▄  ▆  ▆  ▂
Fri  ·  ▂  ▂  ▄  ▂  ·
Sat  ·  ·  ▂  ·  ·  ·
Sun  ·  ·  ·  ▂  ·  ·

· 0  ▂ 1-3  ▄ 4-6  ▆ 7-9  █ 10-12
```

## activity

```
SHIPPED

Jun 1, 2026 to Jun 7, 2026
Mon ▂
Tue ▆
Wed ·
Thu █
Fri ▄
Sat ·
Sun ·

· 0  ▂ 1-3  ▄ 4-6  ▆ 7-9  █ 10-12

Total 26, most 12 on Jun 4, 2026

First week of June
```

## uptime

```
API

█████▄██▁▁████
Aug 14 to Aug 27

78.6% up
█ up 11  ▄ slow 1  ▁ down 2
```

## gantt

```
LAUNCH

design                         100% done
■■■■■■■■■■■■■■··························
0% to 35%

build                           55% done
········■■■■■■■■■■■■░░░░░░░░░░··········
20% to 75%

docs                            20% done
······················■■■░░░░░░░░░░░····
55% to 90%

ship                             0% done
··································░░░░░░
85% to 100%

review
····································════
90% to 100%

■ done  ░ left  ═ scheduled, % unknown
Now: 58%
Scale: q1, q2, q3, q4
```

## calendar

```
SHIP WEEK

March 2026

 Su  Mo  Tu  We  Th  Fr  Sa
  1   2   3   4   5   6   7
  8   9  10  11  12* 13  14
 15 [16] 17  18* 19  20  21
 22  23  24  25  26  27  28
 29  30  31

16    today
12 ◂  launch
18    retro
```

## timer

```
INCIDENT

2d 5h 12m
api

Since  2026-08-27 08:00 UTC
As of  2026-08-29 13:12 UTC
```

## countdown

```
FREEZE

2d 6h 0m
until launch

Ends   2027-01-01 00:00 UTC
As of  2026-12-29 18:00 UTC
```

## panels

```
SHOP

╭─ ORDERS ────────────────────────╮ ╭─ OPEN ───────────────────────────╮
│ ▀█  ▀▀█ █▀█                     │ │ █▀█                              │
│  █  █▀▀ █▀█                     │ │ ▀▀█                              │
│ ▀▀▀ ▀▀▀ ▀▀▀                     │ │ ▀▀▀                              │
│                                 │ │                                  │
│ today                           │ │ to pack                          │
╰─────────────────────────────────╯ ╰──────────────────────────────────╯
╭─ BY COUNTRY ───────────────────────────╮ ╭─ NEXT ────────────────────╮
│ Romania  ■■■■■■■■■■■■■■■■■■■■■■■■■  71 │ │ • Pack the 9 open orders  │
│ Germany  ■■■■■■■■■■■■■              38 │ │ • Reply to Ana            │
│ Spain    ■■■■■■■                    19 │ │                           │
╰────────────────────────────────────────╯ ╰───────────────────────────╯
```

## flame

```
ONE REQUEST

┌──────────────────────────────────────────────────────────────────────┐
│ total  1,240 ms                                                      │
├──────────────────────────────────────────────┬─────────────────┬─────┤
│ fetch  820 ms  66.1%                         │ parse  310 ms   │save │
├─────────┬──────────────────────────────┬─────┼────────────┬────┼─────┘
│ connect │ wait  540 ms  43.5%          │body │ read       │ 1  │
└─────────┴──────────────────────────────┴─────┴────────────┴────┘

1  extract  90 ms  7.3%
   connect  180 ms  14.5%
   body  100 ms  8.1%
   read  220 ms  17.7%
   save  110 ms  8.9%
```

## day

```
WEDNESDAY

09:30 ┌────────────────────────────────────┐
      │ Dentist                            │
10:15 └────────────────────────────────────┘
      15 min free
10:30 ┌────────────────────────────────────┐
      │ Deep work                          │
      │ Phone off                          │
      │                                    │
13:00 └────────────────────────────────────┘
      1 h free
14:00 ┌────────────────────────────────────┐
      │ Call with Ana                      │
      │ Bring the price list               │
15:00 └────────────────────────────────────┘
      5 h free
20:00 ┌────────────────────────────────────┐
      │ Dinner                             │
      │                                    │
22:00 └────────────────────────────────────┘

6 h 15 min free between 09:30 and 22:00
```

## overlap

```
WHICH TOOL READS WHICH PAGE

A B C
● ● ●  ■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■  52  all three
● ● ○  ■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■          41
● ○ ○  ■■■■■■■■■■■■■■■■■■■■■■■■■■■■■             38  only Tool A
○ ○ ○  ■■■■■■■■■■                                13  none of them
○ ● ●  ■■■■■                                      6

A  Tool A  131 in all
B  Tool B  99 in all
C  Tool C  58 in all
```

## ridge

```
RESPONSE TIME

Mon  ▂▃▃▄▄▆▆██▇▅▄▃▂▂▂▁▁▁▁▂▂▂▂▂▂▁▂▂▂▂▃▃▂▂▃▃▃▂▂▂▃▂▂▁▁▂▂    214 ms
Tue  ▃▄▆█▆▆███▇▆▃▂▂▂▁▁▁▂▂▂▁▂▂▂▂▂▃▃▄▄▄▄▃▂▃▃▃▃▃▃▃▂▂▃▃▂▂    218 ms
Wed  ▁▁▁▁▂▃▃▂▃▃▃▂▂▂▂▁▁▂▂▂▃▄▃▁▁▂▃▃▃▆██▆▆▇▇▇▇▇▆▄▃▂▂▁▁▁▁  605.5 ms
Thu  ▁▃▆▆▇█▇▅▅▆▆▆▆▃▁▁▁▁▁▁▁▂▂▂▁▁▂▂▂▂▂▃▃▂▂▃▄▃▃▂▁▁▂▂▂▂▁▁    227 ms
     63                                        867 ms

Taller means more often. The number is the median.
```

## big

```
READS

▀█  ▀▀█   █ █ █▀█ █▀█
 █  █▀▀   ▀▀█ █ █ █ █
▀▀▀ ▀▀▀ ▌   ▀ ▀▀▀ ▀▀▀

this week  +18%
```

## columns

```
READS PER DAY

                  27
      19          ███   22
      ▂▂▂         ███   ▇▇▇
12    ███         ███   ███
▅▅▅   ███    8    ███   ███
███   ███   ▆▆▆   ███   ███
███   ███   ███   ███   ███
───────────────────────────
Mon   Tue   Wed   Thu   Fri
```

## quadrant

```
WHAT TO BUILD

                           useful
DO NOW                        │                          PLAN
            1                 │                  3
                              │
                        4     │
                              │
easy ─────────────────────────┼───────────────────────── hard
         2                    │
                              │
                              │                        5
                              │
MAYBE                         │                          SKIP
                         less useful

1  Search
2  Dark mode
3  Offline sync
4  Export to CSV
5  Plugin store
```

## treemap

```
DISK

┌────────────────────────────────┬──────────────┬──────────────────────┐
│ Videos                         │ Docker       │ Projects             │
│ 212 GB  46.1%                  │ 96 GB  20.9% │ 74 GB  16.1%         │
│                                │              │                      │
│                                │              │                      │
│                                │              │                      │
│                                │              │                      │
│                                │              │                      │
│                                │              ├───────────┬──────────┤
│                                │              │ Photos    │ Cache    │
│                                │              │ 41 GB     │ 28 GB    │
│                                │              │           │          │
│                                │              │           │          │
│                                │              │           │          │
│                                │              │           ├──────────┤
│                                │              │           │Mail  9 GB│
└────────────────────────────────┴──────────────┴───────────┴──────────┘
```

## sequence

```
LOGIN

App        API          DB
 │          │            │
 │ sign in  │            │
 ├─────────►│            │
 │          │            │
 │          │ find user  │
 │          ├───────────►│
 │          │            │
 │          │ user 42    │
 │          │◄╌╌╌╌╌╌╌╌╌╌╌┤
 │          │            │
 │ token    │            │
 │◄╌╌╌╌╌╌╌╌╌┤            │
 │          │            │
```

## candles

```
ACME

119 ┤                   █
    │               │   █
    │             │ │ █ █
    │             █ ▒ █
    │   █ ▒     │ █   │
    │ █ █ ▒ │   █ █
    │ █ │ ▒ ▒ █ █
    │ │     ▒ █ │
 95 ┤       │ │
1 Dec to 12 Dec

█ up  ▒ down
Open 100  high 119  low 95  last 118  +18 (+18%)
```

## spread

```
RESPONSE TIME

HTTP         ├▒┃▒─────┤                            160 ms  (120 to 340)
Browser                  ├───▒▒▒▒┃▒▒▒▒──────────┤  600 ms  (410 to 980)
Cached   ├┃─┤                                       31 ms  (20 to 90)
         20                                   980

┃ median  ▒ middle half  ├─┤ all
```

## branches

```
HISTORY

●    Release 1.2 (main)
●─╮  Merge login
● │  Fix the logo
│ ●  Add password reset (login)
│ ●  Add the login form
├─╯
●    First version
```

## track

```
ORDER 1042

        ●━━━━━━━━━━━━━━━━━●━━━━━━━━━━━━━━━━━◉╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌○
     Ordered            Packed          On the way        Delivered
       Mon               Tue              today              Fri
```

## qr

```
SCAN ME

█████████████████████████████
█████████████████████████████
████ ▄▄▄▄▄ █▄▀████ ▄▄▄▄▄ ████
████ █   █ █ ▄ ▀▀█ █   █ ████
████ █▄▄▄█ █▄▄█ ▄█ █▄▄▄█ ████
████▄▄▄▄▄▄▄█▄█▄▀ █▄▄▄▄▄▄▄████
████▄  ▄██▄█ █▄▄▄ ▀▀   ▀ ████
████ █▀  █▄  █▄▄▀▄█▀█ █ ▄████
█████▄█▄▄█▄█▀▄▄ ▀▀▄█ ▄██▄████
████ ▄▄▄▄▄ ██▄█ █▀█▀ ▀▀▀█████
████ █   █ █▀██▄▀██▀▄█▄█▄████
████ █▄▄▄█ █ ▀  ▄▀▀ ▀█▄█▀████
████▄▄▄▄▄▄▄█▄▄██▄█▄█▄▄▄██████
█████████████████████████████
▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀

https://mdxcn.dev
Opens the MDXCN docs
```

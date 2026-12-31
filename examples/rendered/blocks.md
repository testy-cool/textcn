# Blocks

## agents

What a group of agents or people is doing: who waits for you, who works, what is done. Also how much of each limit is used.

```
AGENTS AT 14:20

╭─ NEEDS YOU (1) ──────────────────────────────────────────────────────╮
│ Login fix  Should old sessions be signed out? (waiting 12 min)       │
╰──────────────────────────────────────────────────────────────────────╯
╭─ WORKING (2) ────────────────────────────────────────────────────────╮
│ Search page  Adding filters by date (6 min)                          │
│ Docs         Rewriting the start guide (21 min)                      │
╰──────────────────────────────────────────────────────────────────────╯
╭─ DONE (2) ──────────────────────╮ ╭─ LIMITS ─────────────────────────╮
│ Import  Reads 40,000 rows in 3  │ │ Claude  ████████······ 56%       │
│         seconds                 │ │ GPT     ██████········ 43%       │
│ Tests   All 212 pass            │ │                                  │
╰─────────────────────────────────╯ ╰──────────────────────────────────╯

▸ Sign out old sessions?  yes / no
```

In WhatsApp:

```
AGENTS AT 14:20

NEEDS YOU (1) ──────────────
Login fix  Should old
           sessions be
           signed out?
           (waiting 12 min)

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
Claude  ██████···· 56%
GPT     ████······ 43%

▸ Sign out old sessions?
yes / no
```

## pull-request

A pull request on one screen: what it does, its checks, the files it changes and what you have to decide.

```
Filter the search results by date

#53  search-dates → main

╭─ WHAT IT DOES ───────────────────────────────────────────────────────╮
│ • Adds two date fields above the results                             │
│ • Remembers the last choice                                          │
╰──────────────────────────────────────────────────────────────────────╯
╭─ CHECKS, 1 FAILED ──────────────╮ ╭─ FILES  +191 -15 ────────────────╮
│ ✓ Tests                         │ │ search.tsx      +84 -12          │
│ ✓ Types                         │ │ dates.ts        +41 -0           │
│ ✕ Screenshots                   │ │ search.test.ts  +66 -3           │
│ ○ Deploy preview                │ │                                  │
╰─────────────────────────────────╯ ╰──────────────────────────────────╯

▸ Merge with the failed screenshot check?  yes / no
```

In WhatsApp:

```
Filter the search results by
date

#53  search-dates → main

WHAT IT DOES ───────────────
• Adds two date fields above
  the results
• Remembers the last choice

CHECKS, 1 FAILED ───────────
✓ Tests
✓ Types
✕ Screenshots
○ Deploy preview

FILES  +191 -15 ────────────
search.tsx      +84 -12
dates.ts        +41 -0
search.test.ts  +66 -3

▸ Merge with the failed
screenshot check?  yes / no
```

## status

Whether services are up: one line per service with its last days, then what went wrong.

```
SERVICES

Slow: Search

╭─ LAST 30 DAYS ───────────────────────────────────────────────────────╮
│ Website  ██████████████████████████████ 100% up                      │
│ API      ██████████████████▁████▄▄█████ 90% up                       │
│ Search   ··········███████████████████▄ 95% up                       │
│ Backups  ██████████████████████████████ 100% up                      │
╰──────────────────────────────────────────────────────────────────────╯
╭─ WHAT HAPPENED ──────────────────────────────────────────────────────╮
│ ✓ 19 Dec  API down for 40 minutes                                    │
│           The disk was full                                          │
│ ▸ today   Search answers slowly                                      │
╰──────────────────────────────────────────────────────────────────────╯
```

In WhatsApp:

```
SERVICES

Slow: Search

SERVICES ───────────────────
Website  100% up
API      90% up
Search   95% up
Backups  100% up

WHAT HAPPENED ──────────────
✓ 19 Dec  API down for 40
          minutes
          The disk was full
▸ today   Search answers
          slowly
```

## benchmark

Tools or models tested on the same cases: the best one, how many cases each passed, how long they took and what they cost.

```
SCRAPERS ON 150 PAGES

╭─ BEST ───────────────────╮ ╭─ PASSED, OF 150 ────────────────────────╮
│ █▀█ ▀▀█   ▀▀█ ▀ █        │ │ Tool A  ██████████████████████████  131 │
│ █▀█   █    ▀█ ▄▀         │ │ Tool B  ███████████████████          96 │
│ ▀▀▀   ▀ ▀ ▀▀▀ ▀ ▀        │ │ Tool C  ████████████                 58 │
│                          │ │                                         │
│ Tool A                   │ │                                         │
╰──────────────────────────╯ ╰─────────────────────────────────────────╯
╭─ TIME ───────────────────────────────────────────────────────────────╮
│ Tool A       ├─▒▒┃▒▒─────┤                          485 ms           │
│ Tool B  ▒┃▒─┤                                       130 ms           │
│ Tool C               ├───▒▒▒▒┃▒▒▒▒─────────────┤  1,045 ms           │
│                                                                      │
│ Tool A  320 to 900 ms                                                │
│ Tool B  90 to 260 ms                                                 │
│ Tool C  700 to 1,900 ms                                              │
│                                                                      │
│ ┃ median  ▒ middle half  ├─┤ all                                     │
╰──────────────────────────────────────────────────────────────────────╯
╭─ COST ──────────────────────────╮ ╭─ NOTE ───────────────────────────╮
│ Tool A  $0.40                   │ │ Made-up numbers. Each page       │
│ Tool B  free                    │ │ counts once.                     │
│ Tool C  free                    │ │                                  │
╰─────────────────────────────────╯ ╰──────────────────────────────────╯
```

In WhatsApp:

```
SCRAPERS ON 150 PAGES

BEST ───────────────────────
█▀█ ▀▀█   ▀▀█ ▀ █
█▀█   █    ▀█ ▄▀
▀▀▀   ▀ ▀ ▀▀▀ ▀ ▀

Tool A

PASSED, OF 150 ─────────────
Tool A  ███████████████  131
Tool B  ███████████       96
Tool C  ███████           58

TIME ───────────────────────
Tool A   ├┃─┤         485 ms
Tool B  ┃┤            130 ms
Tool C     ├▒┃▒──┤  1,045 ms

Tool A  320 to 900 ms
Tool B  90 to 260 ms
Tool C  700 to 1,900 ms

┃ median  ▒ middle half
├─┤ all

COST ───────────────────────
Tool A  $0.40
Tool B  free
Tool C  free

NOTE ───────────────────────
Made-up numbers. Each page
counts once.
```

## stock

One stock: the last price, its change, the candles, key facts and news.

```
ACME

╭─ LAST PRICE ────────────────────╮ ╭─ FACTS ──────────────────────────╮
│ ▀█  ▀█  █▀█                     │ │ Value        4.2 billion         │
│  █   █  █▀█                     │ │ P/E          18.4                │
│ ▀▀▀ ▀▀▀ ▀▀▀                     │ │ Dividend     1.9%                │
│                                 │ │ Next report  14 Feb              │
│ +5 (+4.4%)                      │ │                                  │
╰─────────────────────────────────╯ ╰──────────────────────────────────╯
╭─ CHART ────────────────────────────────╮ ╭─ NEWS ────────────────────╮
│ 119 ┤                   █              │ │ • Opens a second factory  │
│     │               │   █              │ │   in Cluj                 │
│     │             │ │ █ █              │ │ • Raises its forecast for │
│     │             █ ▒ █                │ │   next year               │
│     │   █ ▒     │ █   │                │ │                           │
│     │ █ █ ▒ │   █ █                    │ │                           │
│     │ █ │ ▒ ▒ █ █                      │ │                           │
│     │ │     ▒ █ │                      │ │                           │
│  95 ┤       │ │                        │ │                           │
│ 1 Dec to 12 Dec                        │ │                           │
│                                        │ │                           │
│ █ up  ▒ down                           │ │                           │
│ Open 100  high 119  low 95  last 118   │ │                           │
│ +18 (+18%)                             │ │                           │
╰────────────────────────────────────────╯ ╰───────────────────────────╯
```

In WhatsApp:

```
ACME

LAST PRICE ─────────────────
▀█  ▀█  █▀█
 █   █  █▀█
▀▀▀ ▀▀▀ ▀▀▀

+5 (+4.4%)

FACTS ──────────────────────
Value        4.2 billion
P/E          18.4
Dividend     1.9%
Next report  14 Feb

CHART ──────────────────────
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
Open 100  high 119  low 95
last 118  +18 (+18%)

NEWS ───────────────────────
• Opens a second factory in
  Cluj
• Raises its forecast for
  next year
```

## today

A day at a glance: a few numbers, what is planned at what time, and what is still to do.

```
WEDNESDAY, 31 DECEMBER

╭─ MEETINGS ──────────╮ ╭─ UNREAD ────────────╮ ╭─ STEPS ──────────────╮
│ ▀▀█                 │ │ ▀█  █ █             │ │ █▀▀   ▀▀█ █▀█ █▀█    │
│ █▀▀                 │ │  █  ▀▀█             │ │ █▀█   █▀▀ █ █ █ █    │
│ ▀▀▀                 │ │ ▀▀▀   ▀             │ │ ▀▀▀ █ ▀▀▀ ▀▀▀ ▀▀▀    │
╰─────────────────────╯ ╰─────────────────────╯ ╰──────────────────────╯
╭─ PLAN ──────────────────────────╮ ╭─ TO DO, 2 LEFT ──────────────────╮
│ ✓ 09:30  Dentist                │ │ [x] Send the invoice             │
│ ▸ 14:00  Call with Ana          │ │ [ ] Buy sparklers                │
│          Bring the price list   │ │ [ ] Back up the laptop           │
│ ○ 20:00  Dinner                 │ │                                  │
╰─────────────────────────────────╯ ╰──────────────────────────────────╯
```

In WhatsApp:

```
WEDNESDAY, 31 DECEMBER

NUMBERS ────────────────────
    2  MEETINGS
   14  UNREAD
6,200  STEPS

PLAN ───────────────────────
✓ 09:30  Dentist
▸ 14:00  Call with Ana
         Bring the price
         list
○ 20:00  Dinner

TO DO, 2 LEFT ──────────────
[x] Send the invoice
[ ] Buy sparklers
[ ] Back up the laptop
```

## release

A new version: its number, what was added, changed and fixed, and the commits behind it.

```
╭─ VERSION ───────────╮ ╭─ COMMITS ───────────╮ ╭─ FIXES ──────────────╮
│ ▀█    ▀▀█   █▀█     │ │ ▀▀█ █▀█             │ │ ▀█  ▀█               │
│  █    █▀▀   █ █     │ │  ▀█ █▀█             │ │  █   █               │
│ ▀▀▀ ▀ ▀▀▀ ▀ ▀▀▀     │ │ ▀▀▀ ▀▀▀             │ │ ▀▀▀ ▀▀▀              │
│                     │ │                     │ │                      │
│ 31 December         │ │                     │ │                      │
╰─────────────────────╯ ╰─────────────────────╯ ╰──────────────────────╯
╭─ ADDED ─────────────────────────╮ ╭─ FIXED ──────────────────────────╮
│ • Sign in with a link           │ │ • The logo on small screens      │
│ • Dark mode                     │ │ • Double emails after sign-up    │
╰─────────────────────────────────╯ ╰──────────────────────────────────╯
╭─ HISTORY ────────────────────────────────────────────────────────────╮
│ ●    Release 1.2 (main)                                              │
│ ●─╮  Merge login                                                     │
│ ● │  Fix the logo                                                    │
│ │ ●  Add password reset (login)                                      │
│ │ ●  Add the login form                                              │
│ ├─╯                                                                  │
│ ●    First version                                                   │
╰──────────────────────────────────────────────────────────────────────╯
```

In WhatsApp:

```
VERSION ────────────────────
▀█    ▀▀█   █▀█
 █    █▀▀   █ █
▀▀▀ ▀ ▀▀▀ ▀ ▀▀▀

31 December

NUMBERS ────────────────────
38  COMMITS
11  FIXES

ADDED ──────────────────────
• Sign in with a link
• Dark mode

FIXED ──────────────────────
• The logo on small screens
• Double emails after
  sign-up

HISTORY ────────────────────
●    Release 1.2 (main)
●─╮  Merge login
● │  Fix the logo
│ ●  Add password reset
│ │  (login)
│ ●  Add the login form
├─╯
●    First version
```

## machine

One computer: processor and memory now, what fills the disk, and what uses the most.

```
WORKSHOP PC

╭─ PROCESSOR ─────────────────────╮ ╭─ MEMORY ─────────────────────────╮
│ 43%                             │ │ ████████······ 60.6%             │
│                                 │ │ 19.4 of 32 GB                    │
│ ▁▂▂▂▅▇▇█▇▆▄▅                    │ │ 12.6 GB free                     │
│ Low 12, high 71, last 43        │ │                                  │
╰─────────────────────────────────╯ ╰──────────────────────────────────╯
╭─ DISK ───────────────────────────────────────────────────────────────╮
│ ┌──────────────────────────────┬─────────────┬──────────┬──────────┐ │
│ │ Videos                       │ Docker      │ Projects │ Photos   │ │
│ │ 212 GB  46.1%                │ 96 GB       │ 74 GB    │ 41 GB    │ │
│ │                              │             │          │          │ │
│ │                              │             │          │          │ │
│ │                              │             │          ├──────┬───┤ │
│ │                              │             │          │Cache │1  │ │
│ │                              │             │          │28 GB │   │ │
│ │                              │             │          │      │   │ │
│ │                              │             │          │      │   │ │
│ └──────────────────────────────┴─────────────┴──────────┴──────┴───┘ │
│                                                                      │
│ 1  Mail  9 GB  2%                                                    │
╰──────────────────────────────────────────────────────────────────────╯
╭─ USES THE MOST, IN % ────────────────────────────────────────────────╮
│ Browser  ████████████████████████████████████████  21                │
│ Docker   ███████████████████████                   12                │
│ Editor   ███████████                                6                │
╰──────────────────────────────────────────────────────────────────────╯
```

In WhatsApp:

```
WORKSHOP PC

PROCESSOR ──────────────────
43%

▁▂▂▂▅▇▇█▇▆▄▅
Low 12, high 71, last 43

MEMORY ─────────────────────
██████···· 60.6%
19.4 of 32 GB
12.6 GB free

DISK ───────────────────────
┌───────────┬──────────────┐
│ Videos    │ Docker       │
│ 212 GB    │ 96 GB  20.9% │
│           │              │
│           ├──────┬───────┤
│           │ 1    │Photos │
│           │      │41 GB  │
│           │      ├───┬───┤
│           │      │2  │3  │
│           │      │   │   │
└───────────┴──────┴───┴───┘

1  Projects  74 GB  16.1%
2  Cache  28 GB  6.1%
3  Mail  9 GB  2%

USES THE MOST, IN % ────────
Browser  ███████████████  21
Docker   █████████        12
Editor   ████              6
```

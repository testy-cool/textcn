# accessible preset for WhatsApp

## workout-tracker recipe

```
Workout log (sample data)

How far along
95%
142.5 of 150 kg deadlift

In total
69  sessions reported
65  different days with a
    workout, counted from
    the dates
52  minutes on average

These two numbers are 4
apart. This may be fine.

Days with a workout
September 2026
  16 days: 2, 3, 4, 5, 7,
  11, 12, 13, 17, 18, 19,
  20, 21, 24, 25, 26

October 2026
  18 days: 1, 2, 3, 4, 8, 9,
  13, 14, 18, 19, 20, 21,
  22, 24, 25, 29, 30, 31

November 2026
  17 days: 4, 5, 6, 7, 9,
  10, 12, 14, 17, 18, 19,
  23, 24, 25, 28, 29, 30

December 2026
  14 days: 2, 3, 5, 7, 11,
  12, 14, 15, 16, 18, 19,
  20, 21, 22

Amount per month (kg)
September  41,250
October    48,312.5
November   45,980
December   38,407.5

Big moments
Done: Oct 4   First 5 km run
Done: Nov 21  100 kg squat
Next: Mar 1   150 kg
              deadlift
```

## callout

```
Warning

The CLI copies files into
`registry/default`. Edit the
source — there is nothing to
update later.
```

## quote

```
"A thousand barely audible
voices all singing in tune."
By Paul Graham, Taste for
   Makers
```

## steps

```
Install

Done: 1. Copy the source
         Run the shadcn CLI.

Now: 2. Register it
        Add it to the
        components map.

Next: 3. Write
         Use it between
         paragraphs.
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
- Board, Score, Chat, Env,
  Endpoint, Keys, FAQ

Changed
- Every graph reads Markdown
  children

Fixed
- Overridden tags in
  mdx-components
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

Chosen: Postgres
        we already run it
Rejected: Mongo
          no joins we trust
Open: SQLite
      fine until the second
      writer

Revisit if writes pass 2k a
second.
```

## chat

```
Session

you    which graph shows a
       rollback?
agent  Timeline. Bold the
       rollback row.
you    and on GitHub?
agent  Paste the fenced
       ASCII.
```

## env

```
.env

DATABASE_URL (required)
  postgres://localhost:5432/
  app
  Postgres connection
  string.

ANALYTICS_ID
  (empty)
  Leave empty to turn
  analytics off
```

## endpoint

```
Endpoint

GET /api/v1/components/:slug
One component from the
catalog.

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

⌘K (highlighted)
  search the docs
Ctrl+Shift+P
  command palette
g then d
  go to docs
```

## faq

```
FAQ

Is this an npm package?
  No. The CLI copies the
  source.

Does it need MDX?
  No. Comark reads blocks
  from plain .md.
```

## flow

```
OPTIMISTIC UI

tap then server then update

     tap
then update (now)
then server syncs
```

## timeline

```
SHIPPED

-     Mar 12  CLI copies the
              files
Now:  Mar 18  Docs, live
              previews
Next: Apr 02  Registry
              listed
```

## tree

```
REGISTRY

1 registry/default
1.1 graph-frame
1.1.1 graph-frame.tsx  ui
1.1.2 graph-motion.ts  lib
1.2 graph-tree
1.2.1 graph-tree.tsx
(highlighted)  ui
```

## board

```
ROADMAP

Now (2)
Now: Children for every
     graph
- Comark parity

Next (2)
- Board
- Score

Later (1)
Next: Figma kit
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

Done: freeze tokens
Done: ship registry json
To do: write the postmortem
       still open
```

## diff

```
BUNDLE

         vendor       84 kb
Added:   app          31 kb
Removed: sourcemaps   12 kb

         shipped     103 kb
```

## table

```
WHAT THE RESEARCH COST

Agent: Inks and paper
  Tokens      115,207
  Tool calls  120
  Time        16m

Agent: Overprint and drift
  Tokens      135,218
  Tool calls  164
  Time        16m

Agent: Naming the patterns
  Tokens      186,716
  Tool calls  112
  Time        18m


Agent: Total
  Tokens      437,141
  Tool calls  396
  Time        ~50m
```

## sheet

```
RFC

Scope

Item: CLI copies files
  Owner   priya
  Status  done

Item: Docs previews
  Owner   jon
  Status  now

Out of scope

Item: npm package
  Owner   —
  Status  later

Item: Figma kit
  Owner   —
  Status  later
```

## compare

```
PLANS

Registry
  Solo    yes
  Studio  yes

Accent picker
  Solo    yes
  Studio  yes

Private source
  Solo    no
  Studio  yes

Price
  Solo    $0
  Studio  $24
```

## matrix

```
DETECT

Pos
  Pos  41
  Neg  3

Neg
  Pos  2
  Neg  54
```

## invoice

```
INVOICE 0041

From
mdxcn
kshv.me
GSTIN 29AXXXXX1234Z5

Bill to
Acme Studio
14 Market Street
San Francisco, CA

No.     0041
Issued  Mar 12, 2026
Due     Apr 11, 2026

Description: Design system
  Qty     1
  Rate    4,200
  Amount  4,200

Description: Motion pass
  Qty     1
  Rate    1,800
  Amount  1,800

Description: Docs rewrite
  Qty     8h
  Rate    180
  Amount  1,440


Subtotal    7,440
Tax             0
Amount due  7,440

Net 30. Wire to the account
on file.
```

## frame

```
Release note

Done: freeze tokens
To do: write the postmortem
       still open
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

From first to last: 4, 5, 5,
6, 8, 7, 9, 8, 11, 10, 12,
14
Lowest 4, highest 14, latest
14
```

## rank

```
ROUTES

/docs     12,400
/install  4,100
/plot     860
/rank     420
```

## funnel

```
INSTALL

docs  12,400
copy  4,100  33.1%
ship  860   6.9%
```

## slope

```
TRAFFIC

2025 to 2026, change

docs
  8,200 to 12,400  +4,200
copy
  5,100 to 4,100  -1,000
ship
  640 to 860  +220
```

## bullet

```
BUDGET

Design  42 of 40
Motion  18 of 24
Docs    9 of 12
```

## score

```
REVIEW

Performance
  4 of 5
Accessibility
  5 of 5
Docs (highlighted)
  2.5 of 5
```

## waterfall

```
MARGIN

Revenue  48
Refunds  -6
Hosting  -4
Profit   38
```

## stack

```
BUNDLE

marketing
js      48
css     22
images  30

docs
js      28
css     18
images  54
```

## spark

```
LATENCY

From first to last: 2, 3, 4,
3, 6, 5, 8, 7, 9, 6, 10, 8
Lowest 2, highest 10, latest
8
12 readings
```

## plot

```
P95

1   2
2   3
3   3
4   5
5   4
6   7
7   6
8   8
9   5
10  9
11  7
12  6

X axis: jan, dec
Lowest 2, highest 9, latest
6
```

## meter

```
SHIPPED

67%
characters, not a progress
bar
```

## waffle

```
COVERAGE

73%
73 of 100 tests green
```

## cells

```
TWO WAYS TO LEARN

fragments
  Row 1, 5 cells: filled 1,
  3
  Row 2, 5 cells: filled 2,
  4
  Row 3, 5 cells: filled 1,
  5

a system
  Row 1, 5 cells: filled 1,
  2, 3, 4, 5
  Row 2, 5 cells: filled 1,
  2, 3, 4, 5
  Row 3, 5 cells: filled 1,
  2, 3, 4, 5
```

## bars

```
THROUGHPUT

before      after
2 4 3 5 2   2 4 3 5 2
```

## heatmap

```
DEPLOYS

Mon
  0   0
  4   1
  8   4
  12  8
  16  6
  20  1

Tue
  0   0
  4   0
  8   5
  12  9
  16  4
  20  2

Wed
  0   1
  4   0
  8   6
  12  12
  16  5
  20  1

Thu
  0   0
  4   2
  8   4
  12  7
  16  8
  20  3

Fri
  0   0
  4   1
  8   3
  12  5
  16  2
  20  0

Sat
  0   0
  4   0
  8   1
  12  0
  16  0
  20  0

Sun
  0   0
  4   0
  8   0
  12  1
  16  0
  20  0
```

## activity

```
SHIPPED

Jun 1, 2026  3
Jun 2, 2026  7
Jun 3, 2026  0
Jun 4, 2026  12
Jun 5, 2026  4
Jun 6, 2026  0
Jun 7, 2026  0

Total 26, most 12 on Jun 4,
2026

First week of June
```

## uptime

```
API

Day 1 to 5: up
Day 6: slow
Day 7 to 8: up
Day 9 to 10: down
Day 11 to 14: up
Aug 14 to Aug 27

78.6% up
up 11  slow 1  down 2
```

## gantt

```
LAUNCH

design             100% done
0% to 35%

build               55% done
20% to 75%

docs                20% done
55% to 90%

ship                 0% done
85% to 100%

review             % unknown
90% to 100%

Now: 58%
Scale: q1, q2, q3, q4
```

## calendar

```
SHIP WEEK

March 2026
today   16
launch  12 (highlighted)
retro   18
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

ORDERS
128
today

OPEN
9
to pack

BY COUNTRY
Romania  71
Germany  38
Spain    19

NEXT
- Pack the 9 open orders
- Reply to Ana
```

## flame

```
ONE REQUEST

1 total  1,240 ms
1.1 fetch  820 ms  66.1%
1.1.1 connect  180 ms  14.5%
1.1.2 wait  540 ms  43.5%
1.1.3 body  100 ms  8.1%
1.2 parse  310 ms  25%
1.2.1 read  220 ms  17.7%
1.2.2 extract  90 ms  7.3%
1.3 save  110 ms  8.9%
```

## day

```
WEDNESDAY

09:30 to 10:15
  Dentist
15 min free
10:30 to 13:00
  Deep work
  Phone off
1 h free
14:00 to 15:00
  Call with Ana
  Bring the price list
5 h free
20:00 to 22:00
  Dinner

6 h 15 min free between
09:30 and 22:00
```

## overlap

```
WHICH TOOL READS WHICH PAGE

Tool A + Tool B + Tool C: 52
(all three)
Tool A + Tool B: 41
Tool A: 38 (only Tool A)
none: 13 (none of them)
Tool B + Tool C: 6

Tool A  131 in all
Tool B  99 in all
Tool C  58 in all
```

## ridge

```
RESPONSE TIME

Mon  median 214 ms, 95 to
     867 ms
Tue  median 218 ms, 63 to
     854 ms
Wed  median 605.5 ms, 148 to
     769 ms
Thu  median 227 ms, 99 to
     807 ms
```

## big

```
READS

12,400
this week  +18%
```

## columns

```
READS PER DAY

Mon  12
Tue  19
Wed  8
Thu  27
Fri  22
```

## quadrant

```
WHAT TO BUILD

x: 0 easy to 10 hard
y: 0 less useful to 10
useful

DO NOW
  Search (x 2, y 9)
  Export to CSV (x 4, y 6.5)

PLAN
  Offline sync (x 8, y 8)

MAYBE
  Dark mode (x 1.5, y 4)

SKIP
  Plugin store (x 9, y 2)
```

## treemap

```
DISK

Videos    212 GB  46.1%
Docker    96 GB  20.9%
Projects  74 GB  16.1%
Photos    41 GB  8.9%
Cache     28 GB  6.1%
Mail      9 GB  2%
```

## sequence

```
LOGIN

1. App then API
   sign in
2. API then DB
   find user
3. DB then API
   user 42
4. API then App
   token
```

## candles

```
ACME

1: open 100, high 104, low
98, close 103
2: open 103, high 107, low
102, close 106
3: open 106, high 108, low
101, close 102
4: open 102, high 103, low
96, close 97
5: open 97, high 101, low
95, close 100
6: open 100, high 106, low
99, close 105
7: open 105, high 112, low
104, close 111
8: open 111, high 115, low
109, close 110
9: open 110, high 114, low
108, close 113
10: open 113, high 119, low
112, close 118

1 Dec to 12 Dec

Open 100  high 119  low 95
last 118  +18 (+18%)
```

## spread

```
RESPONSE TIME

Median
HTTP     160 ms
Browser  600 ms
Cached   31 ms

Lowest to highest
HTTP     120 to 340 ms
Browser  410 to 980 ms
Cached   20 to 90 ms
```

## branches

```
HISTORY

- Release 1.2 (main)
- Merge login, merges login
- Fix the logo
- Add password reset (login)
- Add the login form
- First version
```

## track

```
ORDER 1042

Done: Ordered
      Mon
Done: Packed
      Tue
Now: On the way
     today
Next: Delivered
      Fri
```

## qr

```
SCAN ME

https://mdxcn.dev
Opens the MDXCN docs
```

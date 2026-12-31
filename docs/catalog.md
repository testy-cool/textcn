# Component map

All 47 entries of the MDXCN catalog, read on 2026-12-29, have a text renderer. No component is excluded.
Required props are bold. `textcn schema <name>` prints the full shape and `textcn example <name>` prints working input.

| MDXCN | textcn | In text | Props |
| --- | --- | --- | --- |
| Callout | `callout` | Kind and optional title on the first line | **body**, title, type |
| Quote | `quote` | Quotation marks, then author and source | **body**, title, by, source |
| Steps | `steps` | Numbered, with done, now and next marks | **items**, title |
| Terminal | `terminal` | Lines exactly as typed. Long ones are not broken | **lines**, title |
| Changelog | `changelog` | Items grouped under Added, Changed, Fixed and so on | **version**, **items**, title, date |
| Annotate | `annotate` | Code exactly as given, with its numbered comments, then the notes | **code**, **notes**, title |
| Decision | `decision` | Chosen, rejected and open options, each with its reason | **options**, title, status, date, note |
| Chat | `chat` | Speaker column. Repeated speakers share one name | **messages**, title |
| Env | `env` | Marks required variables. Hides values that look secret | **vars**, title |
| Endpoint | `endpoint` | Route, parameters, request and response. Payload lines are not broken, so they parse | **method**, **path**, title, description, request, response, params |
| Keys | `keys` | Key names without drawn keycaps | **items**, title |
| Faq | `faq` | Question, then the indented answer | **items**, title |
| GraphFlow | `flow` | One line when it fits, otherwise one step per line | **rows**, title |
| GraphTimeline | `timeline` | Date column with done, now and next marks | **events**, title |
| GraphTree | `tree` | Branch lines that narrow with depth, numbered outline when very deep | **nodes**, title |
| GraphGantt | `gantt` | Bar, percentage done and exact range per task. Unknown progress has its own mark. Takes ISO dates too | **items**, title, progress, ticks |
| GraphBoard | `board` | Sections in chat, side by side from 60 columns | **columns**, title |
| GraphStat | `stat` | Right-aligned numbers with labels | **items**, title |
| GraphSpec | `spec` | Aligned label and value rows | **rows**, title |
| GraphCheck | `check` | Checkboxes with notes and sub-tasks, numbered levels when very deep | **items**, title |
| GraphDiff | `diff` | Plus and minus rows with aligned values and a total | **rows**, title, footer |
| GraphKpi | `kpi` | Number, context, sparkline and its range | **value**, title, label, hint, data |
| GraphTable | `table` | Aligned columns, or one labelled record per row when too narrow | **headers**, **rows**, title, align, footer |
| GraphSheet | `sheet` | Table with titled sections, same narrow layout | **headers**, **sections**, title, align |
| GraphCompare | `compare` | Yes and no as words | **columns**, **rows**, title |
| GraphMatrix | `matrix` | Exact numbers with labels on both axes | **columns**, **rows**, title |
| GraphInvoice | `invoice` | Parties, details, items and totals as given | **from**, **to**, **items**, **totals**, title, meta, note |
| GraphRank | `rank` | Sorted bars with exact values, or in the given order | **items**, title, palette, order, max |
| GraphFunnel | `funnel` | Bars with values and share of the first step | **steps**, title, palette |
| GraphSlope | `slope` | Before, after and the exact difference | **items**, title, fromLabel, toLabel |
| GraphBullet | `bullet` | Bar with a target marker. A miss never touches the marker | **items**, title |
| GraphScore | `score` | Dots with halves up to 10, a bar above that | **items**, title |
| GraphWaterfall | `waterfall` | Floating bars. Says so when the result differs from the steps | **items**, title |
| GraphStack | `stack` | One bar per row with a value for each part | **rows**, title, palette |
| GraphSpark | `spark` | Block characters plus low, high and last | **data**, title, caption |
| GraphPlot | `plot` | Braille line or area chart with axis labels | **data**, title, labels, caption, style, height, values |
| GraphMeter | `meter` | Bar and percentage | **value**, title, caption |
| GraphWaffle | `waffle` | 100 cells and the percentage | **value**, title, caption |
| GraphCells | `cells` | Filled and empty cells. Rows too long for the line split into column ranges | **items**, title |
| GraphBars | `bars` | Two column charts on one shared scale, with values | **from**, **to**, title |
| GraphHeatmap | `heatmap` | Height shows the level, with a numeric key | **columns**, **rows**, title, palette |
| GraphActivity | `activity` | Weekday by week grid, key, total and busiest day | **days**, title, palette, weekStartsOn, caption |
| GraphUptime | `uptime` | One mark per day, share up and day counts | **days**, title, from, to |
| GraphCalendar | `calendar` | Month grid with star, bracket or circled marks and the labels below. One row per weekday under 21 columns | **year**, **month**, title, weekStartsOn, today, marks, marker, compact, weekdays |
| GraphTimer | `timer` | Snapshot with its start and the time it was taken | title, kind, at, now, caption |
| GraphCountdown | `countdown` | Snapshot with its end and the time it was taken | **to**, title, now, done, caption |
| Graph | `frame` | Optional rule or box around text or another component. A box around a component becomes a rule below 16 columns, and always around code | title, text, child, frame |

## Added by textcn

MDXCN has no counterpart for these.

| textcn | In text | Props |
| --- | --- | --- |
| `panels` | Any components in boxes, side by side in a wide message and below each other in a narrow one | **rows**, title |
| `flame` | What a total is made of, nested parts under their whole | **label**, **value**, **children**, title, unit |
| `day` | Appointments as long as they last, with the free time between them | **events**, title |
| `overlap` | How many things belong to which combination of groups | **sets**, **rows**, title |
| `ridge` | The shape of many measurements, one row per group | **items**, title, unit |
| `big` | One number in large digits | **value**, title, label, hint |
| `columns` | Tall columns with the value on top | **items**, title, height |
| `quadrant` | Items placed on two scales, such as easy to hard and less to more useful | **items**, title, max, left, right, top, bottom, corners |
| `treemap` | Boxes sized by their share of the whole | **items**, title, unit, height |
| `sequence` | Who calls whom, from top to bottom | **steps**, title, actors |
| `candles` | Prices with open, high, low and close | **candles**, title, labels, height |
| `spread` | Lowest, median and highest of many measurements | **items**, title, unit |
| `branches` | Commits and merges, newest first, like git log --graph | **commits**, title |
| `track` | Stops on a line: passed, here and ahead | **stops**, title |
| `qr` | A code to scan with a phone, with the link under it | **text**, title, caption, on |

## Left out because it is not text

- React, MDX, Comark and Knap wrappers, and the shadcn installer.
- Color and palettes. An accent becomes the mark `◂`. `palette`, `size` and `stretch` are accepted and ignored.
- Motion and ticking clocks. `timer` and `countdown` are snapshots that state when they were taken.
- The dashed frame around every component. `frame` draws a border only when asked.

## Different input

- Graph components take the props used in the published MDXCN examples. Other React props are rejected by name. `frame` takes `text` or `child` instead of React children.
- Content components take structured fields instead of a Markdown `body`. `callout` and `quote` keep `body` as plain text.
- The MDXCN Markdown grammar (`**now**`, `- label: value`) is not parsed.
- Rows of the wrong length, unknown fields and impossible dates are errors, so nothing is dropped in silence.
- `rank.order`, `calendar.marker`, `calendar.compact` and `calendar.weekdays` are additions of textcn.

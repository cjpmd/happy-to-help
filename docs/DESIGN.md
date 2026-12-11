# Design brief: "Mission HQ", co-fndr style (Dec 2026)

The visual direction keeps the Mission HQ structure and language (mission terms, the flight plan arc, the HQ cards) and dresses it in co-fndr's "Grove" look: warm paper, hairline rules, near-square corners, flat colour, a serif for headings and big numbers. The aim is calm, elegant and easy to scan, with the key information first. The approved mockup is the "cofounderOS Home redesign" design canvas (Dec 2026). The earlier reference `docs/design/hq-reference.dc.html` is kept for the arc maths only.

Light theme is the default. Dark theme is an optional user setting.

## 1. Tokens

CSS variables on `:root` and `.dark` in `src/styles.css`, mapped into the Tailwind theme and shadcn's variables. No hard-coded colours in components.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` / `--side` | #FBF8F3 | #000000 / #08080A | Paper: page and sidebar |
| `--surface` | #FFFEFB | #0F0F12 | The main sheet and cards |
| `--soft` | #F6F2EA | #18181C | Tiles and blocks inside cards |
| `--ink` | #1F1E1B | #F0F0FA | Text |
| `--muted-ink` | #6A675F | #A0A0A8 | Secondary text |
| `--line` | #E8E3D9 | #2A2A2E | Hairlines, card borders |
| `--track` | #DDD7CB | #3A3A3F | Unfilled bars, future arc, button outlines |
| `--go` / `--go-bg` | #00664B / #E3EFE8 | #4FBF8F / #0D241B | Action colour (primary buttons, GO, Send), done, verified |
| `--hold` / `--hold-bg` | #8A4B08 / #FAEBCB | #FFB020 / #2A1F08 | Needs you, holds, the next urgent date |

co-fndr green is the one action colour: primary buttons, GO, Send, the flown part of the arc and progress bars. Amber means the founder is needed. Everything else is ink on paper.

**Depth:** flat. Cards are a hairline border on the surface; tiles are flat blocks of `--soft`. Only things that float (menus, dialogs) get a shadow (`--float`).

**Radius:** 2–3px everywhere (`rounded-tile`, `rounded-card`), round only for avatars and status dots.

## 2. Typography
- **Archivo** (variable) for body text, labels, buttons, navigation and inputs. Body 14.5px, line-height 1.55.
- **Newsreader** (variable, optical sizes) for headings and big numbers: page titles (`PageHeader`, the phase title), card titles (`card-title`, 21px), the arc readout, telemetry figures, Fuel. Use `display-num` for numbers (tabular lining figures).
- **IBM Plex Mono** for times, dates and the odd section marker (`label-mono`: uppercase, 0.06em).
- All self-hosted via `@fontsource` packages.
- Sentence case everywhere. `label-caps` is now a quiet sentence-case label (Archivo 500); the name is kept so existing labels pick up the style. "GO / NO-GO" and "GO" stay in capitals.

## 3. Language (glossary)
Mission terms are for labels and headings only. Body copy, tooltips and help text stay plain English, so the theme never gets in the way of understanding.

| UI label | Means | Old/plain name |
|---|---|---|
| Mission | The company | Company |
| Phase (e.g. BUILD PHASE) | Current stage | Stage |
| Flight plan | Roadmap with milestones and gates | Roadmap |
| Gate | Stage gate with evidence criteria | Gate |
| GO / NO-GO | Approvals queue; buttons GO, EDIT, WHY | Approvals |
| Telemetry | Metrics | Metrics |
| Vehicle | The founder's website or app | Website |
| Overnight burn | Overnight agent runs with credits | Activity |
| Next windows | Upcoming deadlines (compliance, grants, meetings) | Coming up |
| Fuel (sidebar only) | Credit balance | Credits |
| T+30 DAYS | Mission elapsed time | — |
| T–12 DAYS | Countdown to the next gate | — |

Elsewhere (billing, ledger, settings), keep "credits": money screens should be literal.

## 4. Layout: HQ page
HQ may scroll down; it must never scroll sideways (`npm run check:fit`).

- **Sidebar** (236px, on the paper): cofounderOS wordmark, mission switcher, main navigation (Home, Flight plan, GO / NO-GO with an amber count, Crew, Telemetry, Log, Meetings), DEPARTMENTS (Build, Grow, Customers, Run, Stay legal, Raise, co-fndr), then Fuel (balance in Newsreader, a thin green bar, Top up) and the account menu.
- **Main** sits on a lighter sheet (`--surface`) with a hairline on its left:
  1. **Mission header.** Greeting, the phase title in Newsreader, "Mission StudyBuddy · Regulated, education", and Auto mode plus Customise on the right.
  2. **Key information strip** between two hairlines: Waiting for your GO (amber count, Review now), the next-gate countdown, the key gate metric with a progress bar, and what Sol is doing right now.
  3. **Ask Sol bar.**
  4. **Flight plan card:** serif title, pager (Earlier / Now / Later), the arc (flown part in green), and the current phase's task tiles. Behaviour is unchanged.
  5. **Three-column card grid** (customisable): GO / NO-GO, Telemetry, Vehicle, Channels, Overnight burn, Next windows.
- Below 1100px wide: two columns. Below 700px: one column, with the sidebar collapsing to a top bar.

## 5. Flight plan arc component (`FlightPlanArc`)

**Props:** `milestones: { id, day, label, kind: 'gate' | 'milestone', status }[]`, `nowDay`, `seed` (company id), `onSelectMilestone(id)`.

**Geometry** (SVG viewBox 1000×205, container `aspect-ratio: 1000/205`):
- Circle radius R = 1400, centre (500, R + 72), so the top of the arc sits at y = 72.
- Angle per day: DEG = 1.1. The view looks ahead: the view centre is `nowDay + 10 + panOffset`. `angle(day) = (day − centre) × DEG`.
- Draw the full arc from −26° to +26° in `--track`. Draw the flown part (−26° to the "now" angle) in `--ink`, 3px wide. Add a "now" tick across the arc.
- Milestones within ±22° are visible. They fade to 45% opacity beyond ±18°, and the container edges fade with a mask (linear-gradient 0→7%→93%→100%).
- Labels sit above their markers, rotated by angle × 0.8 so they follow the curve.

**Hierarchy:**
- **Gates:** 22px marker. Upcoming gates have a 3px `--hold` ring with `--hold-bg` fill and a 15px label, plus a sub-label "IN 12 DAYS" in `--hold`. Passed gates are 16px, filled `--ink`, with the sub-label "PASSED · DAY 18".
- **The next milestone:** 14px marker, 13px label, sub-label "IN 4 DAYS".
- **Other milestones:** 9px marker, 11px label.
- Past markers are filled `--ink` with labels in `--muted`. Future markers are hollow.

**No overlapping labels.** Estimate each label's width as `chars × fontSize × 0.72 + 24`. Place labels in priority order (gates, then the next milestone, then the rest, nearest the centre first). Skip any label that would overlap an already placed one (with a 16px margin); its marker still shows. Recalculate on every pan.

**Readout:** fixed in the centre below the arc. It shows "T+{elapsed} DAYS" with the sub-line "MISSION ELAPSED · {NEXT GATE} IN {N} DAYS". While panned, it shows "VIEWING DAY {n} · PRESS NOW TO RETURN".

**Panning:**
- Earlier / Later shift the view by 12 days; Now resets it. Clamp the pan to the first and last milestones.
- Horizontal swipe or drag of more than 40px pans the same way. Keep vertical scroll working (`touch-action: pan-y`).
- Milestones animate their position over 0.7s, `cubic-bezier(0.33,0,0.2,1)`.

**Parallax depth** (back to front):
1. Far star field, about 170 stars, radius 0.5–1.1.
2. Near star field, about 45 stars, radius 1.0–1.9. Both fields come from a seeded random generator (seed = company id), so each company has its own stable sky. Fade them out with a radial mask.
3. A soft radial glow under the top of the arc, plus two faint echo arcs 24px and 48px below the main one.
4. The arc and milestones, with a drop shadow.

Each layer moves by a different amount when panning (pan × 2, 4.5, 1.5 and 1 respectively) and on pointer move (up to 4, 9, 12 and 20px), easing back on pointer leave. The readout stays fixed.

**Accessibility:**
- Respect `prefers-reduced-motion`: no parallax, and instant pans.
- The pager buttons are the accessible control. Swipe is a convenience, not the only way.
- Give the arc an `aria-label` summary, e.g. "Flight plan: Build phase, day 30. Next: Quiz feature in 4 days. Launch gate in 12 days." Provide a visually hidden list of the milestones.
- Each visible milestone is focusable and opens its evidence (tasks, proof, approvals) via `onSelectMilestone`.

**Data:** milestones come from the roadmap (`stage_gates` plus key tasks or outcomes). The day is the target date, or the completed date if done, measured from the company's start. Add a column or view for this if needed.

## 6. Components
- **Cards** (`HQCard`, `Panel`): `--surface`, 1px `--line` border, 3px radius, no shadow, padding 16px 20px. Title in Newsreader (`card-title`), with an optional right-aligned meta label in `--muted-ink`, sentence case.
- **Tiles inside cards:** flat `--soft` block, 2px radius, no shadow.
- **Badges** (`Pill`): Archivo 12px medium, sentence case, on `--go-bg`/`--go` or `--hold-bg`/`--hold`, or outlined in `--track` for "in progress".
- **Buttons:**
  - Primary: `--go` fill with white text (dark text in the dark theme).
  - Secondary: `--surface` with a `--track` border.
  - Labels: Archivo 14px medium, sentence case. Minimum height 36px on desktop, 44px on touch screens.
- **Numbers:** Newsreader, tabular lining figures. Changes shown as "+18%" in `--go`.
- **Logs** (Overnight burn): time (muted, tabular), description, and credits (muted). Refunds in `--go`.

## 7. Scope of the restyle
Apply this system to every screen, not just HQ. Use the same tokens, type, depth and glossary on: Approvals, Activity & runs, the five department pages, Evidence, Billing & credits, the Mentor cohort view, onboarding and settings. Add a light/dark preference in settings, defaulting to light.

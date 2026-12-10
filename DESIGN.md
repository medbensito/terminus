---
name: TERMINUS
description: Le launcher de mes apps, dessiné comme un plan de ligne
colors:
  ink: "#14213A"
  ink-hover: "#22365C"
  ink-deep: "#0B1424"
  quay: "#F3F5F8"
  paper: "#FFFFFF"
  rule: "#D5DCE6"
  rule-strong: "#B8C3D2"
  muted: "#4A5A73"
  soft: "#EEF2F8"
  selected: "#E6ECF5"
  notice: "#E3EBF6"
  on-ink-muted: "#B9C6D8"
  line-nexus: "#FFC21A"
  line-optimus: "#C8102E"
  sky: "#9FD3F7"
  state-ready: "#146C3A"
  state-todo: "#8A4B00"
  alert: "#A0001F"
  warn-soft: "#FFF4DE"
  warn-rule: "#F0C987"
  alert-soft: "#FCEBEE"
  alert-rule: "#F3B5C0"
typography:
  station-display:
    fontFamily: "Barlow Semi Condensed, Barlow, system-ui, sans-serif"
    fontSize: "78px"
    fontWeight: 700
    lineHeight: 0.92
    letterSpacing: "0.01em"
  station-name:
    fontFamily: "Barlow Semi Condensed, Barlow, system-ui, sans-serif"
    fontSize: "21px"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "0.02em"
  wordmark:
    fontFamily: "Barlow Semi Condensed, Barlow, system-ui, sans-serif"
    fontSize: "21px"
    fontWeight: 700
    letterSpacing: "0.16em"
  title:
    fontFamily: "Barlow Semi Condensed, Barlow, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: 1.2
  body:
    fontFamily: "Barlow, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 500
    lineHeight: 1.45
  station-display-narrow:
    fontFamily: "Barlow Semi Condensed, Barlow, system-ui, sans-serif"
    fontSize: "64px"
    fontWeight: 700
    lineHeight: 0.92
  wave-clock:
    fontFamily: "Barlow Semi Condensed, Barlow, system-ui, sans-serif"
    fontSize: "92px"
    fontWeight: 700
    lineHeight: 0.95
  wave-clock-narrow:
    fontFamily: "Barlow Semi Condensed, Barlow, system-ui, sans-serif"
    fontSize: "72px"
    fontWeight: 700
  countdown:
    fontFamily: "Barlow, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 600
  reading:
    fontFamily: "Barlow, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 500
    lineHeight: 1.6
  ui:
    fontFamily: "Barlow, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 600
  caption:
    fontFamily: "Barlow, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 500
  label:
    fontFamily: "Barlow, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    letterSpacing: "0.08em"
rounded:
  tag: "4px"
  control: "8px"
  table: "10px"
  dialog: "14px"
  pill: "999px"
spacing:
  gutter: "40px"
  gutter-narrow: "32px"
  band: "56px"
  runbar: "44px"
  station: "76px"
  sidebar: "300px"
components:
  button-depart:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.station-name}"
    rounded: "{rounded.pill}"
    height: "58px"
    padding: "0 26px 0 32px"
  button-depart-hover:
    backgroundColor: "{colors.ink-hover}"
  button-quiet:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    height: "40px"
    padding: "0 14px"
  station-row-selected:
    backgroundColor: "{colors.selected}"
    height: "{spacing.station}"
  band-top:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    height: "{spacing.band}"
---

# Design System: TERMINUS

## Overview

**Creative North Star: "Plan de ligne"**

TERMINUS is the departure station of Mehdi's work tools. The library is drawn as a transit line diagram: an ink-navy line leaves a TERMINUS origin and stops at one station per app. The app page is that station's nameboard, painted in the app's own line colour, followed by a departure row and a departures table. The ground is a cool quay white for a daytime office under fluorescent light; ink navy carries type, the line and the top band.

It is a working tool, not a game launcher: standard controls (buttons, table, dialog), clear states, no cover art. The world lends type (signage condensed), palette (ink + line colours), density (timetable rhythm) and one signature move: the departure train.

**Key Characteristics:**
- Line diagram navigation with a "Vous êtes ici" station marker
- Station nameboard band in the app's line colour, schema motif at right
- Live station clock in the top band; real departure times per app
- Signature motion: a train pill runs down the line before an app opens

## Colors

Restrained ink-on-quay shell; each app owns one saturated line colour that floods its nameboard.

### Primary
- **Ink Navy** (#14213A): top band, line, primary button, headings and body text. Hover #22365C. Deep #0B1424 only inside the icon.

### Secondary
- **NEXUS Line Yellow** (#FFC21A): NEXUS bullet and nameboard; text on it is Ink Navy.
- **OPTIMUS Line Red** (#C8102E): OPTIMUS bullet and nameboard; text on it is white.

### Neutral
- **Quay White** (#F3F5F8): main ground.
- **Map Paper** (#FFFFFF): line diagram column, departure row, tables, dialog.
- **Rule** (#D5DCE6) and **Rule Strong** (#B8C3D2): hairlines, borders, dashed future-line tail.
- **Signal Muted** (#4A5A73): secondary text, labels, placeholders, disabled text (≥4.5:1 on white and quay).
- **Alert Soft / Alert Rule** (#FCEBEE / #F3B5C0): ground and border of the launch-error message; text in Alert #A0001F.
- **State Ready / State To-do** (#146C3A / #8A4B00): table state text and dot; State To-do also colours a countdown under 15 minutes and the offline notice text.
- **Warn Soft / Warn Rule** (#FFF4DE / #F0C987): ground and border of the offline / NEXUS-error notice on Aujourd'hui.
- **Soft / Selected** (#EEF2F8 / #E6ECF5): hover and selected rows.

### Named Rules
**The Line Colour Rule.** An app's colour appears only where that app is: its bullet, its nameboard, its dot in a bar. Never as a generic accent.
**The One Ink Rule.** The only colour for primary actions is Ink Navy; app colours never colour a button.

## Typography

**Display Font:** Barlow Semi Condensed (700, 600), self-hosted via Fontsource.
**Body Font:** Barlow (400–700).

Signage voice: condensed bold for station names, the wordmark (tracked 0.16em) and the Lancer button (uppercase, 0.08em). Barlow for everything read in sentences. Numerals tabular for times and addresses.

### Hierarchy
- **Station display** (700, 78px / 64px under 820px of page width, lh 0.92): the nameboard name.
- **Station name** (700, 21px): line diagram stations; 18px in the departures table.
- **Title** (700, 20px): section headings (Tableau des départs, À propos de …).
- **Body** (500, 15px, lh 1.45): interface text. **Reading** (500, 16px, lh 1.6): prose at 65ch max.
- **UI** (600, 14px): buttons, notice, table states. **Caption** (500, 13px): roles under station names, help text, clock date.
- **Label** (600, 12px, uppercase, 0.08em): table headers and timetable terms only, never above a heading.

## Layout

Window min 900×600. Top band 56px. Line diagram column 300px on map paper; page scrolls on the right with 40px gutters (32px under 820px of page width, via a container query). Nameboard 232px high. Station rows 76px, line centred at x=36px, 6px wide. When an app runs, the library collapses to a 44px ink bar and the app fills the rest.

## Elevation & Depth

Flat, layered by tone and hairlines. Two soft shadows only: the Lancer button (0 6px 16px -6px ink at 45%) and the dialog (0 24px 60px -12px). The train carries a small drop shadow to sit above the line.

## Shapes

Circles for stations (ink ring 5px, app colour fill; selected adds an outline ring), pills (999px) for departure buttons and the train, 8px controls, 10px table container, 14px dialog, 4px tags and line tracks. The future-line tail is a dashed border, the transit-map convention for a line not yet open.

## Components

- **Line diagram**: origin bar, stations as buttons with `aria-current`, "Vous êtes ici" tag on the selected one, dashed tail for future apps. Double-click launches.
- **Nameboard**: app colour band, display name, role line, schema motif (frise for NEXUS, graphique horaire for OPTIMUS) drawn in the band's ink.
- **Departure row**: Lancer (ink pill, arrow nudges on hover, "Départ…" while the train runs), timetable (S'ouvre, Adresse, Dernier départ), Réglages (quiet).
- **Tableau des départs**: one row per app, state dot (Prête / Adresse à renseigner), quick Lancer.
- **Info notice**: "Info" tag + update message, ink small buttons, inline progress bar.
- **Aujourd'hui** (default screen): the line's origin stop, ink nameboard with the date and a line motif (terminus bar, NEXUS and OPTIMUS stops). Next-wave board: left column "Mise à quai" with the dock time in Wave Clock (92px, 72px narrow) and the countdown; right column the vehicle count and a platform grid of vehicles (kind tag: Remorque filled ink, Porteur and PT & 14T outlined; number in display type). "Ouvrir NEXUS" ink pill. States: address missing, NEXUS login (identifier + password, or access code), loading, planning not loaded yet, last wave departed, offline / error notice keeping the last data with its time. Source line with Actualiser and Se déconnecter de NEXUS as underlined text buttons.
- **Run bar**: ink, Bibliothèque back button, mini line with the app's bullet, name, role, reload.
- **Settings dialog**: head painted in the app colour, address field with help and error.

## Do's and Don'ts

- Do keep controls standard; the world shows in type, colour, density and the train only.
- Do show real data (times, addresses, states); never decorative numbers.
- Don't put a label or kicker above a heading.
- Don't use dark "gamer" shelves, glow, or cover art.
- Don't colour buttons with app colours.

# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

(Windows desktop app built with Tauri 2: the interface is web UI rendered by WebView2, so its design language is web, not a native OS one.)

## Stack

Tauri 2, Vite, React 18, TypeScript. Fonts bundled locally (Fontsource). Installer and signed auto-updates built by GitHub Actions on the public repository `medbensito/terminus`.

## Users

- **Mehdi Bensimmou** (logistics, dispatch, identifier `mehdib`): creator and first user.
- **Dispatch colleagues** at the DC: same job, same tools.
- **Other DC services** (warehouse, administration…): will use TERMINUS for the apps that concern them.
- Each person will have **their own account**, in TERMINUS and in the apps (confirmed 10/12/2026). Today only `mehdib` exists.

## Product Purpose

TERMINUS is the single entry point to the in-house work apps of the McDonald's distribution centre (DC) in Morocco (Foodipex, Nouaceur). It gathers the apps in one library and opens each one inside its own window.

Success means:
- an app opens in one click;
- the day's state is readable at a glance without opening the apps (for example: planning loaded, next dock wave, forecasts received);
- all the DC tools sit in one place.

## Positioning

The only launcher built around the DC's own tools and daily rhythm: it knows each app's day (planning, waves, forecasts) rather than just listing shortcuts.

## Operating Context

- Used at the DC office, in the daytime, on standard PC screens under office lighting.
- Rhythm: a few short openings a day. Open, launch an app, work in it, close. TERMINUS is a doorway, not a place to stay.
- Apps today: **NEXUS** (delivery assistant: daily Excel planning received by WhatsApp, CarrierWeb vehicle positions, dock-wave alerts, punctuality and dock reports) and **OPTIMUS** (route optimisation: forecasts received by email the day before → delivery planning in the official Excel format EXPL_PR01_ENR02). Both run on Cloudflare Pages and share one server.
- Vocabulary: vague (dock wave), mise à quai, planning, prévisions, tournée, quai (PARKING FOODIPEX, Nouaceur).

## Capabilities and Constraints

- Library of apps; launch an app inside the TERMINUS window under a 44 px bar; back to the library; app address set in TERMINUS (Réglages); sessions kept; links to other sites open in the Windows browser; last launch time per app; signed automatic updates from GitHub.
- Budget 0: no paid fonts, services or APIs. French UI.
- Milestone-gated work: never start the next milestone without explicit validation.
- **Open decisions:**
  - which apps join next (not decided);
  - how per-person accounts work across TERMINUS and the apps (NEXUS and OPTIMUS currently have a single login, `mehdib`);
  - which apps each service sees;
  - where the day's state comes from (requires NEXUS and OPTIMUS to expose it).

## Brand Commitments

- Name **TERMINUS**. App icon "Ligne en T" (T drawn as a line with a yellow and a red stop on navy), chosen 09/12/2026.
- Each app keeps its colour: NEXUS yellow `#FFC21A` (Foodipex yellow, with navy `#14213A`), OPTIMUS red `#C8102E`.
- Keep the Steam spirit: library on the left, app page on the right, a big launch button.
- A serious work tool: no video-game look.

## Evidence on Hand

- Real data available to show: app addresses, last launch times, update versions. Day-state data (planning, waves, forecasts) exists inside NEXUS and OPTIMUS but is not yet exposed to TERMINUS.
- No user counts, testimonials or usage metrics exist; do not invent them.

## Product Principles

1. **One click to work.** Launching an app is never more than one action away.
2. **The day before the apps.** What matters today should be visible before opening anything.
3. **One door for the DC.** New tools join the same library rather than living elsewhere.
4. **Real data only.** Every number or time shown is true; nothing decorative.
5. **Built for colleagues, not only for its author.** Labels, setup and errors must make sense to someone who did not build it.

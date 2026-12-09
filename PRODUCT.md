# TERMINUS

## Product

TERMINUS is a Windows desktop launcher for Mehdi Bensimmou's own work apps at the McDonald's distribution centre (DC) in Morocco (Foodipex, Nouaceur). It gathers the apps in one library and opens each one inside its own window.

- Apps today: **NEXUS** (delivery assistant: daily Excel planning, CarrierWeb vehicle positions, dock-wave alerts, punctuality reports) and **OPTIMUS** (route optimisation: daily forecasts to a delivery planning in the official Excel format). More apps may join later.
- Core job: pick an app, launch it, come back to the library.

## Users and scene

- One user: Mehdi (logistics, dispatch), identifier `mehdib`.
- Used at the DC office, in the daytime, on a standard PC screen under office lighting.
- Rhythm: a few short openings a day. Open, launch an app, work in it, close. TERMINUS is a doorway, not a place to stay.

## Constraints and commitments

- Keep the Steam spirit: library on the left, app page on the right, a big LAUNCH button.
- Keep each app's colour: NEXUS yellow `#FFC21A` (Foodipex yellow, with navy `#14213A`), OPTIMUS red `#C8102E`.
- It must stay a serious work tool: no video-game look.
- App icon "Ligne en T" chosen in M2 (T drawn as a line with a yellow and a red stop on navy).
- Budget 0: no paid fonts, services or APIs. French UI.

## Platform

Windows desktop app (Tauri 2, WebView2). UI written in React + TypeScript; the library is a local page, apps open in a second web view under a 44 px bar.

## Stack

Tauri 2, Vite, React 18, TypeScript. Fonts bundled locally (Fontsource). Builds and signed auto-updates through GitHub Actions (`medbensito/terminus`, public).

## Workflow

Milestone-gated: never start the next milestone without explicit validation.

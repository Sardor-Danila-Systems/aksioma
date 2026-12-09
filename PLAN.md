# AKSIOMA product — working notes

Dev notes for whoever continues the build (not shipped to users).

## Layout
- `core/` shared TypeScript, no dependencies: types, centre config (prices, teachers, rooms, groups, topic plans),
  the site diagnostic (questions, levels, group suggestions), domain rules (time in UTC+5, bills, attendance, scores),
  RU/UZ labels, deterministic seed (students, 5 months of lessons and registers, tests, bills, requests).
- `web/` Next.js 16 + Tailwind 4, port 5290 on 0.0.0.0. `/` and `/uz` site (Persuade), `/crm/*` (Operate), `/api/*`.
  Store: in-memory DB + `.data/aksioma.json`; every mutation bumps `rev`; screens long-poll `?rev=N`.
  Roles: admin (1111), teacher (2222, own groups only, server-checked), director (3333, analytics, demo controls).
- `app/` Expo SDK 58 (expo-router, NativeTabs). API base = Expo host IP + :5290. Token -> phone; a phone sees the
  children where it is the parent's or the student's own number.

## Design lock (Refero)
- Primary: Brilliant (style b36dc35b-59df-4a85-8927-9a46308575e0): hands-on stage hero, outlined stat capsules,
  alternating pastel stages, darkened photographic closing, black utility footer, floating pill nav.
- Screens: Preply placement test (8706c3f5-892f-4832-92d3-50f2a4c84b13) for one question per step; Brilliant iOS home
  (6a057d53-9de3-4d17-a39c-4422875ed521) for the app home; Luma check-in (868d7494-a73d-4ab7-99f5-09c71077bfce) for the
  register.
- Brand pinned: AKSIOMA red, two-triangle mark; Unbounded (close to the wordmark) + Golos Text + JetBrains Mono.
- impeccable concept-seed key 8429dd46 (assigned candidate 7 = interactive stage = the Refero lock). Raise from the
  seven-segment challenger: absence drawn as dashed empty cells.

## Status
- [x] core, server, site RU/UZ, CRM (3 roles), app (5 tabs + lesson and checkout sheets), live banners
- [x] checks: tsc + lint (web, app), e2e 19/19, overflow scan RU/UZ 360–1440, impeccable detect (2 advisories:
      notebook grid kept on purpose, bounce token removed), provenance embedded in all 22 rasters
- [ ] not done: native store build (EAS), real SMS and payments, Postgres, Android device check, Uzbek proofreading,
      real teachers/photos/groups from the centre

## Notes
- React Compiler lint: no setState in effects, no Date.now() in render; use `useClientNow()` / `useNow()`.
- Sheets stay mounted; flows inside are keyed per opening.
- Expo: do not start with CI=1 (no file watching). Simulator: `xcrun simctl openurl booted exp://127.0.0.1:8081`.

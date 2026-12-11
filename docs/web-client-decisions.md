# LockIn web client — design decisions

Where the Figma designs (section *LockIn*), `docs/spec.md` and the backend in `/backend` disagree, the web client in `/frontend` follows the decisions below. The spec and the backend stay unchanged.

## Conflicts

| # | Where | Conflict | Decision |
| --- | --- | --- | --- |
| a | Desktop 02–08: sidebar nav item **TV view**, header button **Open TV view** | Spec §2 excludes a web TV view; the TV is a native app | Both are left out. The sidebar has Board and Settings only; the header has no button |
| b | Desktop 02–07: hero card **TODAY** block (`sessions done`, `min focused`) and the header line "1 of 4 sessions done today" | No API exposes today's `FocusSession` data, and spec §2 puts statistics UI out of scope. `cycleFocusCount` resets each cycle and is not per day | The `sessions done` and `focused` stats are left out. The open-task count stays (task list badge). The header line shows only "N tasks open". No backend change |
| c | Todo row: **"1/3"** (pomodoros done / estimated) | `TodoDto` has `estimatedPomodoros` but no count of finished pomodoros | Only the estimate is shown with the timer icon (e.g. "3"), and only when it is set |
| d | Todo row, *Editing* state | Only the title is editable; the API can also update `notes` and `estimatedPomodoros`, and no design covers them | Inline edit changes the title only. `PUT /api/v1/todos/{id}` sends the existing `notes` and `estimatedPomodoros` unchanged |
| e | Desktop 05 toast: "The timer was paused **from the TV**" | SignalR events do not say which device made a change | Generic text: title "Updated from another device", description "This view now shows the latest state." Shown when an event arrives that this tab's own command did not cause |
| f | Desktop 08, *Link a TV* card: "Open lockin.alaasmagi.dev/tv on the TV." | The TV is a native app, not a web page | Text: "Open the LockIn app on the TV. It shows a QR code and a short code: scan it with your phone, or type the code here. No typing on the remote needed." |
| g | Sidebar / mobile menu: **Dark mode** switch | Not in the spec; all frames are light | Built with the design-system theme tokens (`data-theme` on `<html>`), remembered per browser |
| h | Mobile 09: "Press OK on the remote once to allow sound" | Spec §7: native audio, no "Press OK to start" step | Text: "Your TV now shows LockIn. Control everything from here." |
| i | Mobile 06 menu: **Open TV view** item, no **Link a TV** item | Spec §7: the mobile menu holds Settings and Link a TV | The menu has Settings and Link a TV (→ `/link`); Open TV view is left out |
| j | Mobile 02 / Desktop 03: "Session 2 of 4", "2 of 4" | — (no conflict) | Derived from `cycleFocusCount` and `longBreakEvery` in `TimerDto`, not from today's sessions |
| k | Desktop 02–07: now-playing card when no source is selected | No frame shows `currentSourceId = null` | The Desktop 02 card with the title "No station", the subtitle "Pick a station below" and play/pause disabled |
| l | Board: a command fails (other than a stale token) | No frame shows an error | A design-system danger Toast "Could not save the change" with the server's message, also reported to GlitchTip. A stale token (412/428) only reloads the state |
| m | Board and Settings: before the first state load | No loading frame | Design-system Skeletons in the cards' geometry until `GET /api/v1/state` has loaded (board cards and the open-task line; the Pomodoro fields in Settings). Static titles stay as text |
| n | Todo row: how the *Editing* state starts | The frame shows the state, not the trigger | Clicking the task title starts the edit; the checkbox stays a separate control |
| o | Desktop 07 Offline: controls look enabled | The alert says "Changes are disabled until the connection is back" | Timer, task and music controls are disabled (design-system disabled style) while reconnecting |
| p | Desktop 08: invalid phase length | No error frame | The design-system Input error state with "Enter a whole number from {min} to {max}." (backend ranges) |
| q | Task drag and drop | No frame for the drag in progress | Desktop: the browser's native drag image. Mobile (long-press): the lifted row is shown at reduced opacity. The order updates on drop |
| r | Widths between 375 and 1279 px | The spec defines desktop as 1280 px and up and mobile as 375 px and up | Below 1280 px the mobile layout, with the content column capped at 640 px and centered |
| s | Mobile 02 and 04: the player when paused or without a station | Only the playing state is designed | Paused: a neutral "Paused" badge, "Paused · volume N", "Play music". No station: no badge, "No station" with "Pick a station below" (Music) or "Pick a station in Music" (Timer tab), play disabled |
| t | Mobile 09 "TV linked" | Keycloak's device verification shows its own success page and never returns to the client | Skipped. `/link` only takes the code and sends the user to Keycloak; Keycloak's page confirms the link |
| u | Mobile: offline, toasts and command errors | No mobile frames | The desktop pieces: the same Alert at the top of the tab, the hero Offline badge and "running locally", disabled controls; toasts above the tab bar, 16 px from the edges |
| v | Mobile 03: editing a task | The frame shows no edit state | As on desktop (decision n): tapping the title starts the inline edit |
| w | Mobile 10 Privacy: the *On this page* box | Only the closed state is designed | Tapping it opens the same links as the Desktop 09 list below the box, with chevron-up; picking a link scrolls to the section and closes the box |
| x | Desktop 09 / Mobile 10 Privacy top bar when signed in | The frames show the signed-out state | *Sign in* is hidden when signed in: desktop shows only *Open board*, mobile only the logo |
| y | Desktop 09 Privacy: the active *On this page* link | The frame shows the first link active | The active link follows the section at the top of the viewport while scrolling |
| z | Landing / Mobile: the menu button in the top bar | The open menu is not designed | Left out: the mobile top bar shows only the logo; the hero and the CTA band have *Open LockIn* |
| aa | Landing: *Sign in* when signed in | The frames show the signed-out state | Hidden, as on Privacy (decision x); *Open LockIn* goes to the board, signed out it starts the Keycloak login |
| ab | Playing music in the browser | Spec §7 made the web client a remote only, and no frame has a control for it | The design-system Switch *Play on this device* under the player (Desktop music card, Mobile 04 above the caption). Per device in local storage, off by default. A stream blocked by the browser's autoplay rule starts on the next tap or key press |

## Other decisions

| # | Item | Decision |
| --- | --- | --- |
| D1 | Mobile 08 code entry uses segmented character boxes; the design system has no such component | The design-system Input is used, as on the Desktop 08 *Link a TV* card, prefilled from `?code=` |
| D2 | Timer ring and the Figma *LockIn / …* components (Todo row, Source row, Progress bar, Volume slider, Cycle dots, Mobile tab bar) are not in the design-system code | Built in `frontend` as LockIn components from their Figma components, tokens only. Design-system components are thin Vue components over an unchanged copy of the design-system CSS |
| D3 | Deployment | The web client is deployed on Vercel (own origin). The backend allows it through a CORS policy (`CORS_ALLOWED_ORIGINS`), without credentials: the client sends bearer tokens only |
| D4 | Colours without a semantic token | Secondary text `#3e4043` (`--neutral-700`) → `--color-text-secondary`; now-playing art gradient end `#5c3dc7` → `--violet-700`; the jade side glow in the hero → `--color-status-success-solid` at 8 %. Headings use the design-system classes (`ds-h1`, `ds-h2`, `ds-h3`) |
| D5 | Icons the design-system code does not have (timer, list-todo, music, radio, volume-2, grip-vertical, play, pause, skip-forward, rotate-ccw, target, tv, smartphone) | Exported from the Figma icon set into `frontend/src/components/lockin/lockinIcons.ts`, as the admin UI does in `Web/MVC/Icons.cs` |

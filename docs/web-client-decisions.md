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
| k | Desktop 02–07: now-playing card when no source is selected | No frame shows `currentSourceId = null` | Open: design needed before Phase 2 |

## Other decisions

| # | Item | Decision |
| --- | --- | --- |
| D1 | Mobile 08 code entry uses segmented character boxes; the design system has no such component | The design-system Input is used, as on the Desktop 08 *Link a TV* card, prefilled from `?code=` |
| D2 | Timer ring and the Figma *LockIn / …* components (Todo row, Source row, Progress bar, Volume slider, Cycle dots, Mobile tab bar) are not in the design-system code | Built in `frontend` as LockIn components from their Figma components, tokens only. Design-system components are thin Vue components over an unchanged copy of the design-system CSS |
| D3 | Deployment | The web client is deployed on Vercel (own origin). The backend allows it through a CORS policy (`CORS_ALLOWED_ORIGINS`), without credentials: the client sends bearer tokens only |

# LockIn — Specification

LockIn combines a to-do list, a pomodoro timer and focus music in one app. The TV shows the session and plays the music; a computer or phone controls it. Built agentically in about 10 hours for the Agentic Development course.

- **App slug / Keycloak realm:** `lock-in`
- **Designs:** Figma, `alaasmagi-design-system`, page *Apps*, section *LockIn*
- **Repo layout:** monorepo — `/backend` (.NET, API + admin MVC), `/frontend` (Vue web client: desktop, mobile, `/link`), `/tv` (Expo + React Native TV app for Google TV / Android TV)

## 1. Overview

The user opens the TV app on the TV and the web client on a computer or phone. On the computer they add tasks, pick music and start the timer. The TV shows the running timer, the active task and the next tasks, and plays the music. Every change on any device reaches all of the user's devices in real time.

| Term | Meaning |
| --- | --- |
| TV app | Native Android TV app (Expo, `react-native-tvos`) on the Google TV Streamer; the only client that plays audio |
| Web client | Vue web app on desktop and mobile; task management and remote for timer and music |
| Admin UI | ASP.NET MVC views in the backend for managing music sources |
| Phase | One timer period: `Focus`, `ShortBreak` or `LongBreak` |
| Cycle | Focus phases up to a long break (default 4) |
| Source | An internet radio stream added by an admin |

## 2. Scope

**In the MVP**

- Tasks: create, edit, delete, reorder, complete, reopen
- Pomodoro timer: start, pause, resume, skip, reset; automatic phase changes
- Per-user pomodoro settings
- Active task linked to the timer
- Music: pick a stream, play/pause, volume
- Real-time sync between all of the user's devices (SignalR)
- TV app (Android TV), desktop and mobile web client, admin UI for music sources
- TV sign-in with the OAuth 2.0 device authorization flow (QR code + short code)
- Logging finished and skipped phases (`FocusSession`)

**Out of scope**

- Lists, projects, subtasks, tags
- Statistics views (data is logged, UI comes later)
- File uploads, YouTube, Spotify
- Apple TV and other TV platforms (Android TV / Google TV only)
- A web TV view (the TV is a native app)
- Per-device state: every screen shows the same user state
- Shared boards between users

## 3. Roles and authentication

Authentication goes through Keycloak (realm `lock-in`). The app stores only the `AppUser` projection.

| Who | Permissions (Keycloak client roles) |
| --- | --- |
| Every signed-in user | Own tasks, settings, timer and player; `music-sources.read` |
| Admin | Additionally `music-sources.create`, `music-sources.update`, `music-sources.delete` |

- API: Keycloak JWT bearer tokens only. The SignalR hub accepts the same token (`access_token` query parameter on the WebSocket connection).
- Admin UI (MVC): Keycloak OIDC login with a cookie session.
- Authorization checks permissions only (`[RequirePermission]`), never role names. Endpoints are denied by default.
- `AppUser` comes from the Keycloak user events (template behaviour). Default `PomodoroSettings`, `TimerState` and `PlayerState` are created on the user's first request.
- User data is scoped automatically through `IBaseEntityUserId`. Another user's id returns `404`.
- **TV sign-in:** OAuth 2.0 device authorization flow; nothing is typed on the remote. The TV requests a device code and user code from Keycloak and shows a QR code (`verification_uri_complete`) and the short code (e.g. `WDJB-MJHT`). The user scans the QR code or opens `/link` in the client and enters the code; that page redirects to Keycloak's device verification page. The TV polls the token endpoint until approved and keeps the refresh token. The code expires after 10 minutes and the TV requests a new one. The Keycloak client must have *OAuth 2.0 Device Authorization Grant* enabled.

## 4. Data model

One timer state, one player state and one settings row per user; tasks and focus sessions are 1:N; music sources are global.

```
AppUser
 ├─ PomodoroSettings   1:1
 ├─ TimerState         1:1
 ├─ PlayerState        1:1   → MusicSource?
 ├─ TodoItem           1:N
 └─ FocusSession       1:N   → TodoItem?
MusicSource            global, managed by admins
```

All entities use the `alaasmagi.Base.Domain` base classes. Metadata (`CreatedAt`, `UpdatedAt`, ...) and `ConcurrencyToken` come from the base classes and are not listed below. User-owned entities implement `IBaseEntityUserId`.

**TodoItem** (user-owned, concurrency)

| Field | Type | Notes |
| --- | --- | --- |
| Title | string(200) | required, trimmed, not empty |
| Notes | string(2000)? | |
| IsDone | bool | |
| CompletedAt | DateTimeOffset? | set only when `IsDone` |
| SortOrder | int | lower = earlier; order of open tasks only |
| EstimatedPomodoros | int? | 1–20 |

**PomodoroSettings** (user-owned, 1:1, concurrency)

| Field | Type | Default | Allowed |
| --- | --- | --- | --- |
| FocusMinutes | int | 25 | 1–120 |
| ShortBreakMinutes | int | 5 | 1–60 |
| LongBreakMinutes | int | 15 | 1–60 |
| LongBreakEvery | int | 4 | 2–10 |
| AutoStartBreaks | bool | true | |
| AutoStartFocus | bool | false | |

**TimerState** (user-owned, 1:1, concurrency)

| Field | Type | Notes |
| --- | --- | --- |
| Phase | enum | `Focus` / `ShortBreak` / `LongBreak` |
| Status | enum | `Idle` / `Running` / `Paused` |
| PhaseStartedAt | DateTimeOffset? | start of the current phase, used for `FocusSession.StartedAt` |
| EndsAt | DateTimeOffset? | only when `Running` |
| RemainingMs | long? | only when `Paused` |
| CycleFocusCount | int | finished focus phases in the current cycle |
| ActiveTodoId | Guid? | must belong to the same user and be open |

**PlayerState** (user-owned, 1:1, concurrency)

| Field | Type | Notes |
| --- | --- | --- |
| CurrentSourceId | Guid? | |
| IsPlaying | bool | false when no source is selected |
| Volume | int | 0–100, default 50 |

**MusicSource** (global, concurrency)

| Field | Type | Notes |
| --- | --- | --- |
| Title | string(100) | |
| StreamUrl | string(500) | `https://` only |
| IsActive | bool | inactive sources are hidden from users |
| SortOrder | int | |

**FocusSession** (user-owned)

| Field | Type | Notes |
| --- | --- | --- |
| TodoItemId | Guid? | active task during the phase; `SET NULL` on delete |
| Phase | enum | |
| StartedAt / EndedAt | DateTimeOffset | |
| Outcome | enum | `Completed` / `Skipped` |

**Invariants** (domain validation)

- `Status = Running` ⇒ `EndsAt` set, `RemainingMs` null.
- `Status = Paused` ⇒ `RemainingMs > 0`, `EndsAt` null.
- `Status = Idle` ⇒ both null.
- Deleting or completing the active task clears `ActiveTodoId`.
- Deactivating or deleting a source stops every player using it (`CurrentSourceId = null`, `IsPlaying = false`).
- All times are UTC.

## 5. Timer state machine

The server is the only source of truth for the timer. Clients render from `endsAt` and send commands.

| Command | Allowed from | Result |
| --- | --- | --- |
| start | Idle | Running; `EndsAt = now + phase length`; `PhaseStartedAt = now` |
| pause | Running | Paused; `RemainingMs = EndsAt − now` |
| resume | Paused | Running; `EndsAt = now + RemainingMs` |
| skip | Idle, Running, Paused | `FocusSession` `Skipped` if the phase had started; next phase |
| expire (server) | Running and `EndsAt ≤ now` | `FocusSession` `Completed`, `EndedAt = EndsAt`; next phase |
| reset | any | Focus, Idle, `CycleFocusCount = 0`; current phase not logged |

A command not allowed in the current state returns a failed `IMethodResponse` (API `422`).

**Next phase**

1. Focus ends (expires or skipped) → `CycleFocusCount + 1`. If it equals `LongBreakEvery`, next is `LongBreak`, otherwise `ShortBreak`.
2. `ShortBreak` ends → `Focus`.
3. `LongBreak` ends → `Focus` and `CycleFocusCount = 0`.
4. The new phase starts `Running` if the matching auto-start is on (`AutoStartBreaks` for breaks, `AutoStartFocus` for focus), otherwise `Idle`.
5. The phase length is read from the settings when the phase starts; changing settings does not affect a running phase.

**Phase expiry on the server**

- A `BackgroundService` checks every second for `Status = Running` and `EndsAt ≤ now` and applies `expire` with the concurrency token.
- If a user command changed the row at the same time, the command wins and the background job skips the row.
- On startup, phases that expired during downtime are processed at once: the phase is logged `Completed` and the next one starts from the startup time. Missed phases are not replayed.
- The state machine is a plain domain class that does not depend on EF or the clock: time comes from `TimeProvider`, so tests control it.

**Client rendering**

- On connect the client calls `GetServerTime()` and computes `offset = serverTime − (t0 + t1) / 2`.
- Running: `remaining = endsAt − (Date.now() + offset)`, updated with `requestAnimationFrame` or every 250 ms.
- Paused shows `remainingMs`; Idle shows the full phase length.
- At `remaining ≤ 0` the client shows `00:00` and waits for `TimerChanged`; it never changes the phase itself.

## 6. API

Commands go through REST only; the SignalR hub only broadcasts changes.

**General rules**

- Routes: `/api/v1/...`, kebab-case. Collections are plural; the user's timer, player and settings are singletons (`/timer`, `/player`, `/settings`).
- Every controller uses the existing named rate-limit policy and `[RequirePermission]` / `[Authorize]` on every action.
- `PUT` and `DELETE` and every timer and player command require the current `ConcurrencyToken` in the `If-Match` header. A stale token returns `412`; the client reloads the state.
- Expected failures return `IMethodResponse` errors; a forbidden state transition returns `422`.
- After every successful change the server sends a SignalR event to all of the user's connections, including the caller.

**State**

| Method | Route | Description |
| --- | --- | --- |
| GET | `/api/v1/state` | Everything in one call: timer, player, settings, open tasks, active sources, `serverTime` |

**Tasks**

| Method | Route | Description |
| --- | --- | --- |
| GET | `/api/v1/todos?done={bool}` | Open (default) or done; done newest first, max 50 |
| POST | `/api/v1/todos` | Create; goes to the end of the open list |
| PUT | `/api/v1/todos/{id}` | Update Title, Notes, EstimatedPomodoros |
| DELETE | `/api/v1/todos/{id}` | Delete |
| POST | `/api/v1/todos/{id}/complete` | Mark done |
| POST | `/api/v1/todos/{id}/reopen` | Reopen; goes to the end of the list |
| PUT | `/api/v1/todos/order` | `{ ids: [...] }` — full new order of open tasks; a missing or foreign id → `422` |

**Settings**

| Method | Route | Description |
| --- | --- | --- |
| GET | `/api/v1/settings` | |
| PUT | `/api/v1/settings` | Applies from the next phase |

**Timer** (`If-Match` required)

| Method | Route | Description |
| --- | --- | --- |
| POST | `/api/v1/timer/start` | Idle → Running |
| POST | `/api/v1/timer/pause` | Running → Paused |
| POST | `/api/v1/timer/resume` | Paused → Running |
| POST | `/api/v1/timer/skip` | Ends the phase as `Skipped`, moves to the next |
| POST | `/api/v1/timer/reset` | Back to Focus/Idle, cycle reset |
| PUT | `/api/v1/timer/active-todo` | `{ todoId? }` — null clears it |

**Player** (`If-Match` required)

| Method | Route | Description |
| --- | --- | --- |
| PUT | `/api/v1/player/source` | `{ sourceId }`; the source must be active |
| POST | `/api/v1/player/play` | Needs a selected source, otherwise `422` |
| POST | `/api/v1/player/pause` | |
| PUT | `/api/v1/player/volume` | `{ volume: 0–100 }` |

**Music sources**

| Method | Route | Permission | Description |
| --- | --- | --- | --- |
| GET | `/api/v1/music-sources` | `music-sources.read` | Active only, by `SortOrder` |

Admins manage sources in the MVC admin UI (`music-sources.create` / `.update` / `.delete`): list, create, edit, delete with confirmation.

**SignalR hub** `/hubs/board`

Every connection joins the group `user:{AppUserId}`. Source changes go to all connections.

| Event (server → client) | Payload |
| --- | --- |
| `TimerChanged` | `TimerDto` |
| `PlayerChanged` | `PlayerDto` |
| `TodosChanged` | Full list of open tasks |
| `SettingsChanged` | `SettingsDto` |
| `SourcesChanged` | List of active sources |

Client → server: `GetServerTime()` returns the server time for the clock offset.

```json
TimerDto = {
  "phase": "Focus",
  "status": "Running",
  "endsAt": "2026-11-25T12:25:00Z",
  "remainingMs": null,
  "durationMs": 1500000,
  "cycleFocusCount": 1,
  "longBreakEvery": 4,
  "activeTodoId": "…",
  "concurrencyToken": "…",
  "serverTime": "2026-11-25T12:01:13Z"
}
```

`durationMs` is the full length of the current phase, for the progress ring. After a reconnect the client always reloads `GET /api/v1/state`.

## 7. Clients

The Vue web client contains the desktop view, the mobile view and `/link`; the TV is a separate Expo app; the admin UI is backend MVC. The TV app plays audio; the web client is a remote and plays the music too only when *Play on this device* is switched on (per device, off by default). The admin UI plays no audio. Build every screen from the Figma section *LockIn*.

**TV app (`/tv` folder, Expo + `react-native-tvos`)** — Android TV / Google TV (Google TV Streamer), full screen, readable from 3 m, dark theme.

- Ring timer with phase label and end time; ring colour by phase (focus accent, break success, paused muted).
- Active task, session progress, next 3 open tasks, now-playing card.
- Remote keys through the TV event handler: OK/select = start/pause/resume, right = skip, up/down = volume, play-pause key = music play/pause. Key hints shown at the bottom.
- Native audio playback of the selected stream; no browser autoplay restriction, so there is no "Press OK to start" step.
- Screen stays awake while the app is open (`expo-keep-awake`).
- When the connection drops, a "Connection lost" chip appears and the timer keeps running from `endsAt`.
- Not signed in: device-code linking screen (Section 3); tokens stored in secure storage.
- Distributed through Google Play (internal testing track), built with EAS Build.

**Desktop client (`/`)** — 1280 px and up.

- Dark hero card with ring timer, active task, controls (start/pause/resume, skip, reset) and today's stats.
- Task list: add with one field (Enter saves), inline edit, drag to reorder, complete, delete, set active; collapsible completed list.
- Music: now playing, play/pause, volume, station list, *Play on this device* switch.
- Settings: phase lengths, auto-start switches, link a TV by code.
- Keyboard: Space = start/pause when focus is not in a text field.

**Mobile client** — 375 px and up, bottom tabs Timer / Tasks / Music, menu for Settings and Link a TV.

**Link a TV (`/link`)** — code entry (prefilled from the QR code), redirects to Keycloak device verification.

**Landing page (`/welcome`)** — public page that describes LockIn; signed-out users opening `/` see it instead of the board. *Sign in* is hidden when signed in.

**Privacy policy (`/privacy`)** — public page, no sign-in needed; the privacy policy URL for Google Play.

**Admin UI (MVC, `/admin`)** — music source list, create/edit form with a 5 s stream test, delete confirmation by name, access denied page.

## 8. Non-functional requirements

| Requirement | Target |
| --- | --- |
| Change reaches other devices | < 500 ms on the same network |
| Timer difference between devices | ≤ 1 s after clock offset correction |
| Server phase change | ≤ 1 s after `endsAt` |
| Local rendering | Timer keeps updating without network; SignalR auto-reconnect |
| Server restart | Running timer continues; expired phases are processed on startup |
| Platforms | TV app: Android TV / Google TV (Google TV Streamer); web client: Chrome, Safari, Firefox |
| Security | HTTPS, JWT validation, per-user data scoping, `StreamUrl` https only |
| Errors | Reported to GlitchTip |
| UI language | English |

## 9. Stack

| Layer | Choice |
| --- | --- |
| Backend | .NET 10, ASP.NET Core API + MVC in one host, `alaasmagi.Base.*` (from `dotnet-template`) |
| Database | PostgreSQL, EF Core migrations |
| Real time | SignalR (part of ASP.NET Core) |
| Phase expiry | `BackgroundService` |
| Auth | Keycloak, realm `lock-in`, device authorization grant for the TV |
| Web client | Vue 3 + TypeScript + Vite; `@microsoft/signalr` |
| TV app | Expo + `react-native-tvos` (version matched to the Expo SDK), `@react-native-tvos/config-tv`, EAS Build, Google Play internal testing |
| Tests | NUnit (template); in-memory/mocked integration tests |
| Deploy | Docker, GitHub Actions `[DEPLOY]`, Caddy, Hetzner |

RabbitMQ is used only for the template's Keycloak user events; LockIn publishes no events of its own in the MVP.

## 10. Acceptance criteria

**Timer domain (unit tests)**

- [ ] Every allowed transition sets the correct `Status`, `Phase`, `EndsAt`/`RemainingMs`.
- [ ] Every forbidden transition returns a failed result.
- [ ] Pause and resume keep the remaining time to the millisecond.
- [ ] After the `LongBreakEvery`-th focus comes a long break and `CycleFocusCount` resets.
- [ ] Skip creates `FocusSession` `Skipped`; expiry creates `Completed`.
- [ ] Skipping a break does not change `CycleFocusCount`; skipping a focus increments it.
- [ ] Auto-start settings decide whether the next phase starts `Running` or `Idle`.
- [ ] A settings change does not affect the running phase.

**API**

- [ ] A stale `If-Match` returns `412` and changes nothing.
- [ ] A user cannot read or change another user's tasks (`404`).
- [ ] Without `music-sources.*` admin permissions the admin UI returns access denied.
- [ ] Deleting the active task clears `ActiveTodoId`.
- [ ] Deactivating a source stops the players using it.
- [ ] `PUT /api/v1/todos/order` with a missing or foreign id returns `422`.
- [ ] Every change sends the right SignalR event to the user's group.

**Background job**

- [ ] An expired phase changes within 1 s and the event is sent.
- [ ] On startup, phases expired during downtime are processed without replaying missed phases.
- [ ] A concurrent command and expiry never create two `FocusSession` rows.

**Clients**

- [ ] Remaining time accounts for the clock offset.
- [ ] Manual: start on the computer → the TV runs within 1 s.
- [ ] Manual: 30 s network outage → timer keeps running, state syncs afterwards.
- [ ] Manual: the TV app is readable from 3 m and fully usable with the remote.
- [ ] Audio plays in the TV app, and in the web client only with *Play on this device* switched on.
- [ ] Manual: TV links via QR code without typing on the remote.

## 11. Open questions

- [ ] Several TVs linked at once: should all play audio or only the most recent one?
- [ ] Phase-end sound: generated tone in the browser or a file?
- [ ] Which 3–5 streams form the seed data?
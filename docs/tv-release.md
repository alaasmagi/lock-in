# LockIn TV app — release to Google Play (internal testing)

Manual steps to build the TV app with EAS Build and install it on the Google TV Streamer through the Google Play internal testing track. All commands run from `/tv`. Steps 1–3 are done once.

## 1. Keycloak and GlitchTip

1. Realm `lock-in` → *Clients* → *Create client*: client ID `lock-in-tv`, *Client authentication* off (public client), *OAuth 2.0 Device Authorization Grant* on, every other flow off.
2. On `lock-in-tv`: *Full scope allowed* off; add the backend client's roles through a client scope with role scope mappings, and an *Audience* mapper with the backend client ID (`docs/jwt-contract.md`, "Keycloak configuration" 2–3).
3. Allow the `offline_access` scope for `lock-in-tv` (optional client scope), so the TV stays linked after the SSO session ends.
4. GlitchTip: create a project for the TV app (platform React Native) and copy its DSN.

## 2. EAS project

1. Create an Expo account at expo.dev if you do not have one.
2. `npx eas-cli login`
3. `npx eas-cli init` — creates the EAS project and writes `owner` and `extra.eas.projectId` into `app.json`. Commit that change.
4. Set the app's config for the `production` environment (repeat with `--environment preview` and `--environment development` for those profiles). These values are built into the app, so none is secret:
   ```
   npx eas-cli env:create --environment production --visibility plaintext --name EXPO_PUBLIC_API_BASE_URL --value https://<api host>
   npx eas-cli env:create --environment production --visibility plaintext --name EXPO_PUBLIC_KEYCLOAK_AUTHORITY --value https://<keycloak host>/realms/lock-in
   npx eas-cli env:create --environment production --visibility plaintext --name EXPO_PUBLIC_KEYCLOAK_CLIENT_ID --value lock-in-tv
   npx eas-cli env:create --environment production --visibility plaintext --name EXPO_PUBLIC_WEB_LINK_URL --value https://<web client host>/link
   npx eas-cli env:create --environment production --visibility plaintext --name EXPO_PUBLIC_GLITCHTIP_DSN --value <TV project DSN>
   ```
   `tv/.env` is not uploaded to EAS (it is gitignored); keep it with the same keys for local builds.

## 3. Google Play Console app

1. Play Console → *Create app*: name **LockIn**, default language English, *App*, *Free*; accept the declarations.
2. *Test and release* → *Advanced settings* → *Form factors* → add **Android TV** and opt in. The TV release needs the TV banner (320×180) and TV screenshots (1920×1080). The app icon (512×512), feature graphic (1024×500) and TV banner (1280×720) exported from Figma (*Brand · Icons*, *Brand · Google Play*) are in `tv/assets/store/`; the 320×180 banner is `tv/assets/tv-banner.png`.
   The store listing texts (title, short and full description, release notes) are in `tv/store/listings/<locale>/` for `en-US`, `et` and `fi-FI`, in the fastlane folder layout: add the languages under *Grow users* → *Store presence* → *Main store listing* → *Manage translations* and paste each file into its field.
   The screenshots (1920×1080, 16:9) are in `tv/assets/store/screenshots/`, exported from the Figma frames `TV / 01`, `03`, `04` and `05`. Play requires phone screenshots even for a TV-only app; upload the same files under *Phone screenshots* and *Android TV screenshots*.
3. *App content*: fill in what Play Console lists as required (privacy policy, app access — sign-in is needed, so explain the TV linking —, ads, content rating, target audience, data safety). Play Console blocks the rollout until the required items are done.
4. *Testing* → *Internal testing* → *Testers*: create an email list with your Google account (the one signed in on the Google TV Streamer) and save.

## 4. Build and upload a release

1. `npx eas-cli build --platform android --profile production`
   - On the first build, let EAS generate the Android keystore (upload key). EAS keeps it; Google Play App Signing holds the app signing key.
   - `versionCode` is increased by EAS on every production build (`appVersionSource: remote`). `version` in `app.json` is the version name users see; raise it by hand for a new release.
2. Download the `.aab` from the build page.
3. Play Console → *Internal testing* → *Create new release* → upload the `.aab` (the first upload must be done by hand in Play Console) → release notes → *Next* → *Save and publish*.

## 5. Install on the Google TV Streamer

1. *Internal testing* → *Testers* → copy the opt-in link, open it on a phone or computer signed in with the tester account and accept.
2. Open the Play Store link from the opt-in page in a browser, choose the device **Google TV Streamer** and install. Alternatively, on the TV: Play Store → search "LockIn" or *Apps* → *Manage apps*. A new release can take a few minutes to reach the TV.
3. Open LockIn on the TV, scan the QR code with the phone and sign in.

## Later releases

- Raise `version` in `app.json` when the release is user-visible, build with step 4.1 and upload with step 4.3.
- To upload from the command line (`npx eas-cli submit --platform android --profile production`, or `--auto-submit` on the build), create a Google Cloud service account with access to the app in Play Console and add its JSON key with `npx eas-cli credentials`. The submit profile sends to the internal track as a draft.

## Quick test without Play

`npx eas-cli build --platform android --profile preview` builds an installable APK. On the TV enable *Developer options* → *Wireless debugging*, then `adb pair <tv-ip>:<pairing-port>`, `adb connect <tv-ip>:<port>` and `adb install <file>.apk`.

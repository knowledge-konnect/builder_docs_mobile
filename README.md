# BuilderDocs mobile app

For small builders and contractors, and their site staff. Built with Expo (React Native) and TypeScript, the same way as the FlatLedger mobile app.

**Now:** all screens work with sample data, which is gone when the app closes. Nothing is saved or sent yet. Next, each file in `src/api` moves to the BuilderDocs API.

## Open it on your phone

1. Install Node.js 22 on the computer and Expo Go on the phone.
2. Open this folder in VS Code. In the terminal, run `npm install`, then `npm start`.
3. Scan the QR code: Android with Expo Go, iPhone with the Camera app. The phone and computer must be on the same Wi-Fi.

If the phone cannot connect, stop it and run `npm start -- --tunnel`.

On the login screen, tap **Try as owner** or **Try as staff**.

## Test it without a computer (Android)

Each push to `develop` builds an app. Download `BuilderDocs-test.apk` on the phone from [the test app page](https://github.com/knowledge-konnect/builder_docs_mobile/releases/tag/test-app). It is for testing only, not for the Play Store.

If GitHub cannot build, use [codemagic.io](https://codemagic.io): open this app, press Start new build and choose `develop`. The APK is under Artifacts.

## Where things go

| Folder or file | What it holds |
|---|---|
| `src/app` | Screens. Each file is one screen. `(tabs)` is for the owner, `(staff)` for staff. |
| `src/components` | Parts used by the screens |
| `src/api` | The only place that gets or saves data. Each function names its API address. |
| `src/api/sample.ts` | The sample data. Delete it when every function uses the API. |
| `src/en.ts` | All words shown in the app |
| `src/theme.ts` | Colours, spacing and fonts, the same as the web app |

## Rules

- Totals and balances come from `src/api`. Screens only show them.
- One screen does one job.
- New words go in `src/en.ts`, not in a screen.
- Staff screens never ask for amounts. Hiding them is not enough: the API must not send them.

Icons: Phosphor (MIT). Fonts: Inter and Manrope (OFL).

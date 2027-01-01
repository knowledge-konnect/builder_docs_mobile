# BuilderDocs mobile app

For small builders and contractors, and their site staff. Built with Expo (React Native) and TypeScript, the same way as the FlatLedger mobile app.

It uses the same server and database as the BuilderDocs website, so both show the same data.

## Open it on your phone

1. Install Node.js 22 on the computer and Expo Go on the phone.
2. Open this folder in VS Code. In the terminal, run `npm install`, then `npm start`.
3. Scan the QR code: Android with Expo Go, iPhone with the Camera app. The phone and computer must be on the same Wi-Fi.

If the phone cannot connect, stop it and run `npm start -- --tunnel`.

Log in with your website email and password. To try it without changing real data, use a test company.

## The server

The app calls `https://construction-management-x567.onrender.com`. To use another server, make a file `.env` with its address and start the app again:

```
EXPO_PUBLIC_API_URL=http://192.168.1.5:4000
```

The server sleeps when nobody uses it. The first screen can then take a minute, and the app says so.

Site photos need the server's `/api/mobile/...` addresses (branch `mobile-api` of `construction_management`). Without them the owner's part still works, but photos and the staff part do not.

## Test it without a computer (Android)

Each push to `develop` builds an app. Download `BuilderDocs-test.apk` on the phone from [the test app page](https://github.com/knowledge-konnect/builder_docs_mobile/releases/tag/test-app). It is for testing only, not for the Play Store.

If GitHub cannot build, use [codemagic.io](https://codemagic.io): open this app, press Start new build and choose `develop`. The APK is under Artifacts.

## Where things go

| Folder or file | What it holds |
|---|---|
| `src/app` | Screens. Each file is one screen. `(tabs)` is for the owner, `(staff)` for staff. |
| `src/components` | Parts used by the screens |
| `src/api` | The only place that gets or saves data. Each function names its API address. |
| `src/api/client.ts` | Calls the server: login, tokens, trying again, and saving money only once |
| `src/saved.ts` | What is kept on the phone: photos that are not sent yet, and the last answer of the main screens, so they open at once |
| `src/en.ts` | All words shown in the app |
| `src/theme.ts` | Colours, spacing and fonts, the same as the web app |

## Rules

- Totals and balances come from `src/api`. Screens only show them.
- One screen does one job.
- Save money with `saveMoney`, so it is saved only once when the internet drops.
- A new page for the owner goes in `ownerPages` in `src/app/_layout.tsx`, so staff cannot open it.
- A list that can become long uses `ListScreen`, and `Loading` gets the same `title` as the page.
- New words go in `src/en.ts`, not in a screen.
- Staff screens never ask for amounts. Hiding them is not enough: the API must not send them.

Icons: Phosphor (MIT). Fonts: Inter and Manrope (OFL).

# ShortLink Agent for Chrome

A Manifest V3 extension that shortens the page you are on. Click the toolbar icon and it:

1. Reads the active tab's address (only `http` and `https` pages; browser pages are refused before any call).
2. Sends it to `POST /links` with `"review": true`, so the review agent reads the page first.
3. If the agent allows it, the link is live and goes straight to your clipboard.
4. If the agent wants a person, the popup shows its verdict, reason and flags with **Approve and copy** and **Reject**. Nothing is copied until you approve. This is the same human gate the web app uses, with the creator token sent as `X-Creator-Token`.

Scenarios: [features/chrome-extension.feature](../../features/chrome-extension.feature). They run as Vitest specs in `src/popup-state.spec.ts`.

## Load it unpacked

```
npm ci
npx nx build chrome-extension
```

1. Open `chrome://extensions` (or `edge://extensions`, `brave://extensions`).
2. Turn on **Developer mode**.
3. Choose **Load unpacked** and pick `dist/apps/chrome-extension` in the repo.
4. Pin **ShortLink Agent**, open any web page and click the icon.

After a rebuild, press the reload arrow on the extension's card.

## Point it at a local API

The address lives in three places that must agree, because Chrome only lets the popup call an origin the manifest names:

- `apiBaseUrl` in `src/config.ts`
- `host_permissions` in `src/manifest.json`
- `connect-src` in the manifest's `content_security_policy`

For the Docker API, set all three to `http://localhost:8080` and rebuild.

## Permissions, and why each one

| Permission               | Why                                                                                                     |
| ------------------------ | ------------------------------------------------------------------------------------------------------- |
| `activeTab`              | Read the current tab's address, only after you click the icon. No access to your other tabs or history. |
| `clipboardWrite`         | Put the short link on your clipboard.                                                                   |
| `https://lnk.jamey.co/*` | The only site the extension talks to.                                                                   |

There is no background service worker, no content script and no storage. The popup does the whole job while it is open.

## Why the API's CORS list does not change

The API only allows browser calls from the origins in `ShortLinks:WebOrigins`. An extension page is different: Chrome lets it call any origin in its `host_permissions` without a CORS check. So the popup can call the API directly and the extension's origin never needs to be added to the allowlist. Requests send no cookies (`credentials: 'omit'`).

## Security notes

- Text from the API, including the agent's reason, is written with `textContent`, never as HTML. A test checks that markup in a reason stays text.
- The manifest's content security policy allows scripts only from the extension and network calls only to the API.
- The creator token stays in the popup's memory and is gone when the popup closes.

## Build, lint and test

```
npx nx run-many -p chrome-extension -t build lint test
```

The build is plain TypeScript (`tsc`) plus a copy of the manifest, popup page, styles and icons. No bundler and no Angular. The popup is styled the SKY UX way without Angular: the build copies the two SKY UX modern theme stylesheets from `@skyux/theme` (the same files the showcase app loads), the buttons are SKY `sky-btn` buttons, and `popup.css` uses only SKY design tokens. `theme.ts` sets the SKY theme classes on the body, light or dark to match the browser. The stylesheets load the Blackbaud Sans font from the SKY UX CDN, which the manifest's `font-src` allows and nothing else.

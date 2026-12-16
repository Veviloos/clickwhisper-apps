# app

The Clickwhisper app: one React and TypeScript code base for macOS (Electron) and Android (Capacitor). For what it
does and how to install it, see the [main README](../README.md).

## Layout

| Path | What is there |
|---|---|
| `src/` | The interface, shared by both apps: chats, settings, projects, artifacts, plugins, i18n (English, Greek). |
| `src/mobile/` | Android only: the phone layout (`Shell.tsx`) and `api.ts`, which gives the interface the same `window.api` the Mac gets from Electron, with storage in IndexedDB and sync over Android's own HTTP. |
| `electron/` | Mac only: the main process (`main.ts`), providers, sync (`sync.ts`) and the tools in `electron/tools/` (Chrome, using the Mac, Code, memory, artifacts, connectors, skills). `sync-core.ts`, `providers.ts`, `tools/mcp-lib.ts` and `tools/oauth-lib.ts` (connectors and their sign-in) are shared with the phone. |
| `android/` | The Capacitor Android project. |
| `scripts/` | Icons, packaging and `android.sh` (the signed APK). |

## Commands

```sh
npm ci
npm run build      # unit tests (*.test.mts), icon, type-check, Vite and Electron builds
npx electron .     # run the Mac app from the build
npm run package    # release/Clickwhisper-darwin-arm64/Clickwhisper.app
npm run android    # release/Clickwhisper-<version>.apk (needs CW_KEYSTORE, see scripts/android.sh)
```

## Conventions

- Every tool that changes something asks through the permission card (`ctx.ask`). Its contract is in
  `electron/tools/types.ts`.
- Sync records are encrypted on the device (`electron/sync-core.ts`). Kinds: `chat:`, `project:`, `settings`,
  `memory`, `providerUrls`, `keys`, `device:`, and the short-lived `call:` / `callev:` / `answer:` / `stop:` that let a
  phone chat use the Mac's tools.
- New interface text goes through `t()`, with its Greek line in `src/i18n.ts`.

<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="app/src/brand/wordmark-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="app/src/brand/wordmark-light.svg">
    <img alt="Clickwhisper" src="app/src/brand/wordmark-light.svg" width="420">
  </picture>
</h1>

**An AI chat app for your Mac and your Android phone, using your own API key.**
Ask it something, and it answers. Ask it to do something on your Mac, like open a page in Chrome or fill in a form,
and it does it, but it asks you first.

[![CI](https://github.com/Veviloos/clickwhisper-apps/actions/workflows/ci.yml/badge.svg)](https://github.com/Veviloos/clickwhisper-apps/actions/workflows/ci.yml)
[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)
![Mac and Android](https://img.shields.io/badge/runs%20on-Mac%20%7C%20Android-lightgrey.svg)

> Clickwhisper is new. It works well for us, but it has only been used on a few devices so far. Please read
> [what it can't do yet](#what-it-cant-do-yet) before you trust it with anything important.

## What you can do with it

- **Chat with the AI you choose.** Claude, OpenAI's GPT models, Gemini, models through OpenRouter, or a model running on your
  own computer. You bring your own key, so you pay the provider directly and nothing goes through us.
- **Let it search the web** (with Claude models) and show where each fact came from. Turn on **Research** and it
  reads many sources and writes you a full report.
- **Let it work on your Mac.** It can use your Chrome, click and type in your apps, and work on files in a folder you
  pick. Before anything that changes something, it stops and asks: **Allow**, **Always**, or **Deny**.
- **Pick up on your phone where you left off.** Your chats, projects and settings are the same on the Mac and the
  phone. While Clickwhisper is open on your Mac, the phone can use the Mac too: ask from the couch, and the Mac does
  the clicking.
- **Connect the apps you use.** Notion, Linear, Atlassian, Canva, Cloudflare and 20 more: tap **Sign in** and log in
  in your browser, like in the Claude app. Signed in on the Mac means signed in on the phone too. You can also add any
  other MCP server yourself.
- **Keep things organised** with projects, a memory you can look through and clear, and documents and pages it makes
  for you in a panel next to the chat.

The app's menus and buttons are in English or Greek (the AI itself answers in whatever language you write in), and it
comes in light and dark.

## Get it

### On a Mac

You need a Mac with Apple silicon (M1 or newer).

1. Go to the [latest release](https://github.com/Veviloos/clickwhisper-apps/releases/latest) and download
   `Clickwhisper-…-mac.zip`.
2. Open the zip and drag **Clickwhisper** into your **Applications** folder.
3. Open it. The first time, macOS will warn you, because the app isn't signed by Apple. Go to
   **System Settings → Privacy & Security**, scroll down, click **Open Anyway**, then **Open**.
4. In Clickwhisper, open **Settings → Providers** and paste your API key.

That's it, you can start chatting.

**Want it to use Chrome?** Install [Clickwhisper for Chrome](https://github.com/Veviloos/clickwhisper-extension) too.
**Want it to use your apps?** The first time it tries, macOS asks you to allow Clickwhisper under *Screen & System
Audio Recording* and *Accessibility* (in **System Settings → Privacy & Security**). You can say no; everything else
still works.

### On an Android phone

1. On your phone, open the [latest release](https://github.com/Veviloos/clickwhisper-apps/releases/latest) and
   download `Clickwhisper-….apk`.
2. Open the file. Android asks whether your browser may install apps: allow it, then tap **Install**.
3. Add your API key in **Settings → Providers**, or connect to your Mac (below) and it comes over by itself.

### Connecting your phone and your Mac

To keep both in sync, you need a small sync server of your own, for example on a cheap cloud server or a computer
that is always on. Everything is encrypted on your devices before it leaves them, so the server can't read your chats.

1. Set up the server: it's one file, and [sync/README.md](sync/README.md) walks you through it.
2. On the Mac: **Settings → Sync**, type the server's address, and press **Connect**. A QR code appears.
3. On the phone: **Settings → Sync → Scan code**, and point the camera at the QR code.

You only do this once. The phone syncs whenever it is online; the Mac syncs while Clickwhisper is open on it.

## Staying safe

- **It asks before it acts.** Sending, submitting, deleting, running commands, opening a new website, or using one of
  your apps for the first time: you'll see a card with **Allow**, **Always** and **Deny**. Nothing happens until you
  tap one.
- **Auto mode is a helper, not a guarantee.** In Auto mode, the AI lets clearly harmless steps through on its own and
  asks about the rest. It can misjudge. For anything important, keep it on **Manual**.
- **Your keys stay yours.** They're stored encrypted on your devices and sent only to the provider you chose.
- **Your sync server can't read anything.** It only ever sees scrambled data.
- **Treat it like your own account.** Anyone who can use your unlocked Mac or phone can use Clickwhisper as you.

Found a security problem? Please tell us privately: see [SECURITY.md](SECURITY.md).

## What it can't do yet

- **Mac and Android only.** No Windows, Linux or iPhone app for now.
- **Not signed by Apple, not on Google Play.** That's why you see the warnings during install.
- **The phone needs your Mac** (switched on, with Clickwhisper open) for anything that uses the Mac: Chrome, your
  apps, coding in a folder. On its own, the phone still chats, searches and remembers.
- **Gmail and Google Drive take extra setup.** Google only lets apps it has approved sign in by themselves. To use
  Google's own connectors, make a free OAuth client in your Google Cloud account and paste its ID and secret under
  **My own connector → Advanced settings**
  ([Google's guide](https://developers.google.com/workspace/guides/configure-mcp-servers)).
- **No voice input.** You type; it can read its answers aloud.

## For developers

<details>
<summary>Build it yourself, run the tests, see how it's put together</summary>

### What's in here

| Folder | What it is |
|---|---|
| [`app/`](app) | The app itself. One React and TypeScript code base, packaged with Electron for the Mac and Capacitor for Android. |
| [`sync/`](sync) | The sync server: a single Node file with no dependencies. It stores only encrypted data. |

The Chrome extension and its helper ("bridge") live in
[clickwhisper-extension](https://github.com/Veviloos/clickwhisper-extension).

### How the pieces talk

```
   Android app ──┐                        ┌── Mac app ── bridge ── Chrome extension ── Chrome
                 │  HTTPS, encrypted      │      │
                 └──► sync server ◄───────┘      └── your apps (screenshots, clicks, typing)
                      (yours; sees only
                       encrypted data)

   Each app talks to your AI provider directly, with your key.
```

- Every record (a chat, a project, the settings, the keys) is encrypted with AES-256-GCM on the device. The key is
  made on the Mac and reaches the phone only through the QR code.
- The phone and the Mac only ever connect out to the server. Nothing connects in to your Mac.
- Connectors on the internet run from each device directly. When you sign in to one on the phone, the sign-in page sends
  you back through a small page in [`docs/oauth/`](docs/oauth/index.html) (served by GitHub Pages), which only hands the
  code to the app. In a fork, turn on GitHub Pages for `docs/` and change `PHONE_REDIRECT` in `app/src/mobile/api.ts`.
- When a phone chat needs Chrome or the Mac, the phone sends just that one step through the server. The Mac does it,
  asks you on the phone if it needs to, and sends back the result. The conversation itself stays on the phone.

### Build the Mac app

You need macOS on Apple silicon and Node 24.

```sh
git clone https://github.com/Veviloos/clickwhisper-apps
cd clickwhisper-apps/app
npm ci
npm run build      # runs the tests, type-checks and builds
npm run package    # makes release/Clickwhisper-darwin-arm64/Clickwhisper.app
```

macOS remembers the Screen Recording and Accessibility permissions by the app's signature. If you rebuild often,
sign every build with the same certificate, so you only grant them once: in **Keychain Access → Certificate Assistant
→ Create a Certificate**, make a self-signed **Code Signing** certificate called `Clickwhisper Local`, then after each
build run `codesign --force --deep -s "Clickwhisper Local" ~/Applications/Clickwhisper.app`.

### Build the Android app

You need Node 24, JDK 21, the Android SDK (platform 37 and build tools) and ImageMagick.

```sh
# Once: make your own signing key, and keep it somewhere safe outside the repository.
keytool -genkeypair -keystore ~/.clickwhisper/android.jks -alias clickwhisper -keyalg RSA -keysize 4096 -validity 10000

cd clickwhisper-apps/app
npm ci
ANDROID_HOME=/path/to/your/Android/sdk CW_KEYSTORE=~/.clickwhisper/android.jks CW_KEYSTORE_PASSWORD='…' npm run android
# makes release/Clickwhisper-<version>.apk
```

Keep that key. Android only installs an update over an older version if both are signed with the same key.

### Releases

A new version number in `app/package.json`, pushed to `main`, builds the Mac app on GitHub and publishes it as a release. The APK is added too when
the repository has the signing key as the secrets `ANDROID_KEYSTORE_B64` and `ANDROID_KEYSTORE_PASSWORD`; otherwise
attach it to the release by hand.

### Tests

```sh
cd app && npm run build                  # unit tests, type-check, build
cd sync && node --test test/*.test.mjs   # sync server
```

`app/electron/` is the Mac side, `app/src/` the screens both apps share, and `app/src/mobile/` what only Android uses.
More in [app/README.md](app/README.md) and [CONTRIBUTING.md](CONTRIBUTING.md). Every change is in
[CHANGELOG.md](CHANGELOG.md).

The first version of the Mac app was generated with [Craft Anything](https://github.com/storytold/craft-anything) in
clean-room mode, from written descriptions only. No code, text or graphics from other apps were used.

</details>

## License

[Apache-2.0](LICENSE). Free to use, change and share. Copyright 2026 Clickwhisper contributors.

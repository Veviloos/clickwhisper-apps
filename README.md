<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="app/src/brand/wordmark-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="app/src/brand/wordmark-light.svg">
    <img alt="Clickwhisper" src="app/src/brand/wordmark-light.svg" width="420">
  </picture>
</h1>

**Clickwhisper apps** for Mac and Android.


A chat app for Mac and Android that works with your own model keys, and can act on your Mac when you let it:
open pages in Chrome, click and type in apps, work in a project folder. The two apps stay in sync through a small
server you run yourself, with everything end-to-end encrypted.

[![CI](https://github.com/Veviloos/clickwhisper-apps/actions/workflows/ci.yml/badge.svg)](https://github.com/Veviloos/clickwhisper-apps/actions/workflows/ci.yml)
[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)
![Platforms: macOS, Android](https://img.shields.io/badge/platforms-macOS%20%7C%20Android-lightgrey.svg)

This is early software, tested on a few devices so far. Read [Limitations](#limitations) before you
rely on it.

## What is in this repository

| Folder | What it is |
|---|---|
| [`app/`](app) | The app. One React and TypeScript code base, packaged with Electron for macOS and with Capacitor for Android. |
| [`sync/`](sync) | The sync server: one Node file with no dependencies. It stores only encrypted data. |

The browser part, a Chrome extension and a small "bridge" program, lives in
[clickwhisper-extension](https://github.com/Veviloos/clickwhisper-extension). The Mac app uses it for Chrome; it also
lets you send tasks from Telegram.

## Features

**On the Mac**

- **Chats** that stream as they are written, with Markdown, code blocks, attachments (images and text files), retry,
  copy and read aloud.
- **Your own providers and keys**: Anthropic, OpenAI, Google Gemini, OpenRouter, any OpenAI-compatible server, and
  Ollama. Keys are encrypted, with the encryption key kept in your macOS keychain. You pick the model and, for Claude,
  the effort.
- **Web search** with Claude models (Anthropic's web search), with the source shown as a small chip after each
  sentence it backs.
- **Research**: many searches (up to 30) and a full report with sources, saved as an artifact.
- **Projects** with their own instructions and files.
- **Memory** that the model keeps across chats, which you can see, edit and switch off.
- **Artifacts** (pages, documents, diagrams, code) in a panel beside the chat.
- **Connectors** (MCP servers, remote or local), **skills** and **plugins**, with a `/` menu in the message box.
- **Chrome**: the model can do tasks in your real Chrome through the Clickwhisper extension.
- **Using the Mac**: screenshots of an app's window, clicks, typing and scrolling, in the background where the app
  allows it.
- **Code**: a session per project folder, with file tools, commands, a task list, helper agents that only read, and
  your `CLAUDE.md` or `AGENTS.md`. Permission modes: Manual, Accept edits, Plan, Auto, and Bypass (off unless you allow
  it in Settings).
- **Asking first.** Anything that changes something asks you with Allow / Always / Deny. In Auto mode a quick model
  check lets clearly safe steps through and asks about the rest. Dangerous commands always ask.
- English and Greek, light and dark.

**On Android**

- The same chats, projects, memory, settings and keys, synced with the Mac.
- Chats run on the phone, straight to your provider: memory, artifacts, web search and Research work there.
- **While your Mac is connected**, the phone's chats can use the Mac's Chrome and the Mac itself, like the desktop
  app. Each step shows "on <your Mac>", and its Allow / Always / Deny questions appear on the phone.
- Code sessions continue from the phone and run on the Mac.
- Incognito chats, which are not saved, synced or added to memory.
- Pairing with the Mac by scanning a QR code.

## How it fits together

```
   Android app ──┐                        ┌── Mac app ── bridge ── Chrome extension ── Chrome
                 │  HTTPS, encrypted      │      │
                 └──► sync server ◄───────┘      └── your apps (screenshots, clicks, typing)
                      (yours; sees only
                       encrypted data)

   Each app calls your model provider directly with your key.
```

- Each device encrypts every record (a chat, a project, the settings, the keys) with AES-256-GCM before it leaves. The
  key is made on the Mac and reaches the phone only through the QR code. The server cannot read anything.
- The phone and the Mac only connect out to the server. Nothing connects in to the Mac.
- When a phone chat needs Chrome or the Mac, the phone sends that one tool call through the server; the Mac runs it,
  asks you on the phone where it needs to, and sends back the result. The model and the conversation stay on the phone.
- Sync works while the Mac app is open.

## Install

There are no signed downloads yet: you build the apps yourself.

### Mac

You need macOS on Apple silicon and Node 24.

```sh
git clone https://github.com/Veviloos/clickwhisper-apps
cd clickwhisper-apps/app
npm ci
npm run build      # runs the unit tests, type-checks and builds
npm run package    # → release/Clickwhisper-darwin-arm64/Clickwhisper.app
```

Move `Clickwhisper.app` to `~/Applications`. The app is not signed by Apple, so the first time right-click it and
choose **Open**.

macOS ties the permissions for screen recording and accessibility to an app's signature. If you sign each build with
the same certificate, you grant them once:

1. In **Keychain Access → Certificate Assistant → Create a Certificate**, make a self-signed certificate named
   `Clickwhisper Local` of type **Code Signing**.
2. After each build: `codesign --force --deep -s "Clickwhisper Local" ~/Applications/Clickwhisper.app`

Then add your provider in **Settings → Providers**. For Chrome, install
[clickwhisper-extension](https://github.com/Veviloos/clickwhisper-extension) (bridge and extension).

### Android

You need Node 24, JDK 21, the Android SDK (platform 37, build-tools) and ImageMagick.

```sh
# Once: your own release key, kept outside the repository.
keytool -genkeypair -keystore ~/.clickwhisper/android.jks -alias clickwhisper -keyalg RSA -keysize 4096 -validity 10000

cd clickwhisper-apps/app
npm ci
ANDROID_HOME=~/Android/Sdk CW_KEYSTORE=~/.clickwhisper/android.jks CW_KEYSTORE_PASSWORD='…' npm run android
# → release/Clickwhisper-<version>.apk
```

Install the APK on your phone (allow installs from that source). Keep the key: updates must be signed with the same
one, or Android refuses to install them over the old version.

### Sync

1. Run the server on a machine you control, behind HTTPS. See [sync/README.md](sync/README.md) (systemd, Caddy or a
   Cloudflare tunnel).
2. On the Mac: **Settings → Sync**, enter the server's address and press **Connect**.
3. On the phone: **Settings → Sync → Scan code**, and scan the QR code shown on the Mac.

The first device that pairs owns the server. Others are refused.

## Safety and privacy

- **Your keys, your provider.** Requests go from the app straight to the provider you set up. Nothing goes to us.
- **Asks before acting.** Sending, submitting, deleting, running commands, opening new sites in Chrome and using
  each app on the Mac all ask first. Answers you give with "Always" apply where they say (a site, an app).
- **Auto is a model's judgment.** In Auto mode a model decides whether a step is clearly safe. It can be wrong. Use
  Manual for anything that matters.
- **The sync server sees nothing readable.** It stores encrypted records under random ids. Losing it loses nothing
  but sync; the data stays on your devices.
- **Your Mac account and your phone.** Anyone who can use your unlocked Mac account or phone can use the app as you.
  The sync key is in your Mac's keychain and in the phone app's private storage.

Found a security problem? See [SECURITY.md](SECURITY.md).

## Limitations

- **Early.** Tested on one Mac and two Android phones. Expect rough edges.
- **macOS on Apple silicon and Android only.** No Windows, Linux or iPhone app.
- **No signed releases.** You build and sign the apps yourself.
- **Sync and Mac tools need the Mac app open.** When it is closed, the phone works on its own without Chrome or the
  Mac.
- **Connectors cannot sign in with OAuth yet** (for example Gmail or Drive). Servers with a token or a local command
  work.
- **Using the Mac** needs Screen Recording and Accessibility for Clickwhisper, and some apps ignore input while in the
  background; then the app brings them to the front.
- **No voice input.**

## Development

```sh
cd app && npm ci && npm run build        # unit tests, type-check, build (Mac)
cd sync && node --test test/*.test.mjs   # sync server tests
```

`app/electron/` is the Mac side (main process, tools, sync), `app/src/` the interface shared by both apps, and
`app/src/mobile/` what only Android uses. More in [app/README.md](app/README.md) and [CONTRIBUTING.md](CONTRIBUTING.md).
Changes are listed in [CHANGELOG.md](CHANGELOG.md).

The first version of the Mac app was generated with [Craft Anything](https://github.com/storytold/craft-anything) in
clean-room mode, from written descriptions only. No code, text or graphics from other apps were used.

## License

[Apache-2.0](LICENSE). Copyright 2026 Clickwhisper contributors.

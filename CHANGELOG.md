# Changelog

All notable changes to the Clickwhisper apps (Mac and Android) and the sync server. Versions follow
[Semantic Versioning](https://semver.org/). Until 2026-12-15 this code lived in the `app/` and `sync/` folders of
[clickwhisper-extension](https://github.com/Veviloos/clickwhisper-extension); its history came along.

## app 0.16.1
- Safety: a connector that runs a local command, arriving through sync, now comes to the Mac switched off when it is new
  or its command, arguments or environment changed. Only someone at the Mac turns it on (Plugins → Connectors shows the
  command); the phone can turn such a connector off, not on. Before, it started at once. Found by a review before install.

## app 0.16.0
- Connectors you sign in to, like in the Claude app: a list of 26 ready ones (Notion, Linear, Atlassian, ClickUp,
  monday.com, Airtable, Miro, Dropbox, Intercom, Close, Zapier, Canva, Gamma, Webflow, Wix, Cloudflare, Vercel, Netlify,
  Supabase, Neon, Prisma, Sentry, Hugging Face, Stripe, PayPal, Square) with search and categories. **Sign in** opens the
  service's own login page in the browser (OAuth with PKCE; the app registers itself, so there is nothing to set up).
  Each was checked on 2026-12-16: it accepted Clickwhisper and opened its sign-in page.
- Any MCP server that asks for a sign-in now works through **My own connector**, with an optional OAuth client ID and
  secret under Advanced settings (for servers like Google's that need one). Sign out keeps the connector.
- Phone: **Settings → Connectors**, the same list. Connectors on the internet run from the phone itself, with a
  permission card before each tool (Allow, Always, Deny); local commands run on the Mac while it is connected.
- Sync: connectors, their sign-ins and "Always allow" answers go between the Mac and the phone (encrypted end to end).
  Sign in on one, and the other is signed in too.
- Logos from [Simple Icons](https://github.com/simple-icons/simple-icons) (CC0); brands without one show their first letter.

## app 0.15.2
- Phone: a long press on a chat in the side list opens Pin / Unpin and Delete.

## app 0.15.1
- Devices (phone and Mac): only the devices connected now are listed, then this one.

## app 0.15.0
- The phone uses the Mac: the chat stays on the phone, and while the Mac is connected its Chrome and computer tools run on the Mac (the block says "on <Mac>"). Permission cards show on the phone, smaller; Allow / Always / Deny and Stop go back to the Mac.
- Removed (replaced by the above): picking a Mac for a chat (0.14.0) and the Mac answering whole chats by itself (0.14.1). Code sessions from the phone still run on the Mac.
- Phone: the Settings button is a cog (it looked like a sun).

## app 0.14.1
- Phone: while a Mac is connected (green dot), chats are answered by the Mac without picking it; when it is not, the phone answers itself. Devices → This phone keeps a chat on the phone.

## app 0.14.0
- Mac tasks from the phone: pick the Mac for a chat (the laptop button, or + → More → Devices). The Mac answers it with everything it can do (Chrome, using the Mac, Code, connectors) while Clickwhisper is open there; the phone shows the reply live, and Allow / Deny, Stop and Retry work from the phone. Code sessions continue from the phone on the Mac.
- Phone: the three themes fit side by side in Settings → Appearance.
- Phone: when asked to open apps or browse, the model says to pick the Mac instead of giving steps.

## app 0.13.1
- Phone: the ⋯ menu in a chat works (it was under the dark layer, so taps did nothing).
- Phone: with Memory off (More → Memory), chats neither read nor save memory, like the Mac.

## app 0.13.0
- Research: + → Research on the Mac, More → Research on the phone. Up to 30 web searches, high effort, and a full report with sources as an artifact. Needs a Claude model. A chip in the composer shows it is on.
- Phone: the model chip is in the composer, with a model sheet; project page; no pinch zoom; the phone's own name in Devices.

## app 0.12.0

- Android: a phone layout. Tabs at the bottom (Chats, Projects, Code, Artifacts), a drawer with pinned and recent chats (settings, search, new chat at its foot), a pill-shaped message box with "+" (camera, photos, files, project, More), the model as a sheet from the bottom, round buttons at the top, Android's back button.
- Android: incognito chats (the ghost button): not saved, not synced, no memory.
- Android "More" sheet: permission mode, devices, web search on/off, memory on/off. Chat header: devices, the chat's artifacts, new chat, ⋯.
- Devices: each app says "I'm here" about once a minute through Sync, so the phone shows the Mac (by its own name) as "Connected · synced" or "Last seen …", and the Mac shows the phone. Settings → Sync lists them on both.
- Web search can be turned off; the Mac app takes the same switch.

## app 0.11.0 — Clickwhisper for Android

- New: the Android app (`npm run android`, Capacitor). The same window as on the Mac, made for a phone: the sidebar is a drawer, Settings fill the screen.
- Pairs with the Mac by scanning the QR code in the Mac's Settings → Sync (or pasting the code), then keeps chats, projects, memory, settings, provider addresses and API keys in step. A new phone takes everything from the server before it sends anything, so it never overwrites the Mac's keys.
- Chats go straight from the phone to the model provider. Tools on the phone: memory, artifacts, Anthropic web search. Chrome, using the Mac and Code need the Mac (coming).
- API keys and the sync key on the phone are encrypted with a key the app cannot hand out (WebCrypto, non-extractable).
- The Mac package leaves the Android files out.

## app 0.10.0

- Sync (Settings → Sync): chats, projects, memory, settings, provider addresses and API keys stay the same on the Mac and in Clickwhisper for Android, through your own sync server (`sync/`). Encrypted end to end (AES-256-GCM); the server sees only random ids and encrypted bytes. Newest change wins, per chat and per project. A QR code adds the phone.
- A chat still being answered is sent when the answer is done.

## sync 0.1.0

- New: the sync server. No dependencies, one owner (the first device to pair), long polling, wrong-token lockout per device (CF-Connecting-IP / X-Forwarded-For), Cloudflare tunnel or any HTTPS proxy in front.

## app 0.9.3

- Auto in Chat: the line for an action allowed by itself is now short and in your language ("Allowed automatically: Fake: get_time").
- Accept edits: mkdir, touch, mv and cp run without asking only on paths inside the folder; git and find options that write files ask again.
- Checked end to end: effort reaches Anthropic, Auto asks for an unsafe connector tool and allows a safe one, a chat inside a project.

## app 0.9.2

- Found while testing on a Mac: the chat "···" menu in the sidebar has normal sizes.
- Delete and remove questions are the Mac's own sheet with Greek (or English) buttons, not OK / Cancel.
- Settings shows the version again (its channel was not allowed).

## app 0.9.1

- Found while testing on a Mac: the model menu shows the newest model of each Claude family (it took older ones, because the API does not list them by version).
- "Allowed automatically" shows in Greek too.

## app 0.9.0

Chat:
- The sidebar has New, Search, Projects, Your library, Plugins, then Pinned and Recents. Each chat has a "···" menu (pin, rename, delete), in the sidebar and next to the title.
- "+" in the message box: Upload (⌘U), Plugins and Memory on or off.
- Under the box: the project for a new chat on the left; the model and the permission mode on the right.
- The model menu shows the main Claude models with what each is for, Effort (low, medium, high; sent to Anthropic as output_config.effort) and More models.
- Permission mode in Chat: Manual (asks first) or Auto (default: a quick check by the model lets safe actions through and asks for the rest).
- Under a reply: copy, read aloud and retry.
- A reply's tool work shows the step running and how long it has taken; when done, a summary such as "Ran 2 commands, read 1 file".
- The start page shows your recent artifacts; Your library lists all of them.
- Fixed: the sidebar's rename and delete buttons showed all the time.

## app 0.8.1

- Found while testing on a Mac: ⌘U in Code now opens "Add files or photos", as the "+" menu shows.

## app 0.8.0

Code works as a coding tab:
- A Chat / Code switch at the top of the sidebar. Code has its own sessions (each with its folder); Chat no longer has the folder button.
- A new session shows the folder, "Local" and the model under the message box, and "Add instructions" (the folder's CLAUDE.md).
- The first time a folder is used, Clickwhisper asks whether you trust it. Trusted folders are listed in Settings → Code.
- The "+" menu holds files or photos, add folder, slash commands, plugins and the permission mode (also ⌘⇧M).
- Permission modes: Auto (default: a quick check by the model lets lower-risk actions through and asks for the rest), Manual, Accept edits (also runs read-only and file commands), Plan, and Bypass permissions once allowed in Settings → Code. The mode is remembered per folder.
- Settings shows the real version.

## app 0.7.1

- Found while testing on a Mac: the model remembers its task list in later messages, and helper agents' steps show in Greek.

## app 0.7.0

When you work in a folder:
- File changes show as a coloured diff (added lines green, removed red), both when Clickwhisper asks to change a file and in the finished steps.
- Three modes beside the folder (Shift+Tab switches them): Ask before edits, Accept edits, and Plan mode. In Plan mode the model only reads and writes a plan; you approve it, and can let it accept edits for the rest.
- A live task list under the reply shows what is done, being done and left.
- A CLAUDE.md (or AGENTS.md) in the folder is read as instructions.
- The model can hand read-only research to helper agents, several at once.

## app 0.6.2

- A Plugins page in the sidebar holds your plugins, skills and connectors, with a filter (All, Plugins, Skills, Connectors). They are no longer in Settings.

## app 0.6.1

- Found while testing on a Mac: a plugin's skills fold under one line, descriptions show at most two lines, and the add buttons sit at the top of their sections, so a big plugin (like anthropics/skills) no longer pushes them out of reach.
- The "/" menu also opens when the "/…" text arrives at once (pasted or set by an assistive tool).
- The model you pick is the one new chats start with.
- The model menu fits the window when there is little room above the message box.

## app 0.6.0

- Skills: folders with a SKILL.md. The model sees each skill's name and description and reads a skill (the `skill` tool) only when a task needs it. Add one from a .skill/.zip file or a folder; switch each on or off.
- Plugins (Claude Code plugin layout): skills, "/" commands and connectors in one package. Install from GitHub (owner/repo, or a /tree/branch/folder address) or from a file or folder. A plugin's connectors are added switched off, so their command is seen before it runs.
- "/" in the message box opens the commands and skills that are on; "/command words" sends the command's prompt with the words put in, while the chat shows what was typed.
- Settings: Connectors, Skills and Plugins are together under Capabilities; adding a connector opens from a button.
- Packages are unpacked and checked first: no links, at most 50 MB and 3000 files; files are read only inside their skill's folder.

## app 0.5.0

- Use the Mac works in the background: once an app is in use, screenshots show only its window (even behind other windows), and clicks, typing, keys and scrolling go straight to that app without bringing it forward. open_app starts an app without bringing it forward.
- `screen: true` takes the whole display; `foreground: true` is a fallback for apps that ignore events in the background (it brings the app forward and types through System Events).

## app 0.4.11

- Use the Mac: before a screenshot, the app in use comes forward again, so the model can check its result even after Clickwhisper was brought to the front.

## app 0.4.10

- The progress line is red only when the last step failed, not when a step on the way failed and was fixed.
- The app's own tool steps (click, type, press, scroll, open, screenshot) show in Greek when the app is in Greek.

## app 0.4.9

- Use the Mac: typing goes through System Events, which follows the keyboard layout (on a German layout "+" and "=" sit on other keys), with raw key events as a fallback. macOS asks once to let Clickwhisper control System Events.
- While working, the progress line shows the step running now; afterwards, how many steps.

## app 0.4.8

- All the tool work of a reply is one line in the chat showing the latest step; what the model says between steps goes inside it, and a click opens the whole progress. Only the final answer stays in the chat.

## app 0.4.7

- Use the Mac: the app is always brought forward before acting (clicking Allow had put Clickwhisper in front without it noticing).
- Typing goes at real typing speed and clicks are held ~50 ms, so Calculator no longer drops characters ("332" became "32") or clicks.

## app 0.4.6

- Use the Mac: one Allow per app even when it has two names (e.g. "Calculator" when opening it and "Αριθμομηχανή" for its window): apps are matched by bundle id.
- The version shown by macOS comes from package.json.

## app 0.4.5

- Use the Mac: the app is brought to the front before each click, scroll, typing or key, so clicks no longer land on Clickwhisper's own window and the first click is not lost.
- Clickwhisper's own window is never treated as the app to use; typing and keys go to the app used last, never into Clickwhisper's message box.
- The model is told to prefer the keyboard when an app takes it (e.g. type "10+332=" in Calculator).

## app 0.1.0 – 0.4.0
- `app/`: a first Mac app (Electron, React, TypeScript): chat window, past chats, model picker and Settings, in
  light and dark. It does not drive the browser yet. CI builds it.
- `app/` 0.2.0: streamed answers with Stop, Markdown, attachments, Projects, six providers with their real models, and a
  packaged Clickwhisper.app with its own icon.
- `app/` 0.2.1: the app icon, the sidebar wordmark and the marks in the chat are the Clickwhisper logo.
- `app/` 0.3.0: the model can use Chrome inside a normal chat (tool `use_chrome`): a "Use Chrome · N steps" block shows
  the steps, and approvals appear as a card with Allow / Always for this site / Deny. Settings → General has a language
  choice, English or Greek.
- `app/` 0.3.1: with Anthropic models the app searches the web itself (Anthropic's web search tool), which is much
  faster than Chrome for facts like weather or news. The search shows as a block with its results. From 0.3.2 the sources sit as
  small chips with the site's name right after the sentence they back (not as a list under the answer). If web search is off in the Anthropic Console, the app asks again without it.
- `app/` 0.4.0: everything the plan still had, each with Allow cards in the chat (Allow / an "always" choice / Deny):
  - **Use the Mac** (tool `computer`, macOS only): screenshots, clicks, typing, keys, scrolling, opening apps. Asks before
    seeing the screen and before using each app, per chat. Needs Screen Recording and Accessibility for Clickwhisper.
  - **Memory**: the model saves and forgets short facts about you; they go into every chat while Memory is on.
    Settings → Memory shows them, with forget and turn off.
  - **Connectors**: MCP servers, remote (URL, optional headers) or a local command. Settings → Connectors. Each tool asks
    before its first run ("Always allow" is saved). Servers that need an OAuth sign-in are not supported yet.
  - **Artifacts**: pages and small apps, documents, pictures, diagrams (Mermaid) and code open in a panel beside the chat,
    with Preview/Code, copy and download. Pages run in a sandbox that cannot reach other servers.
  - **Code**: pick a folder for a chat (the code button by the model picker); the model can list, read, search, write and
    edit files there and run commands, asking before edits and before each command.
  - Earlier replies keep a short line for each tool they used, so the model knows what it did before.
- `app/` 0.4.1: using the Mac asks Allow in the chat first and checks macOS's own permission after (before, a missing
  screen permission stopped it before the card); the list of open apps works on a real Mac.
- `app/` 0.4.2: no more keychain password question after every update. Keys are encrypted with a master key kept in
  the login keychain through Apple's `security` tool (AES-256-GCM); the old file is moved over once.
- `app/` 0.4.3: using the Mac asks once per app for the whole chat, not before every click; a
  click is matched to the app window under it, not to the Dock that lies over the whole screen.
- `app/` 0.4.4: several uses of the same tool in a row (e.g. clicks on the Mac) show as one block with all the steps.

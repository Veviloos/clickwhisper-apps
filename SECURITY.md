# Security

The Clickwhisper apps can act on your Mac: run commands, click in apps and use your Chrome, on your request and after
asking. A bug here can cost someone money, data or an account, so reports are welcome.

## Reporting a problem

Please do not open a public issue for a security problem. Use GitHub's private reporting instead: on this repository,
**Security → Report a vulnerability**. Tell us what you found, how to reproduce it and what an attacker could do with it.
We will answer as soon as we can and credit you if you want.

## What counts

- A way to make the app act (run a command, click, type, open a site, send data) without the Allow it should ask for.
- A way for a web page, a file, a connector or a model answer to get its text run as an instruction outside the chat.
- A way to read synced data on the server, or to use the sync server without the sync key.
- Keys or chats leaving the device for anywhere other than the provider and the sync server you set up.

Out of scope: someone who already controls your unlocked Mac account or phone; Auto mode letting through a step a model
judged safe (that is its stated limit, see the README); problems in providers, Chrome, macOS or Android themselves.

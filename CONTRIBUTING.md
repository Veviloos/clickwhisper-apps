# Contributing

Thanks for helping. A few rules keep the apps safe and easy to review.

1. **Open an issue first** for anything bigger than a small fix, so we can agree on the approach.
2. **Keep it small.** One change per pull request, with a line in [CHANGELOG.md](CHANGELOG.md).
3. **Tests pass.** `cd app && npm run build` runs the unit tests, the type-check and the build;
   `cd sync && node --test test/*.test.mjs` tests the server. CI runs both.
4. **Anything that acts asks first.** A new tool that changes something on the Mac, in Chrome or outside the app must
   ask through the permission card, and Auto mode must not skip dangerous commands.
5. **No secrets or personal data** in code, tests, screenshots or commit messages: no keys, tokens, names, addresses or
   signing keys.
6. **Both platforms.** The interface in `app/src/` is shared by the Mac and Android apps. Check that a change works on
   a phone-sized screen too.
7. **Interface text in English and Greek.** New text goes through `t()` with its Greek line in `app/src/i18n.ts`.

By contributing you agree that your work is licensed under the [Apache-2.0](LICENSE) license.

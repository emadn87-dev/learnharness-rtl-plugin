# RTL Support for LearnHarness

A community plugin that makes [LearnHarness](https://github.com/amosblomqvist/learnharness) readable in right-to-left languages: **Persian, Arabic and Hebrew**.

LearnHarness renders lesson prose under an LTR base direction, so a Persian/Arabic/Hebrew sentence mixed with English words, numbers or punctuation scrambles. This plugin is a temporary workaround until the official fix lands (upstream PRs [#968](https://github.com/amosblomqvist/learnharness/pull/968) and [#1051](https://github.com/amosblomqvist/learnharness/pull/1051), issue [#758](https://github.com/amosblomqvist/learnharness/issues/758)).

> **Unofficial.** Not affiliated with or endorsed by LearnHarness.

## What it does

- **Prose (always on):** blocks containing RTL script get `dir="auto"` (first-strong-character rule), so Persian/Arabic/Hebrew paragraphs read right-to-left and English paragraphs stay left-to-right.
- **Full chat (on by default):** the whole session pane — TopBar, transcript, question/practice docks and the composer — gets `dir="rtl"`. Option letters and the send button move to the right, as in any RTL app.
- **Never flipped:** code fences, inline code, KaTeX math and numbers stay LTR. The sidebar, Settings dialogs, home and graph are untouched.

If something looks broken, turn **Full chat RTL** off in the plugin's settings — prose-only mode (v1.0 behavior) remains.

## Install

Requires LearnHarness 0.6.0 or later. No build step, no account, no extra downloads.

**1. Download the plugin**

👉 [Download rtl-support.zip (latest release)](https://github.com/emadn87-dev/learnharness-rtl-plugin/releases/latest/download/rtl-support.zip)

That link always points at the newest release — or open the [latest release page](https://github.com/emadn87-dev/learnharness-rtl-plugin/releases/latest) and download `rtl-support.zip` from Assets.

**2. Put it in the plugins folder**

Unzip the file, then copy the `rtl-support` folder into your LearnHarness plugins folder. The folder path is shown in LearnHarness under **Settings → Community plugins**; on Windows it is:

```
C:\Users\<you>\AppData\Roaming\LearnHarness\data\plugins\
```

When you are done, this file must exist:

```
.../plugins/rtl-support/dist/manifest.json
```

The folder name must be exactly `rtl-support` — it has to match the plugin id.

**3. Enable it**

In LearnHarness, go to **Settings → Community plugins**, press **Refresh**, and enable **RTL Support**. Then quit LearnHarness completely and open it again.

**4. Check it**

Open a teaching session in Persian, Arabic or Hebrew. The chat, the questions and the writing box should now be right-to-left, while code and math stay left-to-right.

If a passage still renders wrong, use the **Apply RTL Support** action in the session top bar or sidebar.

### Alternative: install from source

```sh
git clone https://github.com/emadn87-dev/learnharness-rtl-plugin.git "<plugins-directory>/rtl-support"
```

Then follow steps 3–4 above.

## Uninstall

Disable the plugin in **Settings → Community plugins**, then delete the `rtl-support` folder from the plugins directory.

## How it works

No build step, no model calls, no network calls, no file reads.

- `dist/manifest.json` — plugin manifest (API v1)
- `dist/main.js` — a `MutationObserver` sets `dir="auto"` on RTL prose blocks, forces code/math to `dir="ltr"`, and sets `dir="rtl"` on the session pane
- `dist/styles.css` — `unicode-bidi: plaintext` for paragraphs, plus manual fixes for things `dir` alone does not flip (user-message rail, session title, option rows)

One `localStorage` key (`rtl-support:full-chat`) remembers the full-chat toggle.

## License

MIT — see [LICENSE](LICENSE).

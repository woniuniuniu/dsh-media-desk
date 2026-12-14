<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/hero-en-dark.webp">
    <img src="docs/assets/hero-en-light.webp" alt="Media Desk: from one idea to a finished post" width="100%">
  </picture>
</p>

<h1 align="center">Media Desk</h1>

<p align="center"><b>A DeepSeek Harness plugin. Capture an idea, and one click drafts the script, cover, images and storyboard.</b></p>

<p align="center">Built by <a href="https://www.xiaohongshu.com/user/profile/5faedce8000000000101c8a3"><b>蜗牛的科技笔记</b></a> (Snail's Tech Notes), a tech creator on RedNote, as the desk behind their own daily posts.</p>

<p align="center">
  <a href="#get-started">Install</a> ·
  <a href="#what-it-costs">What it costs</a> ·
  <a href="#faq">FAQ</a> ·
  <a href="README.md">简体中文</a>
</p>

<p align="center">
  <img alt="DeepSeek Harness 0.2.x / 0.3.x" src="https://img.shields.io/badge/DeepSeek%20Harness-0.2.x%20%2F%200.3.x-111?style=flat-square">
  <img alt="Mac desktop and web" src="https://img.shields.io/badge/Mac%20desktop-web-111?style=flat-square">
  <a href="LICENSE"><img alt="MIT" src="https://img.shields.io/badge/MIT-open%20source-111?style=flat-square"></a>
  <a href="https://github.com/woniuniuniu/dsh-media-desk/stargazers"><img alt="Star" src="https://img.shields.io/github/stars/woniuniuniu/dsh-media-desk?style=flat-square&color=111&label=Star"></a>
</p>

<br>

## What it is

Media Desk is a page in the [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) sidebar. Choose a profile or All accounts to see the idea wall. Open one, click **Draft it**, and you get a spoken script, a title, a video cover, images and a six-frame storyboard. Ask for changes in the chat on the left and the draft updates on the right. Then drag the finished piece onto the calendar, publish it, and come back for the numbers.

The workspace includes **Ideas · Content · Schedule · Insights · Accounts · Styles · X**. The interface is available in English and Chinese. By default it follows the DeepSeek Harness language, and you can lock it to either one in the plugin settings. When the interface is in English, scripts, titles and storyboards are written in English. The web version also works in a phone browser.

In the assistant, type `@` to reference content, drafts, styles, rules, accounts or performance data. Type `/` to choose a command such as Produce, Schedule or Review, or use a local Skill from `$DSH_HOME/skills` as written instructions. Use the arrow keys to select, Enter/Tab to confirm and Escape to dismiss. Choose up to eight references; a command can be sent on its own. References remain visible on messages and carry into follow-ups in the same conversation until you clear it. When chat starts a draft, its planning and writing steps receive the references too. Uploaded files provide metadata only, without image/video analysis; selecting a Skill does not grant extra tool permissions.

It works with TikTok, Instagram, YouTube and X as well as Chinese platforms (RedNote, Douyin, Kuaishou, Bilibili, WeChat).

## Getting started with 2.9.0

- Create separate profiles for each account, even on the same platform. Set a default style and format per account. Find older, unassigned work under **Unassigned**. Make platform copies to edit and schedule separately.
- Save a named version before editing. Restoring an earlier version backs up the current draft. Each export uses a fresh folder.
- Review X posts and replies, then open X to confirm publication yourself. Mark the post as published when done.
- In **Insights → Creator analytics**, choose a non-sample account. Import CSV, TSV or JSON (2 MB and 1,000 records per batch). Use headers such as `id,title,views,likes,saves` and keep long IDs as strings. Matching uses account and post ID.
- For hourly updates while the host runs, connect an authorized HTTPS GET feed with an optional read-only Bearer token. Example response `[{"id":"123","title":"Post","views":120,"likes":8}]`. Disconnect to remove the locally stored token.
- On macOS and Linux, enable **Local tools** in Settings and restart Harness. Access is off by default. Local tools running as your OS user can read all accounts. Write mode also allows changes and paid model calls. See [CLI and MCP](docs/automation.md).

<br>

## Draft it in one click

<table>
<tr>
<td width="62%">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/f-studio-en-dark.webp">
    <img src="docs/assets/f-studio-en-light.webp" width="100%" alt="The studio: chat on the left; title, cover, script and a six-frame storyboard on the right">
  </picture>
</td>
<td valign="top">
<p><b>Articles: keep working on one editable draft.</b></p>
<p>Write, paste an existing draft, or ask AI for a first draft. Add optional sources with @ in the assistant. Select a sentence or paragraph and describe the change. Review the original and the suggestion, then accept to replace only that exact selection, or discard to keep the original. Sources, viewpoints, and outlines can help without mandatory confirmation steps.</p>
<p><b>Video: keep one-click production.</b></p>
<p>The title, spoken script, video cover, images, and six storyboard frames keep their existing workflow. Choose article or video per idea; switching preserves both products separately.</p>
<p><b>Ask for a change.</b></p>
<p>Try "make it clearer", "shoot frame 3 from above" or "bolder cover text". The draft updates as you watch, and every change can be undone.</p>
<p><b>Take it with you.</b></p>
<p>Edit, copy, or export either product. Articles export the text, article cover, and illustrations; videos keep storyboard export. Existing articles remain directly editable. Prior drafts, illustrations, and late AI candidates are available in version history. Plan and generate illustrations separately from the current text. Text-only work does not require an image provider.</p>
</td>
</tr>
</table>

<br>

## The idea wall

<table>
<tr>
<td valign="top" width="38%">
<p><b>One line, one idea.</b></p>
<p>Text, links, images, videos and quotes all become cards. Spread them out on an infinite canvas, or switch to a feed sorted by date.</p>
<p><b>Related ideas come to you.</b></p>
<p>Type "agent" and press Enter. Your new idea is saved, and every earlier idea that mentions agents moves next to it, sorted by relevance.</p>
<p><b>An assistant on the side.</b></p>
<p>"Write up today's best idea", "What's coming up?", "From now on, keep titles under 10 words". Ask in a sentence and it's done.</p>
</td>
<td>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/f-home-en-dark.webp">
    <img src="docs/assets/f-home-en-light.webp" width="100%" alt="The idea wall as a freeform canvas with the assistant open, and as a feed">
  </picture>
</td>
</tr>
</table>

<br>

## Schedule

<table>
<tr>
<td width="62%">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/f-schedule-en-dark.webp">
    <img src="docs/assets/f-schedule-en-light.webp" width="100%" alt="The schedule calendar with the next post and the list of unscheduled pieces">
  </picture>
</td>
<td valign="top">
<p><b>One calendar for ideas and posts.</b></p>
<p>Each day you capture an idea gets a stamp, so you can see your streak. Drag a finished piece from the side list onto a day to schedule it.</p>
<p>Your next post is always pinned in the top right.</p>
</td>
</tr>
</table>

<br>

## Insights

<table>
<tr>
<td valign="top" width="38%">
<p><b>See what worked, and keep doing it.</b></p>
<p>Enter numbers by hand, paste a CSV, or import your own account. You'll see daily views, a breakdown by platform and your top pieces in one place.</p>
<p>Turn a suggestion into a writing rule with one click and it applies to everything you write next. Rules can be exported as a DeepSeek Harness skill.</p>
</td>
<td>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/f-insights-en-dark.webp">
    <img src="docs/assets/f-insights-en-light.webp" width="100%" alt="Insights: a one-line summary, daily views, views by platform, top pieces and suggestions">
  </picture>
</td>
</tr>
</table>

<br>

## Styles

<table>
<tr>
<td width="62%">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/f-style-en-dark.webp">
    <img src="docs/assets/f-style-en-light.webp" width="100%" alt="Style presets grouped by category, and the content board">
  </picture>
</td>
<td valign="top">
<p><b>Pick a voice.</b></p>
<p>Fifteen creator presets in eight categories: tech, travel and food, lifestyle, opinion, tutorials, reviews, stories and news. Pick one and start writing.</p>
<p><b>Or use your own.</b></p>
<p>Import your account or paste a few of your posts, and Media Desk learns your style into a card you can edit.</p>
<p>The content board shows where every piece stands: idea, outline, draft, ready or published.</p>
</td>
</tr>
</table>

<br>

<a id="get-started"></a>
## Get started

**2.9.0** was tested with Harness 0.3.0-rc.2 on macOS and web. For “Unauthorized” after a Harness upgrade, update Media Desk to 2.9.0 and restart Harness.

- Select **DeepSeek V4.1 Flash · 1214** through DeepSeek Account or the official API provider. The [December 14 update](https://api-docs.deepseek.com/updates/) uses the existing `deepseek-flash` ID. Existing selections stay in place.
- Add one sub-idea per line. Pick multiple platforms at once and optionally generate a draft for each. Each draft uses model credits and has its own schedule and export. Publishing is manual.
- Upload or replace covers, illustrations and storyboard images. Recomposition and new platform versions retain your uploads and skip image generation in those slots.
- In Image API settings choose the custom provider. Enter the base URL ending in `/v1` or the full generation URL, API key and model name. Compatible providers can return an image directly or a `task_id` for polling at `GET /tasks/{id}`.
- To read a public page in chat, start the message with `read link:` followed by its URL. Up to three pages are sent as reference text to the selected model. Avoid private links.
- For slow HTTP image services, try a timeout of 900 seconds and one image at a time under advanced settings. A timeout does not trigger a second generation request.

**1. Install.** Open **Plugins** in the DeepSeek Harness sidebar and switch on the experimental index support: on DSH `0.2.2` and later it is **Custom plugin indexes** under **Experimental plugins**; on the `0.2.1` line it is **Custom plugin markets**, under **More** beside **Experimental plugins**. The page then shows the **Installed** and **Discover** tabs.

Switch to **Discover** and add this index URL — once is enough:

```
https://raw.githubusercontent.com/woniuniuniu/dsh-media-desk/main/index.json
```

If github.com is hard to reach from your network, use this CDN mirror instead — it can lag up to 12 hours behind the latest release:

```
https://cdn.jsdelivr.net/gh/woniuniuniu/dsh-media-desk@main/index.json
```

Select **Media Desk 2.9.0** in the list. This release is distributed via GitHub. Using only the npm package name may install an older version.

Alternatively, [download 2.9.0](https://github.com/woniuniuniu/dsh-media-desk/releases/download/v2.9.0/dsh-media-desk-2.9.0.tgz). Quit Harness and run one command in the download directory. Dependency installation requires internet access.

```bash
dsh plugin --profile desktop add "file:$PWD/dsh-media-desk-2.9.0.tgz"
```

```bash
dsh plugin --profile web add "file:$PWD/dsh-media-desk-2.9.0.tgz"
```

**2. Update.** Refresh the index and update in Plugins or install the new archive. Restart and check the version in Settings. The update check reads the project index and falls back to npm.

**3. Open.** **Media Desk** appears in the sidebar. On first launch it's filled with sample data so you can explore every page. Click **Clear sample data** in the top right when you're ready to start with your own.

To uninstall, replace `add` with `remove`. Your content stays in `~/.dsh/media-desk/`.

<br>

<a id="what-it-costs"></a>
## What it costs

The plugin is free and ships with no API keys. Anything that uses a model runs on your own accounts.

| | What it uses | Without it |
| --- | --- | --- |
| **Script** | The model you've set up in DeepSeek Harness | A structural outline only |
| **Cover, images, storyboard** | Your image API key, or a registered DSH subscription image tool, selected in settings | Script and storyboard text still work, and the cover is made from text |
| **Account import** (optional) | Monid, a third-party data service billed per request. Under a cent per TikTok, Instagram or X account; about $0.02 for RedNote | Enter numbers by hand, or paste posts to learn a style |

Images work with any service compatible with the OpenAI Images API (`POST {endpoint}/images/generations`), with the Gemini native API (`POST {endpoint}/v1beta/models/{model}:generateContent`; set the endpoint to `https://generativelanguage.googleapis.com` and the size becomes an aspect ratio), and with Alibaba Bailian: Qwen-Image uses the sync endpoint, while Wan 2.5 and earlier use the async task API. OpenAI, xAI, Gemini, Volcengine Ark, Zhipu, SiliconFlow, Alibaba Bailian, Bailian Token Plan and Bailian Wan (async) come pre-filled, or you can add a custom endpoint. Click **Generate test image** to check that it works. Each draft makes 9 images by default, and you can change that; you can also uncheck **Draw images** before **Draft it** to get text only this time, and draw individual images later. Your key is stored only in the local `settings.json` (file mode 600). It never goes into your content data and is never sent to the text model.

<br>

### Use DSH generation tools

Reuse subscription image generation made available to DSH by a plugin. For example, if a plugin lets you generate images in DSH with a ChatGPT (GPT) subscription, Media Desk can reuse that capability without a separate image API key. Subscriptions from other services also require plugin-provided image generation supported by Media Desk; signing in or connecting a chat model alone does not enable it. Currently supports `dsh-plugin-subscriptions`, which controls service and account selection and fallback.

In Settings, choose **DSH generation tools** as the image source to reuse `image_generate` registered by `dsh-plugin-subscriptions` (including its collision alias). No additional API key is needed. Existing HTTP settings (including size and quality) are preserved; tool size and quality are configured separately, and Image API remains the default. Detection only confirms a compatible registration and a direct-call schema from the default executor, not sign-in or quota; **Generate test image** makes a real request and consumes subscription quota. Name/schema checks do not authenticate plugin identity; enable only trusted tool plugins.

The host must support `tools.executable()`, `tools.selectExecutor().describe()` and standalone `tools.execute()` batches (public contracts verified against DSH 0.2.2-rc.1). Calls go through the host execution pipeline without reading credentials or importing subscription-plugin internals. Only images inside the DSH home `plugins/subscriptions/images/` directory are imported into the existing Media Desk asset workflow. Discovery currently checks only `dsh_subscriptions_image_generate` and `image_generate`, not arbitrary tool names. Other plugins must also match the parameters, output structure and output directory even when the name matches. Tools registered only in an Agent-private scope are unavailable.

This is an independent background service operation, not a call on behalf of the visible chat session: it does not inherit that session's restrictions, historical toggles or account affinity. Global host tool policies and current subscription-tool preferences still apply. Approval-required calls without a suitable session fail closed. The tool owns provider/account selection and fallback (for example, Grok may be used when ChatGPT is logged out); Media Desk never falls back to HTTP or adds retries to tool requests.

A pure Code Mode / PTC executor currently rejects direct root image-tool calls and is detected as unavailable. Use a native executor supporting direct calls or HTTP images. Missing tools or unsupported host APIs do not affect existing HTTP functionality.

## Import your own account

In Styles or Insights, click **Import account** and paste your profile link. Supported: TikTok, Instagram, X, RedNote, Douyin and Bilibili. Your latest public posts and their engagement go into Content and Insights, and Media Desk learns your style from them. Importing again only refreshes the numbers.

The first time, connect [Monid](https://monid.ai) in three steps:

1. In a new DeepSeek Harness session, send `set up https://monid.ai/SKILL.md`. It installs the Monid command-line tool.
2. Sign up at [app.monid.ai](https://app.monid.ai/access/api-keys) and create an API key.
3. In your terminal, run `monid keys add -k YOUR_KEY -l main`. Don't paste the key into a chat.

The plugin only runs the local `monid` command and never sees your key.

<br>

<a id="faq"></a>
## FAQ

<details>
<summary><b>Can I import someone else's account?</b></summary>
<br>

Import only accounts you own. Profile links are sent to Monid and its data providers, so check that this fits your platform's terms. Only public data is available: RedNote and Douyin don't show view counts publicly, so Insights uses engagement instead. YouTube, WeChat and WeChat Channels can't be imported yet. You can still schedule posts for them, and paste content or public links to learn a style.

</details>

<details>
<summary><b>Can it post for me?</b></summary>
<br>

No. Platforms don't offer a common publishing API, so copy the script or save the folder and post it yourself. Saved folders go to `~/Documents/Media Desk/` by default and include the script, storyboard, cover, images and frames.

</details>

<details>
<summary><b>Where is my data?</b></summary>
<br>

Everything stays on your computer in `~/.dsh/media-desk/`, shared by the desktop and web versions. No cloud and no sign-up.

</details>

<details>
<summary><b>Does it work without an image model?</b></summary>
<br>

Yes. The script, title and storyboard text are written as usual, and the cover is made from the cover text. Connect an image model to draw the cover, images and frames too.

</details>

<details>
<summary><b>Do I have to generate images every time?</b></summary>
<br>

No. Uncheck **Draw images** next to **Draft it** and that draft gets only the title, cover text, script and storyboard text; you can also change the default in settings. Add images later with **Draw cover** or **Draw this** on any single frame. Without an image model, drawing is skipped anyway and the saved cover is composed from text.

</details>

<details>
<summary><b>Is this made by DeepSeek?</b></summary>
<br>

No. It's a community plugin. Scripts are written by the model you've set up in DeepSeek Harness and billed to your own account.

</details>

<br>

## About the author

I'm [蜗牛的科技笔记](https://www.xiaohongshu.com/user/profile/5faedce8000000000101c8a3) (Snail's Tech Notes), a tech creator on RedNote (ID `1097519508`). I use this desk every day. It's built around three problems I kept running into: losing ideas, drafts that took too long, and never checking how posts did. Issues and ideas are welcome on [GitHub](https://github.com/woniuniuniu/dsh-media-desk/issues).

## Thanks

- The [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) team, for an open plugin system to build on.
- [dsh-Go](https://github.com/ccch1mneyyy/dsh-Go), whose README layout inspired this one.

### Special thanks

To the people who tried it carefully, tracked problems down and sent fixes:

- [secountAiAccount](https://github.com/secountAiAccount), for spotting the unreadable style dropdown in dark mode ([#1](https://github.com/woniuniuniu/dsh-media-desk/issues/1)) and the settings icon that looked like a theme toggle ([#2](https://github.com/woniuniuniu/dsh-media-desk/issues/2))
- [isxiaokunos](https://github.com/isxiaokunos), for pinning down why image gateways that return relative URLs always failed, were misreported and needlessly retried, with a patch and real measurements ([#3](https://github.com/woniuniuniu/dsh-media-desk/issues/3))
- [townmi (Harry Tang)](https://github.com/townmi), for finding that opencode-go needs a session header and that the panel misreported the failure as "offline" ([#4](https://github.com/woniuniuniu/dsh-media-desk/issues/4))
- [zach22-1999](https://github.com/zach22-1999), for fixing the crash when importing X posts whose media field isn't a list ([#6](https://github.com/woniuniuniu/dsh-media-desk/pull/6))
- [chenxupeng1990-eng](https://github.com/chenxupeng1990-eng), for letting the assistant use any connected model and proposing creator analytics sync ([#5](https://github.com/woniuniuniu/dsh-media-desk/pull/5))
- [dsh-agent-sixtyseven](https://github.com/dsh-agent-sixtyseven), for tracking down why account import on Windows kept saying "Monid isn’t installed yet" and fixing both how the command is found and how it's run ([#7](https://github.com/woniuniuniu/dsh-media-desk/issues/7), [#8](https://github.com/woniuniuniu/dsh-media-desk/pull/8))
- [smallflycar](https://github.com/smallflycar), for letting the desk draw images with a GPT subscription, no separate image API needed ([#9](https://github.com/woniuniuniu/dsh-media-desk/pull/9))
- [cofftea114](https://github.com/cofftea114), for pointing out that the desk has no entry once another plugin takes over the left sidebar, and for showing how to mount it as a dsh-better-sidebar tab ([#10](https://github.com/woniuniuniu/dsh-media-desk/issues/10))
- [Feahter](https://github.com/Feahter), for the plugin market index that makes the desk a one-click install from Discover, validation and tests included ([#11](https://github.com/woniuniuniu/dsh-media-desk/pull/11)), and for the built-in version check that flags new releases in the top bar and shows the current version in Settings ([#19](https://github.com/woniuniuniu/dsh-media-desk/pull/19))
- [TerryWang9112 (Terry)](https://github.com/TerryWang9112), for adding Alibaba Cloud Bailian and Wan image generation, and for letting each draft skip images ([#12](https://github.com/woniuniuniu/dsh-media-desk/pull/12))
- [ytzhangFTD](https://github.com/ytzhangFTD), for noticing that an idea's notes disappear inside the studio and pinpointing the missing render path ([#13](https://github.com/woniuniuniu/dsh-media-desk/issues/13))
- [giuliano1101](https://github.com/giuliano1101), for finding that stats for the same post could be counted twice ([#15](https://github.com/woniuniuniu/dsh-media-desk/issues/15)) and that saving again overwrote hand edits in the export folder ([#16](https://github.com/woniuniuniu/dsh-media-desk/issues/16)), and for contributing multi-account support, Kuaishou, CLI and MCP access, version history and analytics ([#14](https://github.com/woniuniuniu/dsh-media-desk/pull/14))
- [wmaly13](https://github.com/wmaly13), for spotting the off-centre Script / Article labels in the format switch and suggesting sub-ideas under an idea ([#18](https://github.com/woniuniuniu/dsh-media-desk/issues/18))

### Community contributions and feedback

- [gcoulu](https://github.com/gcoulu), [mode365Dong](https://github.com/mode365Dong), [Logic-Leon](https://github.com/Logic-Leon), [hughieyang](https://github.com/hughieyang), [Yanverse](https://github.com/Yanverse), [Pompe11](https://github.com/Pompe11), [TJundx](https://github.com/TJundx)  Reproduced the loading failure across macOS, Windows and multiple Harness builds, and traced the 403 responses. [#27](https://github.com/woniuniuniu/dsh-media-desk/issues/27) · [#29](https://github.com/woniuniuniu/dsh-media-desk/issues/29) · [#31](https://github.com/woniuniuniu/dsh-media-desk/issues/31) · [#40](https://github.com/woniuniuniu/dsh-media-desk/issues/40)
- [aipuaipu](https://github.com/aipuaipu), [YottaChiu](https://github.com/YottaChiu), [sealamla](https://github.com/sealamla), [python3603](https://github.com/python3603)  Proposed route authentication fixes and flagged the 0.3 installation limit. [#32](https://github.com/woniuniuniu/dsh-media-desk/pull/32) · [#34](https://github.com/woniuniuniu/dsh-media-desk/pull/34) · [#39](https://github.com/woniuniuniu/dsh-media-desk/pull/39) · [#38](https://github.com/woniuniuniu/dsh-media-desk/issues/38)
- [ofri-peretz](https://github.com/ofri-peretz)  Handled media read errors that could crash the host. [#35](https://github.com/woniuniuniu/dsh-media-desk/pull/35)
- [sealamla](https://github.com/sealamla), [elon1122](https://github.com/elon1122)  Improved article extraction, duplicate job handling and recovery after failed writes, with examples from news sites. [#36](https://github.com/woniuniuniu/dsh-media-desk/pull/36)
- [YZhuAndrew](https://github.com/YZhuAndrew), [JakeLi168](https://github.com/JakeLi168)  Traced both timeouts for local image generation and the backgrounds affected by transparent themes. [#23](https://github.com/woniuniuniu/dsh-media-desk/issues/23) · [#24](https://github.com/woniuniuniu/dsh-media-desk/issues/24)
- [cityrenew](https://github.com/cityrenew), [bescriptkiddie](https://github.com/bescriptkiddie)  Suggested platform-specific drafts and contributed references, slash commands and selection editing. [#28](https://github.com/woniuniuniu/dsh-media-desk/issues/28) · [#20](https://github.com/woniuniuniu/dsh-media-desk/pull/20) · [#21](https://github.com/woniuniuniu/dsh-media-desk/pull/21)
- [gianyao](https://github.com/gianyao), [areslp](https://github.com/areslp), [JujiuYey](https://github.com/JujiuYey), [acecloud123](https://github.com/acecloud123)  Contributed native Gemini image support and suggested preserving personal illustrations and adding providers. [#26](https://github.com/woniuniuniu/dsh-media-desk/pull/26) · [#22](https://github.com/woniuniuniu/dsh-media-desk/issues/22) · [#30](https://github.com/woniuniuniu/dsh-media-desk/issues/30)
- [penny24x7](https://github.com/penny24x7), [YjAdair](https://github.com/YjAdair), [Seramys](https://github.com/Seramys), [ohalo](https://github.com/ohalo)  Added metadata for large X previews, inspired the X review workflow, and shared quality checks and directory feedback. [#33](https://github.com/woniuniuniu/dsh-media-desk/pull/33) · [#17](https://github.com/woniuniuniu/dsh-media-desk/pull/17) · [#37](https://github.com/woniuniuniu/dsh-media-desk/pull/37) · [#25](https://github.com/woniuniuniu/dsh-media-desk/issues/25)

[Issues](https://github.com/woniuniuniu/dsh-media-desk/issues) are always welcome. Every one gets read.

### Contributors

Thanks to everyone who has contributed code:

[![Contributors](https://contrib.rocks/image?repo=woniuniuniu/dsh-media-desk)](https://github.com/woniuniuniu/dsh-media-desk/graphs/contributors)

## Development

```bash
npm install && npm test        # host logic tests
npm run watch                  # rebuild when client/ changes
npm run index                  # refresh index.json after a release
scripts/dev-sandbox.sh         # run the web version in an isolated DSH_HOME
node scripts/mock-llm.mjs      # mock text and image models, no quota used
npm pack                       # build the installable tgz
```

`index.json` is the plugin market index; `npm run index` refreshes its version and publish time from the latest npm release, so run it once after every release.

`scripts/mock-monid.mjs` is a fake `monid` command that returns made-up content, so you can test the import flow for free. Wrap it as an executable named `monid` and put it first on your `PATH`.

| Path | Contents |
| --- | --- |
| `client/` | UI: idea wall, studio, chat, content, schedule, insights, styles, settings |
| `src/` | Host routes, drafting pipeline, prompts, image generation, style learning, Monid import, local storage |
| `scripts/` | Bundling, sandbox, mock models, sample asset generation, market index |
| `assets/` | Sample images and videos, all generated by `scripts/gen-assets.py` |
| `docs/assets/` | The images on this page |

Restart DeepSeek Harness after changing `src/`.

**Security:** Every route is authenticated by the host. Model output and fetched content are reduced to known fields with length limits, and only allow-listed operations run. Pasted links can't reach localhost or private networks. `monid` runs without a shell, and account IDs must match fixed formats. Please report vulnerabilities privately through [Security Advisories](https://github.com/woniuniuniu/dsh-media-desk/security/advisories/new).

<br>

<p align="center"><sub><a href="LICENSE">MIT</a> · A community plugin, not affiliated with DeepSeek. DeepSeek Harness and its marks belong to their respective owners.</sub></p>

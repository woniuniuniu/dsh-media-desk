<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/hero-zh-dark.webp">
    <img src="docs/assets/hero-zh-light.webp" alt="自媒体工作台：DSH 上最爽的创作工作台" width="100%">
  </picture>
</p>

<h1 align="center">自媒体工作台</h1>

<p align="center"><b>DeepSeek Harness 的一个插件。记一句灵感，一键做出脚本、封面、配图和分镜。</b></p>

<p align="center">由小红书科技博主 <a href="https://www.xiaohongshu.com/user/profile/5faedce8000000000101c8a3"><b>蜗牛的科技笔记</b></a> 开发，一个每天要发内容的人，给自己做的工作台。</p>

<p align="center">
  <a href="https://bozhufarm.com/dsh/"><b>介绍页和安装方法</b></a> ·
  <a href="#三步上手">安装</a> ·
  <a href="#要花钱吗">要花钱吗</a> ·
  <a href="#问答">问答</a> ·
  <a href="README.en.md">English</a>
</p>

<p align="center">
  <img alt="DeepSeek Harness 0.2.x / 0.3.x" src="https://img.shields.io/badge/DeepSeek%20Harness-0.2.x%20%2F%200.3.x-111?style=flat-square">
  <img alt="Mac 桌面版与网页版" src="https://img.shields.io/badge/Mac%20%E6%A1%8C%E9%9D%A2%E7%89%88-%E7%BD%91%E9%A1%B5%E7%89%88-111?style=flat-square">
  <a href="LICENSE"><img alt="MIT" src="https://img.shields.io/badge/MIT-%E5%BC%80%E6%BA%90-111?style=flat-square"></a>
  <a href="https://github.com/woniuniuniu/dsh-media-desk/stargazers"><img alt="Star" src="https://img.shields.io/github/stars/woniuniuniu/dsh-media-desk?style=flat-square&color=111&label=Star"></a>
</p>

<br>

<table>
<tr>
<td width="24%" align="center">
  <a href="https://bozhufarm.com"><img src="docs/assets/bozhufarm-woo.webp" width="100%" alt="博主农场的农民蜗"></a>
</td>
<td valign="top">
<h3>想用满血版？来博主农场</h3>
<p>这个插件目前还是实验项目，是跟着 DeepSeek Harness 的生态做的。</p>
<p>如果你想体验更多不同的模型，用原汁原味的满血版，可以来 <a href="https://bozhufarm.com"><b>博主农场</b></a>。写内容的模型已经帮你配好，生图模型也配好了，封面一键就能画。不用自己找密钥、配接口，打开就能做内容。</p>
<p><a href="https://bozhufarm.com"><b>打开 bozhufarm.com →</b></a></p>
</td>
</tr>
</table>

<br>

## 它是什么

装在 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 侧栏里的一个页面。先选账号，或点「全部账号」进入灵感墙，一句话记一个灵感；点开任何一条，选择文章或视频流程：文章直接写作与选段修改，视频保留口播脚本、标题、视频封面、配图和黑白线稿分镜；左边聊一句，右边就改。做好的稿子拖到日历上排期，发布之后回来看数据。

工作台有 **灵感 · 内容 · 排期 · 复盘 · 账号 · 风格 · X** 七个入口。界面有中文和英文，默认跟随 DeepSeek Harness 的语言，也可以在插件设置里固定；切到英文后，脚本、标题和分镜也用英文写。网页版在手机浏览器里也能打开。

助手输入框里敲 `@` 可以选内容原文、成稿、风格、规则、账号和复盘数据；敲 `/` 可以选成稿、排期、复盘等指令，或者选本机 `$DSH_HOME/skills` 下的 Skill 作为文字规范。上下键选择，Enter/Tab 确认，Escape 关闭；一次最多 8 项，选完指令可以直接发送。引用会显示在消息里，同一对话的追问继续使用最近的引用，清空对话后重置；聊天发起成稿时，策划和正文也会收到这些资料。上传文件只提供文件信息，不会自动识别图片或视频；Skill 不会为助手增加额外工具权限。

支持小红书、抖音、快手、B 站、公众号、TikTok、Instagram、YouTube 和 X。

## 2.9.0 上手

- **分账号创作**　同一平台可以建多个账号，分别设置风格和默认体裁。旧稿没分配账号的，可以在「未归属」里找到。同一选题做多个平台时，分别编辑副本和排期。
- **存版本**　改稿前点「保存版本」并起个名字。恢复旧版时会先备份当前稿。每次导出都新建目录，之前手改过的文件会保留。
- **发 X**　短帖和回复先放进候选稿，审核通过后去 X 确认发布，再回工作台标记已发布。排期不会代你发帖。
- **同步数据**　在「复盘 → 同步创作后台」选择自己创建的账号。可以导入 CSV、TSV 或 JSON（每批最多 2 MB、1000 条），表头可用 `作品ID,标题,播放量,点赞,收藏`。长 ID 请保留为文本。按账号与作品 ID 匹配，重复记录会跳过。
- **定时更新**　有已授权的 HTTPS 数据接口时，填写返回作品列表的 GET 地址，按需填只读 Bearer 令牌。工作台运行时约每小时更新。接口可返回 `[{"id":"123","title":"新作品","views":120,"likes":8}]`。令牌保存在本机，断开连接会删除本地授权。只有网页登录权限时可用文件导入。
- **外部工具和 AI**　在「设置 → 本机外部工具」选择只读或允许读写，保存后完全退出并重启 Harness。默认关闭，目前支持 macOS 和 Linux。本机同一系统用户的工具能读取全部账号，读写模式还允许改稿、排期和调用付费模型。详见[账号与工具说明](docs/multi-account-workspaces.md)。

<br>

## 文章与视频

<table>
<tr>
<td width="62%">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/f-studio-dark.webp">
    <img src="docs/assets/f-studio-light.webp" width="100%" alt="成稿工作区：左边对话，右边是标题、封面、脚本和六格分镜">
  </picture>
</td>
<td valign="top">
<p><b>文章：围绕一份正文持续创作。</b></p>
<p>直接写、粘贴旧稿，或输入要求让 AI 起稿；需要资料时在助手里用 @ 引用。选中正文中的一句或一段，再说怎么修改。先看原文和修改建议，接受后只替换选中的位置，放弃则保留原文。资料、观点、提纲都可以辅助写作，不需要逐步确认。</p>
<p><b>视频：保留一键成稿。</b></p>
<p>标题、口播脚本、视频封面、配图和六格分镜继续使用原流程。每条灵感单独选择文章或视频，切换时两份成稿分别保留。</p>
<p><b>说一句，就改。</b></p>
<p>「表达再直接一点」「第 3 镜换成俯拍」「封面字更有冲击力」，右边实时更新，每一步都能撤销。</p>
<p><b>拿走就能用。</b></p>
<p>文章和脚本都可编辑、复制或保存到文件夹。文章导出正文、文章封面和配图；视频保留原有分镜导出。旧文章可直接修改，既有正文和素材不会因切换流程被删除；旧稿、旧图与晚返回的 AI 候选可在版本记录查看。配图按当前正文单独规划和生成；未配置生图也能完成文字稿。</p>
</td>
</tr>
</table>

<br>

## 灵感墙

<table>
<tr>
<td valign="top" width="38%">
<p><b>一句话，一个灵感。</b></p>
<p>文字、链接、图片、视频、金句，贴进来就是一张卡片。散落在无限画布上，或者切成按时间排的信息流。</p>
<p><b>相关的灵感自己凑过来。</b></p>
<p>在中间输入「agent」回车，新灵感记下的同时，以前提到 agent 的灵感会按相关程度挪到它旁边，一眼看全。</p>
<p><b>右边有个助手。</b></p>
<p>「把今天最好的灵感一键成稿」「接下来有什么排期」「以后标题都不要超过 20 个字」，一句话就办。</p>
</td>
<td>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/f-home-dark.webp">
    <img src="docs/assets/f-home-light.webp" width="100%" alt="灵感墙的散落视图和信息流视图">
  </picture>
</td>
</tr>
</table>

<br>

## 排期

<table>
<tr>
<td width="62%">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/f-schedule-dark.webp">
    <img src="docs/assets/f-schedule-light.webp" width="100%" alt="排期日历，右边是下一条和待排期的内容">
  </picture>
</td>
<td valign="top">
<p><b>一张日历，两件事。</b></p>
<p>每天一张灵感邮票，记录你的连续天数；做好的稿子从右边拖到某一天，就排好了。</p>
<p>右上角永远是下一条要发的。</p>
</td>
</tr>
</table>

<br>

## 复盘

<table>
<tr>
<td valign="top" width="38%">
<p><b>数据进来，规则出去。</b></p>
<p>手动录入、粘贴 CSV，或者导入你自己的账号。趋势、平台分布、表现最好的内容，一眼看完。</p>
<p>从数据里提炼出来的建议，点一下就写进写作规则，以后每篇都遵守。规则还能导出成 DeepSeek Harness 的 Skill。</p>
</td>
<td>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/f-insights-dark.webp">
    <img src="docs/assets/f-insights-light.webp" width="100%" alt="复盘页：一句话总结、每日播放、平台分布、最好的内容和建议">
  </picture>
</td>
</tr>
</table>

<br>

## 风格

<table>
<tr>
<td width="62%">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/f-style-dark.webp">
    <img src="docs/assets/f-style-light.webp" width="100%" alt="风格页的分板块预设，和内容管理看板">
  </picture>
</td>
<td valign="top">
<p><b>按谁的风格写，你定。</b></p>
<p>科技数码、旅行探店、Vlog 生活、观点认知、干货教程、种草测评、情感故事、热点资讯，8 个板块 15 种博主预设，选一种就能开写。</p>
<p><b>也可以是你自己的。</b></p>
<p>导入自己的账号，或者贴几篇写过的稿子，提炼成专属风格卡，随时改。</p>
<p>内容页把所有稿子按灵感、成稿、待发布、已发布排好。看板、表格行和文章／视频详情顶部均可删除整条内容；误删后可立即撤销。未保存的正文请先保存，生成任务结束后再删除。撤销记录只保留在本次运行中，上传的图片和已导出的文件不会随内容被删除。</p>
</td>
</tr>
</table>

<br>

## 三步上手

**2.9.0** 已在 DeepSeek Harness 0.3.0-rc.2 的 Mac 桌面版和网页版验证。若升级后提示「未授权」，请确认插件已更新到 2.9.0，并完全退出再重启宿主。

- 在顶栏的「助手模型」里，通过 DeepSeek 账号或官方 API 选择 **DeepSeek V4.1 Flash · 1214**。按 [12 月 14 日更新说明](https://api-docs.deepseek.com/zh-cn/updates/)，已经选了 `deepseek-flash` 就能用新版，原来的模型选择会保留。
- 打开灵感，在「子灵感」中每行记一个想法。「新建平台版本」可一次勾选多个平台，各自成稿、排期和导出。勾选「同时生成文字稿」会逐篇使用模型额度。发布仍需手动操作。
- 在「自带图片」中上传或替换封面、配图和分镜。重新成稿和新建平台版本会保留这些图片，跳过对应位置的生图请求。移除后才会恢复生成。
- 设置 → 图片 API → 其他自定义，填入兼容服务的地址（到 `/v1` 或完整生图地址）、API Key 和模型名。支持直接返回图片及返回 `task_id` 后通过 `GET /tasks/{id}` 查询图片的服务。首次使用建议先试画一张，会消耗服务额度。
- 在助手里输入 `读链接：` 加公开网址，可读取最多三个页面，正文会作为参考交给当前模型。请勿粘贴私人链接。
- 慢速本地生图可在图片 API 的高级设置里先试单张 900 秒、每篇同时画 1 张。超时后由你决定是否重试。

**1. 安装。** 打开 DeepSeek Harness 侧栏的「插件」，先打开实验性的索引功能：DSH `0.2.2` 及以上在「实验性插件」下启用「自定义插件索引」；`0.2.1` 系列里它叫「自定义插件市场」，在「实验性插件」旁的「更多」里。打开后页面会多出「已安装」和「发现」两个标签。

切到「发现」，添加这条索引地址（加一次就够）：

```
https://raw.githubusercontent.com/woniuniuniu/dsh-media-desk/main/index.json
```

GitHub 直连不通时，换成这个 CDN 镜像，代价是它最多可能比最新发布晚 12 小时：

```
https://cdn.jsdelivr.net/gh/woniuniuniu/dsh-media-desk@main/index.json
```

在列表找到「自媒体工作台」，确认是 **2.9.0** 后安装或更新。此版本由 GitHub 分发，直接输入 npm 包名可能装到旧版。

也可以[下载 2.9.0 安装包](https://github.com/woniuniuniu/dsh-media-desk/releases/download/v2.9.0/dsh-media-desk-2.9.0.tgz)，在下载目录打开终端。桌面版先完全退出应用，按所用版本任选一条执行，装好再重启。需要联网安装依赖。

```bash
dsh plugin --profile desktop add "file:$PWD/dsh-media-desk-2.9.0.tgz"
```

```bash
dsh plugin --profile web add "file:$PWD/dsh-media-desk-2.9.0.tgz"
```

**2. 更新。** 在插件页刷新索引并点更新，或使用新版安装包。重启后在工作台设置底部核对版本号。工作台会读取项目索引中的版本号，读取失败时查询 npm。

**3. 打开。** 侧栏会出现「自媒体工作台」。第一次看到的都是示例数据，方便你先看看每个页面长什么样；点右上角「示例数据 · 清空」，换成自己的。

卸载时把 `add` 和它后面的安装地址一起换成 `remove dsh-media-desk`。你的内容一直在 `~/.dsh/media-desk/`，不会跟着删。

<br>

## 要花钱吗

插件本身免费开源，不带任何密钥。用到模型的地方，走你自己的账号。

| | 用什么 | 不接会怎样 |
| --- | --- | --- |
| **写脚本** | DeepSeek Harness 里你已经配好的模型 | 只能出结构草稿 |
| **画封面、配图、分镜** | 自己的生图 API Key，或 DSH 已注册的订阅生图工具，在插件设置里选 | 脚本和分镜文案照常，封面变成纯文字版 |
| **导入自己的账号**（可选） | 第三方服务 Monid，按次计费：小红书一个账号约 0.02 美元（一毛多），抖音、B 站、TikTok、Instagram、X 不到 1 美分 | 手动录数据，或贴内容提炼风格 |

生图支持 OpenAI 兼容图片接口（`POST {接口地址}/images/generations`）、Gemini 原生接口（`POST {接口地址}/v1beta/models/{模型}:generateContent`；接口地址填 `https://generativelanguage.googleapis.com`，设置里的尺寸会换算成画幅比例）和阿里云百炼：千问图像走同步接口，万相 2.5 及以下走异步任务接口。设置里预填了 OpenAI、xAI、Gemini、火山方舟、智谱、硅基流动、阿里云百炼、百炼 Token Plan 和百炼万相（异步），也可以自定义。填好点「试画一张」就知道通没通。一次成稿默认 9 张图，数量可调；也可以在「一键成稿」前取消「生成图片」，这次只出文字版，之后仍能单张补画。密钥只存在本机的 `settings.json`，权限 600，不进内容数据，也不会发给文字模型。

<br>

### 使用 DSH 生成工具

复用插件接入 DSH 的订阅生图能力。例如，插件已让你通过 ChatGPT（GPT）订阅在 DSH 中生成图片，工作台就可复用，无需另填图片 API Key。其他国内外服务的订阅也需由插件接入生图功能，并在工作台适配范围内；仅登录订阅或接入聊天模型并不代表支持生图。当前适配 `dsh-plugin-subscriptions`，使用的服务、账号及回退规则由该插件决定。

在设置中将「生图来源」切换到「DSH 生成工具」，可以复用 `dsh-plugin-subscriptions` 注册的 `image_generate`（含其同名冲突别名）。不需要再填 API Key；原来的 HTTP 配置（含尺寸、质量）会保留，工具的尺寸、质量单独设置，默认来源仍是图片 API。检测只确认兼容工具已注册且默认执行器公布了直接调用入口，不保证账号登录或额度；点「试画一张」会发起真实请求并消耗订阅额度。名称和参数校验不是插件身份认证，请只启用可信的工具插件。

需要宿主支持 `tools.executable()`、`tools.selectExecutor().describe()` 和独立服务的 `tools.execute()` 批量调用（已核对 DSH 0.2.2-rc.1 公共接口）。工作台通过宿主执行管线调用工具，不读取订阅凭证、不依赖订阅插件内部模块。输出仅导入 DSH 主目录 `plugins/subscriptions/images/` 内的图片，然后沿用工作台原有保存/展示流程。当前仅识别 `dsh_subscriptions_image_generate` 和 `image_generate`，不扫描任意名称的工具；其他插件即便使用同名工具，也仍需匹配参数、返回结构与输出目录。仅注册在某个 Agent 私有作用域中的工具不可用。

这是工作台的独立后台操作，不继承当前聊天会话的权限、历史开关或账号偏好；宿主全局工具策略与订阅插件当前开关仍生效。需要人工审批但没有可用会话时，宿主会拒绝调用。工具使用自己的默认提供方、账号选择及回退规则（例如 ChatGPT 未登录时可能使用 Grok），工作台不会在失败后自动换到 HTTP，也不额外重试工具请求。

当前纯 Code Mode / PTC 执行器不接受直接的根生图工具调用，会被检测为不可用；请使用支持直接调用的原生工具执行器或保留 HTTP 生图。未安装工具或旧宿主不支持上述接口时，原有 HTTP 功能不受影响。

## 导入自己的账号

「风格」或「复盘」页点「导入账号」，贴上自己的主页链接，支持小红书、抖音、B 站、TikTok、Instagram 和 X。读最近的公开内容和互动数据，进内容和复盘，顺便提炼成你的风格。再导入一次只更新数字。

第一次用要接 [Monid](https://monid.ai)，三步：

1. 把 `set up https://monid.ai/SKILL.md` 发给 DeepSeek Harness 的新会话，它会装好。
2. 到 [app.monid.ai](https://app.monid.ai/access/api-keys) 注册，创建密钥。
3. 在终端执行 `monid keys add -k 你的密钥 -l main`。密钥别发在聊天里。

插件只调用本机的 `monid` 命令，不碰密钥。

<br>

## 问答

<details>
<summary><b>只能导入自己的账号吗？</b></summary>
<br>

是。链接会发给 Monid 和它的数据服务商，请确认符合你和平台的条款。只能读到公开内容：小红书和抖音读不到播放量，复盘会改按互动算；小红书正文约 100 字，抖音是文案，B 站大多只有标题，提炼出的风格可以再手动改。公众号、视频号、YouTube 暂时导入不了，可以照常排期，风格可以贴内容或公开链接来提炼。

</details>

<details>
<summary><b>能直接发布吗？</b></summary>
<br>

不能。各平台没有统一接口，复制脚本或保存文件夹后自己发。保存的文件夹默认在 `~/Documents/自媒体工作台/`，里面有脚本、分镜脚本、视频封面、配图和分镜图。

</details>

<details>
<summary><b>我的东西存在哪？</b></summary>
<br>

全在本机 `~/.dsh/media-desk/`，桌面版和网页版共用。没有云端，没有账号系统。

</details>

<details>
<summary><b>没有生图模型也能用吗？</b></summary>
<br>

能。脚本、标题、分镜文案照常，视频封面会用封面大字合成一张纯文字版。接上生图模型后，封面、配图和分镜图都会画出来。

</details>

<details>
<summary><b>每次成稿都必须生成图片吗？</b></summary>
<br>

不是。灵感卡上的「一键成稿」旁可以取消「生成图片」，这次只生成标题、封面大字、脚本和分镜文字；设置里也能改默认值。之后想补图，点单张的「画封面」「画这张」就行。没有接生图模型时本来就会跳过画图，保存时会用封面大字合成一张纯文字封面。

</details>

<details>
<summary><b>这是 DeepSeek 做的吗？</b></summary>
<br>

不是，是社区插件。脚本由你在 DeepSeek Harness 里配置的模型生成，按你自己的账户计费。

</details>

<br>

## 作者

我是 [蜗牛的科技笔记](https://www.xiaohongshu.com/user/profile/5faedce8000000000101c8a3)，在小红书做科技内容，小红书号 `1097519508`。这个工作台是我自己每天用的：灵感记不住、成稿太慢、发完不知道效果，这三件事我都踩过，所以做成了这样。用得顺手或者不顺手，欢迎提 [Issue](https://github.com/woniuniuniu/dsh-media-desk/issues)，也欢迎来小红书找我聊。

## 致谢

- [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 团队，做了这套开放的插件系统，这个工作台才装得进去。
- [dsh-Go](https://github.com/ccch1mneyyy/dsh-Go)，这份 README 的图文排版参考了它。

### 特别感谢

谢谢这些朋友认真试用、细心排查、动手修代码：

- [secountAiAccount](https://github.com/secountAiAccount)：发现深色模式下风格下拉框看不清（[#1](https://github.com/woniuniuniu/dsh-media-desk/issues/1)），设置图标容易被当成切换深浅色（[#2](https://github.com/woniuniuniu/dsh-media-desk/issues/2)）
- [isxiaokunos](https://github.com/isxiaokunos)：定位到生图网关返回相对地址时必定失败、误报和白白重画的根因，还附上了补丁和实测数据（[#3](https://github.com/woniuniuniu/dsh-media-desk/issues/3)）
- [townmi（Harry Tang）](https://github.com/townmi)：查清 opencode-go 网关缺少会话头导致模型调用失败，并指出面板误报「模型未连接」（[#4](https://github.com/woniuniuniu/dsh-media-desk/issues/4)）
- [zach22-1999](https://github.com/zach22-1999)：修好了 X 帖子媒体字段格式不一时导入崩溃的问题（[#6](https://github.com/woniuniuniu/dsh-media-desk/pull/6)）
- [chenxupeng1990-eng](https://github.com/chenxupeng1990-eng)：让助手可以在工作台里自选模型，并提出同步创作后台数据的方案（[#5](https://github.com/woniuniuniu/dsh-media-desk/pull/5)）
- [dsh-agent-sixtyseven](https://github.com/dsh-agent-sixtyseven)：查清 Windows 上导入账号一直显示「还没装好 Monid」的两处根因，并修好了定位和调用（[#7](https://github.com/woniuniuniu/dsh-media-desk/issues/7)、[#8](https://github.com/woniuniuniu/dsh-media-desk/pull/8)）
- [smallflycar](https://github.com/smallflycar)：让工作台可以直接用 GPT 订阅生图，不用再另配图片 API（[#9](https://github.com/woniuniuniu/dsh-media-desk/pull/9)）
- [cofftea114](https://github.com/cofftea114)：指出左侧栏被别的插件接管后工作台没有入口，并给出挂到 dsh-better-sidebar 右侧栏的做法（[#10](https://github.com/woniuniuniu/dsh-media-desk/issues/10)）
- [Feahter](https://github.com/Feahter)：做了插件市场索引，粘一条地址就能在「发现」里一键安装，还带上了校验和测试（[#11](https://github.com/woniuniuniu/dsh-media-desk/pull/11)；又加了版本自查，有新版本时顶栏会提示，设置里能看到当前版本（[#19](https://github.com/woniuniuniu/dsh-media-desk/pull/19)）
- [TerryWang9112（Terry）](https://github.com/TerryWang9112)：接入阿里云百炼和万相生图，并让每次成稿可以选择只出文字、不画图（[#12](https://github.com/woniuniuniu/dsh-media-desk/pull/12)）
- [ytzhangFTD（小虾米）](https://github.com/ytzhangFTD)：发现灵感的正文进了成稿工作区就看不到，并定位到是哪一处没有渲染（[#13](https://github.com/woniuniuniu/dsh-media-desk/issues/13)）
- [giuliano1101](https://github.com/giuliano1101)：查出同一篇内容的数据会被重复计算（[#15](https://github.com/woniuniuniu/dsh-media-desk/issues/15)）、再次保存成稿会冲掉文件夹里手改的稿子（[#16](https://github.com/woniuniuniu/dsh-media-desk/issues/16)），还贡献了多账号、快手、命令行与 MCP、版本历史和复盘功能（[#14](https://github.com/woniuniuniu/dsh-media-desk/pull/14)）
- [wmaly13](https://github.com/wmaly13)：发现体裁的「脚本 / 文章」文字没有居中，还提出在一条灵感下面挂子灵感的想法（[#18](https://github.com/woniuniuniu/dsh-media-desk/issues/18)）

### 社区贡献与反馈

- [gcoulu](https://github.com/gcoulu), [mode365Dong](https://github.com/mode365Dong), [Logic-Leon](https://github.com/Logic-Leon), [hughieyang](https://github.com/hughieyang), [Yanverse](https://github.com/Yanverse), [Pompe11](https://github.com/Pompe11), [TJundx](https://github.com/TJundx)  分别在 Mac、Windows 和多版宿主复现工作台打不开，追到 403 和鉴权接口的变化。 [#27](https://github.com/woniuniuniu/dsh-media-desk/issues/27) · [#29](https://github.com/woniuniuniu/dsh-media-desk/issues/29) · [#31](https://github.com/woniuniuniu/dsh-media-desk/issues/31) · [#40](https://github.com/woniuniuniu/dsh-media-desk/issues/40)
- [aipuaipu](https://github.com/aipuaipu), [YottaChiu](https://github.com/YottaChiu), [sealamla](https://github.com/sealamla), [python3603](https://github.com/python3603)  提出路由鉴权兼容补丁，指出 0.3 正式版的安装限制。 [#32](https://github.com/woniuniuniu/dsh-media-desk/pull/32) · [#34](https://github.com/woniuniuniu/dsh-media-desk/pull/34) · [#39](https://github.com/woniuniuniu/dsh-media-desk/pull/39) · [#38](https://github.com/woniuniuniu/dsh-media-desk/issues/38)
- [ofri-peretz](https://github.com/ofri-peretz)  修复媒体读取中断可能导致宿主崩溃的问题。 [#35](https://github.com/woniuniuniu/dsh-media-desk/pull/35)
- [sealamla](https://github.com/sealamla), [elon1122](https://github.com/elon1122)  改进网页正文提取、重复成稿保护和写盘失败恢复，补充无摘要新闻页的案例。 [#36](https://github.com/woniuniuniu/dsh-media-desk/pull/36)
- [YZhuAndrew](https://github.com/YZhuAndrew), [JakeLi168](https://github.com/JakeLi168)  实测出本地生图的双重超时，定位透明主题透底的样式来源。 [#23](https://github.com/woniuniuniu/dsh-media-desk/issues/23) · [#24](https://github.com/woniuniuniu/dsh-media-desk/issues/24)
- [cityrenew](https://github.com/cityrenew), [bescriptkiddie](https://github.com/bescriptkiddie)  提出多平台版本需求，贡献助手引用、快捷指令与选段改写。 [#28](https://github.com/woniuniuniu/dsh-media-desk/issues/28) · [#20](https://github.com/woniuniuniu/dsh-media-desk/pull/20) · [#21](https://github.com/woniuniuniu/dsh-media-desk/pull/21)
- [gianyao](https://github.com/gianyao), [areslp](https://github.com/areslp), [JujiuYey](https://github.com/JujiuYey), [acecloud123](https://github.com/acecloud123)  贡献 Gemini 原生生图接口，提出保留自有插图和更多生图服务的需求与建议。 [#26](https://github.com/woniuniuniu/dsh-media-desk/pull/26) · [#22](https://github.com/woniuniuniu/dsh-media-desk/issues/22) · [#30](https://github.com/woniuniuniu/dsh-media-desk/issues/30)
- [penny24x7](https://github.com/penny24x7), [YjAdair](https://github.com/YjAdair), [Seramys](https://github.com/Seramys), [ohalo](https://github.com/ohalo)  补充 X 分享大图，为 X 工作台的候选稿与审核流程提供参考，提供插件检查方案和社区收录信息。 [#33](https://github.com/woniuniuniu/dsh-media-desk/pull/33) · [#17](https://github.com/woniuniuniu/dsh-media-desk/pull/17) · [#37](https://github.com/woniuniuniu/dsh-media-desk/pull/37) · [#25](https://github.com/woniuniuniu/dsh-media-desk/issues/25)

欢迎大家继续[提 issue](https://github.com/woniuniuniu/dsh-media-desk/issues)，每一条都会认真看。

### 贡献者

谢谢每一位提交过代码的朋友：

[![贡献者](https://contrib.rocks/image?repo=woniuniuniu/dsh-media-desk)](https://github.com/woniuniuniu/dsh-media-desk/graphs/contributors)

## 开发

```bash
npm install && npm test        # Host 逻辑测试
npm run watch                  # 监听 client/ 并重新打包
npm run index                  # 发布后更新 index.json 的版本和发布时间
scripts/dev-sandbox.sh         # 在隔离的 DSH_HOME 里跑网页版，不碰 ~/.dsh
node scripts/mock-llm.mjs      # 模拟文字和生图模型，不花额度
npm pack                       # 打出可安装的 tgz
```

`index.json` 是插件市场索引，`npm run index` 会按 npm 上的最新发布刷新里面的版本号和发布时间，所以每次发版后跑一次，索引里才是新版本。

`scripts/mock-monid.mjs` 是假的 `monid` 命令，内容全是编的，用来不花钱测导入流程：包成名为 `monid` 的可执行文件放到 `PATH` 最前面。

| 目录 | 内容 |
| --- | --- |
| `client/` | 界面：灵感墙、成稿、对话、内容、排期、复盘、风格、设置 |
| `src/` | Host 接口、成稿流水线、提示词、生图、风格提炼、Monid 导入、本地存储 |
| `scripts/` | 打包、沙盒、模拟模型、示例素材生成、插件市场索引 |
| `assets/` | 示例图片和视频，全部由 `scripts/gen-assets.py` 程序绘制 |
| `docs/assets/` | 本页的展示图 |

改了 `src/` 要重启 DeepSeek Harness。

**安全：** 每个接口都经过 Host 鉴权；模型输出和读到的外部内容只取固定字段、限制长度，操作走白名单；粘贴的链接不能访问本机和内网；调用 `monid` 不经过 shell，账号 ID 只接受固定格式。漏洞请走 [Security Advisories](https://github.com/woniuniuniu/dsh-media-desk/security/advisories/new) 私下报告。

<br>

<p align="center"><sub><a href="LICENSE">MIT</a> · 社区插件，与 DeepSeek 无关。DeepSeek Harness 的名称和标识归其所有者所有。</sub></p>

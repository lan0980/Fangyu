# 方屿 Fangyu

把时钟、清单、设备状态和常用工具放在同一个 Android 应用里。你可以从 25 个内置模块中挑选卡片，也可以用 8 种模板制作自己的模块。无需注册或配置 AI 服务。

**[下载 3.0 预览版 1 APK](https://github.com/lan0980/Fangyu/releases/download/v3.0-preview.1/Fangyu-3.0-preview.1.apk)**　·　[预览版说明](https://github.com/lan0980/Fangyu/releases/tag/v3.0-preview.1)

**[下载方屿 2.0 正式版 APK](https://github.com/lan0980/Fangyu/releases/download/v2.0/Fangyu-2.0.apk)**　·　[版本记录](CHANGELOG.md)　·　[导入样例](examples)　·　[反馈问题](https://github.com/lan0980/Fangyu/issues)

<p>
<img src="docs/home.png" width="23%" alt="桌面与浮动玻璃导航">
<img src="docs/store.png" width="23%" alt="模块库与监控分类">
<img src="docs/create.png" width="23%" alt="手动编辑与八个模板">
<img src="docs/manage.png" width="23%" alt="检查更新、说明、公告与模块管理">
</p>

以下说明与截图对应 3.0 预览版 1。截图来自 APK 同一套界面资源，在浏览器中按手机尺寸渲染。方屿的桌面位于应用内，保留手机原有的系统桌面。

## 安装与升级

- 支持 Android 8.0 及以上，需要支持现代 JavaScript 的系统 WebView。希望稳定使用请从 [GitHub 正式发布页](https://github.com/lan0980/Fangyu/releases/latest) 下载 APK。
- 已装本仓库的 v0.1.0 或 2.0 时，请直接覆盖安装。**保留原应用和应用数据**，首次打开会迁移原桌面。新安装默认展示六张卡片，升级时保持原有布局。预览版通常不能直接覆盖降级，不建议在有重要记录的主力机上尝试回退。
- 在「管理 → 检查更新」手动查询最新正式版。发现新版本时，可查看说明，打开 GitHub 下载并按 Android 提示安装。公告随安装包更新，离线也能阅读。
- 本次发布使用关闭调试的 Release 构建。为支持覆盖升级，沿用了首版在本机生成的 Android Debug 测试证书。自编译版本通常使用不同签名，无法直接覆盖官方包。

3.0 预览版 1 SHA-256 为 `d82d2dd5141d705387e19bf503974e8f67c07bd6b237ce24191dd905262fd914`。

2.0 正式版 SHA-256 为 `26fa663d6b2a94312f8cb45bc281707ff73eda0a2e11b5cd8c2abaf52f7229fa`。

## 第一次使用

1. 打开「模块库」，按效率、生活、设备或监控筛选。查看功能及数据用途，选择仅安装，或同时添加到桌面。
2. 点桌面右上角 ＋ 可再次添加同一个模块。每张卡片单独保存设置和记录。长按卡片空白处约半秒，卡片轻晃后拖到目标位置，松手保存，再点完成。也可点编辑按钮用箭头移动或移除卡片。专注卡片右下角可暂停、重置。
3. 轻点或拖动底部的玻璃导航切页。进入「管理」可暂时停用整个模块，已添加的卡片会隐藏，计时和秒表会暂停。重新启用即可恢复卡片。
4. 想制作自己的卡片，可以试试「创作 → 手动编辑 → 计数器」，填入名称“本周阅读页数”和步长 5。预览后点保存，桌面上每点一次加号就增加 5 页。

| 分类 | 模块 | 使用方式 |
| --- | --- | --- |
| 设备 · 7 | 电池状态、存储空间、运行内存 | 查看电量、充电状态、温度，以及存储和内存的总量与可用量 |
| | 网络状态、开机时长、设备信息 | 查看连接类型、联网状态、本次开机时长、机型与系统版本 |
| | 服务器监控 | 体验标有“示例”的曲线，或填写自己的 HTTPS 指标地址 |
| 效率 · 6 | 专注计时、秒表、计数器 | 倒计时 1～99 分钟、分圈记录或按指定步长增减。计时结束仅应用内提示 |
| | 今日清单、随手记、纪念日 | 勾选任务、写便签、设置日期倒计时 |
| 生活 · 7 | 时钟与天气、城市天气、世界时钟 | 查看当地时间、选城市刷新天气、换算城市时区 |
| | 习惯打卡、饮水记录、月历、星轨 | 七天目标、按杯记录、逐日安排和月相估算 |
| 监控 · 5 | 服务状态、API 余量、DeepSeek 余额 | 查询自己的服务与余量接口，或用单次密钥读取账户余额 |
| | 模块总览、用量预算 | 查看应用内插件启停情况，手填预算、累计用量和单位 |

## 本地天气与三日预报

<img src="docs/weather.png" width="240" align="right" alt="天气选择页示意，使用模拟天气数据">

- 新装首次进入桌面或添加天气卡片时，可授权使用前台大致位置。已授权时，新添加的天气卡片自动定位。2.0 的卡片保留原城市，点「使用当前位置」开启。
- 拒绝授权、系统网络定位不可用时，可以手选 38 个常用城市。输入城市名可以筛选，点「联网查找」搜索更多地点。个别地名可尝试拼音，例如 Huzhou。
- 点「关闭自动定位」或手选城市可停止跟随。自动模式显示“当前位置”，不反查详细地址。截图使用模拟天气数据。

<br clear="both">

## 创作、导入与分享

- **手动编辑**　选择基础功能，按字段提示填写，预览会同步变化。
- **代码编辑**　修改 JSON 配置，可以在表单和代码间切换。只接受下表定义的字段，不执行脚本。
- **文件导入**　通过系统文件选择器导入 UTF-8 JSON，或导入根目录只有 `module.json` 的 ZIP。整个文件上限 64 KiB，解压后的 JSON 上限 16 KiB。试试 [示例 ZIP](https://github.com/lan0980/Fangyu/raw/refs/heads/main/examples/timer.zip)。导入后可编辑，**确认保存**才会加入应用。

每个定义包含 `title`、`type` 和一个模板参数。名称为 1～16 个字符。

```json
{ "title": "本周阅读页数", "type": "counter", "step": 5 }
```

| 模板与示例 | 参数 | 可填内容 |
| --- | --- | --- |
| [纪念日](examples/day.json) | `days` | 从添加当天算起 0～9999 天 |
| [专注计时](examples/timer.json) | `minutes` | 1～99 分钟 |
| [今日清单](examples/todo.json) | `tasks` | 字符串数组，1～20 项，每项最多 48 字 |
| [随手记](examples/note.json) | `text` | 最多 1000 字 |
| [计数器](examples/counter.json) | `step` | 每次增减 1～9999 |
| [习惯打卡](examples/habit.json) | `goal` | 近七天目标 1～7 天 |
| [世界时钟](examples/world.json) | `city` | 手动编辑列表里的城市中文名 |
| [饮水记录](examples/water.json) | `ml` | 每杯 1～2000 毫升 |

## 文件保存与删除

保存后，方屿将模块定义、桌面、卡片设置和记录写入 Android 应用内部数据目录的 `files/workspace.json`。可以移动或删除导入原件。正常清除缓存不会影响这些内容。方屿无需读取整个手机存储。

- 移除一张卡片只删除这张卡片的记录。卸载模块会删除其全部卡片，停用则保留数据。
- 「管理 → 自建模块」可以编辑副本，或导出 JSON、ZIP。导出只包含初始定义，可能包含清单和便签原文，分享前请核对。后续记录、桌面布局和服务器地址均不在导出范围内。
- **清除应用数据或卸载方屿会丢失本机内容**。目前没有云同步和整机备份恢复功能。

## 网络与隐私

- 仅已启用且已添加的本机设备卡片在桌面前台按需读取，约每 15 秒刷新。设备读数不会上传。不读取手机序列号、Wi-Fi 名称、系统日历。
- 检查更新时访问 GitHub 的 `releases/latest` 接口。在线监控均需手动刷新。
- 自动天气启用后，在应用桌面前台约每 30 分钟更新，向 [Open-Meteo](https://open-meteo.com/en/docs) 发送四舍五入至两位小数的经纬度。方屿不申请后台和精确定位，不保存设备坐标。手选会保存所选地点的坐标并用于刷新。联网搜索会把输入地名发送至 [地名服务](https://open-meteo.com/en/docs/geocoding-api)。免费服务适用于[非商业使用](https://open-meteo.com/en/pricing)，网络可用性因地区而异。天气数据归属 [Open-Meteo](https://open-meteo.com/)，依据 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 使用，应用将天气代码转换为中文并对温度取整。
- 服务器卡片默认标明「示例」。填写自有的 HTTPS 只读地址后，应用按需发起 GET 请求。成功时显示读数和本地读取时间，失败时标注并保留该地址的上次读数。曲线仅用于示例，不推算真实历史。
- 指标接口需返回 HTTP 200，JSON 正文上限 64 KB。`cpu` 和 `memory` 为 0 到 100 的百分数，`upload` 为非负 MB/s。禁止在地址中放置密码、密钥等敏感信息。当前版本不支持查询参数、登录或重定向。请仅连接有访问权限的服务。

```json
{"cpu":28,"memory":64,"upload":3.8}
```

- 服务状态要求返回 `{"ok":true,"version":"1.2"}`，其中版本可选，耗时包括本次网络往返。请求失败和服务报告异常分开显示。
- API 余量要求返回 `{"remaining":760,"total":1000,"unit":"次"}`，单位可以自定。没有接口时可用「用量预算」手动记账。两种自有接口都沿用上面的 HTTPS 限制。
- [DeepSeek 余额](https://api-docs.deepseek.com/zh-cn/api/get-user-balance/) 只向 `https://api.deepseek.com/user/balance` 发送单次输入的密钥。方屿不保存密钥，接口地址、余额读数、账户可用状态和时间等信息保存在本机。请勿向他人分享密钥或未遮挡的截图。

## 开发与验证

使用 JDK 17 或 21、Android SDK 36、Build Tools 35.0.0 并设置 `ANDROID_HOME`。仓库含 Gradle 8.14.3 Wrapper。Release 构建输出未签名文件，签名密钥不随源码分发。

```powershell
.\gradlew.bat :app:assembleDebug :app:assembleRelease :app:lintRelease
javac -encoding UTF-8 -d build/classes app/src/main/java/io/github/lan0980/fangyu/ModuleFile.java tests/ModuleFileTest.java
java -cp build/classes ModuleFileTest
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node tests/smoke.cjs
```

浏览器测试可设置 `BROWSER_CHANNEL=msedge` 使用已安装的 Edge，设置 `SCREENSHOTS=1` 更新截图。测试覆盖模块操作、三种创作方式、旧数据迁移与写入失败、模拟设备和网络回调、版本比较、长按触摸排序、取消拖动、天气授权与拒绝、余额密钥不写入桌面数据、导航拖动与多尺寸布局。系统文件选择器、实机传感器和覆盖升级见 [真机验收清单](docs/device-test.md)。

[Android 层](app/src/main/java/io/github/lan0980/fangyu) 负责系统接口、文件读写与 HTTPS。界面资源位于 [assets](app/src/main/assets)，其中 `core.js` 管理定义和状态，`modules.js`、`extras.js`、`services.js` 和 `weather.js` 实现卡片，`studio.js` 负责创作，`interface.js` 负责导航与设置，`drag.js` 处理拖动，`app.js` 处理页面切换和操作。

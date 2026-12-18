# 方屿 Fangyu

[![授权 MIT](https://img.shields.io/badge/License-MIT-2867df.svg)](LICENSE) [![Android 8.0+](https://img.shields.io/badge/Android-8.0%2B-147858.svg)](docs/device-test.md)　[正式发布](https://github.com/lan0980/Fangyu/releases/latest) · [全部版本](https://github.com/lan0980/Fangyu/releases) · [反馈问题](https://github.com/lan0980/Fangyu/issues/new/choose) · [参与开发](CONTRIBUTING.md) · [隐私说明](PRIVACY.md)

把时钟、清单、设备状态和常用工具放在同一个 Android 应用里。3.1 正式版可以从 39 个内置模块中挑选卡片，也可以用 8 种模板制作自己的模块。无需注册或配置 AI 服务。

**[下载方屿 3.1 正式版 APK](https://github.com/lan0980/Fangyu/releases/download/v3.1/Fangyu-3.1.apk)**　·　[正式版说明](https://github.com/lan0980/Fangyu/releases/tag/v3.1)　·　[3.2 Beta 10](https://github.com/lan0980/Fangyu/releases/tag/v3.2-preview.10)

[版本记录](CHANGELOG.md)　·　[导入样例](examples)

**[下载方屿 3.2 Beta 10 APK](https://github.com/lan0980/Fangyu/releases/download/v3.2-preview.10/Fangyu-3.2-preview.10.apk)**　在「设置 → 检查更新 → 测试版」下载，旧版入口在「管理」。测试版可能出现异常或导致数据丢失，请先备份重要记录。建议覆盖安装，卸载会清除本机数据，升级后无法直接降级到 3.1。

### 3.2 Beta 10 测试版

- 导航栏长按后会轻微抬起，快滑时沿移动方向拉伸，停下时回弹。取消手势会回到原页。
- 服务器卡片开启自动检测后，应用进入后台也会尝试检查。系统省电策略可能延迟检测，进程结束后停止。回到前台自动合并记录。
- 新版本使用居中公告卡，可直接查看变更、下载或取消。本机记住首次确认的测试版风险，仍需手动同意安装。
- 工具箱优先推荐桌面已有工具及常用搭配。推荐在本机计算。

[设计依据和卡片组合建议](docs/design-beta10.md)

#### 其他功能

- 数码账本宽卡片先显示最多四台设备的总览。点小格看详情，上下滑动可依次看每台设备的大卡。想直接从大卡开始，在「桌面展示与排序」只选一台。
- 下载测速改用 Android 原生六路错峰下载，每约半秒更新曲线。标准 60 秒、快速 30 秒，稳定均速排除开头约 3 秒。文件大小和单位对齐，测速前收起空白图表。
- 应用在前台时，服务状态和服务器指标约每分钟自动访问一次已配置的地址。可逐卡或逐台关闭。旧卡片明确关闭的设置会保留。
- 整个底栏加入背景折射，拖动时保留放大镜。实际显示取决于 WebView 支持情况。

[测速面板](docs/beta9-speed.png)

#### Beta 8 改进

- 数码账本宽卡片一次可看 1 至 4 台设备的名称、使用天数和日均花费。在「桌面展示与排序」按顺序点选，滑动卡片还能查看其他设备。方卡仍显示单台。
- 新增可选设备标签，可选手机、平板、笔记本、组装电脑等，也能自填或留空。
- 底栏拖动时，放大镜随手指移动，边缘折射图标和文字。松手后恢复淡色选中背景，减轻文字字重。实际效果取决于 Android WebView。
- 设置页重新分组，集中显示版本、许可和更新入口。点「GitHub 项目」可前往仓库自行点星。

[账本](docs/beta9-gear.png) · [底栏拖动](docs/beta9-drag.png) · [设置](docs/beta9-settings.png) · [深色外观](docs/beta9-dark.png)

#### Beta 7 改进

- 下载测速固定使用开始时的网络。切网中断后刷新网络状态，自动上限在计费网络下回到 500 MB，重试前仍需确认。手动选择的上限会保留。
- 停止或中断测速后清空本次曲线、峰值和均速，保留已保存的卡片。关闭后重新测速，旧结果不会覆盖新读数。
- 习惯卡片翻页时，页码和打卡按钮保持原位，方便连续切换后立即为当前习惯打卡。

#### 此前已加入的功能

- 下载耗时默认标准 60 秒，可选快速 30 秒。输入文件大小后点「开始测速」，实时查看曲线、峰值和预计用时。稳定均速排除开头约 3 秒，保存后桌面小卡片也会显示曲线。
- 测速按当前网络从 Cloudflare 下载测试数据。上限可选 500 MB、2 GB、8 GB，达到上限、切换网络或退出测速会提前停止。计费网络默认 500 MB，开始前再次确认。实际流量还包含协议开销。
- 整理桌面时保留两侧滑动空间，隐藏滑轨图形。导航栏、卡片和弹窗统一玻璃高光与边缘，拖动导航时高光跟随手指移动。
- 数码账本可滚动选择年月日、分笔记录维修费和查看转卖收益。退出未保存的编辑会提示，删除设备可撤销。
- 桌面卡片可选择「隐藏并保留记录」，在「工具箱 → 管理」恢复。永久删除会清除该卡片记录。

<p>
<img src="docs/beta6-spark.png" width="23%" alt="下载耗时与桌面曲线">
<img src="docs/beta6-speed.png" width="23%" alt="60 秒标准测速，模拟数据">
<img src="docs/beta6-calendar.png" width="23%" alt="深色日期滚轮">
<img src="docs/beta6-settings.png" width="23%" alt="设置">
</p>

截图中的网络和测速结果为模拟数据。3.2 Beta 10 测试包 SHA-256 为 `383bc7cf1a14512d57e905929e2f1b8a44dc6a8d431da8c986b7296a51ae6bb4`。

在「设置 → 检查更新」（旧版为「管理」）可关闭自动查询或单独关闭测试版提醒。使用应用时默认每 30 分钟查询一次 GitHub，优先提醒可升级的正式版。首次在应用内下载测试版时会提示风险，确认后在本机记住选择。

测试版支持检测网站、纯文本健康接口、Better Stack、Atlassian Statuspage 和可选的云主机快照。[配置说明](docs/monitor.md) 包括无法直连时的选择。

测试版还在「工具箱 → 生活」新增数码账本。每本可记录多台设备，选一台在桌面展示。日均成本为（实付价 ＋ 维修费 − 转卖回款）÷ 使用天数，按自然日计算，含购买日和停用日。使用中算到今天，停用后保留历史记录。

### 3.1 正式版界面

<p>
<img src="docs/home.png" width="23%" alt="桌面与浮动玻璃导航">
<img src="docs/dark.png" width="23%" alt="深色桌面与夜景时钟">
<img src="docs/appearance.png" width="23%" alt="跟随系统、浅色和深色">
<img src="docs/store.png" width="23%" alt="工具箱与离线工具">
</p>
<p>
<img src="docs/tools.png" width="23%" alt="工具分类">
<img src="docs/discount.png" width="23%" alt="折扣计算">
<img src="docs/create.png" width="23%" alt="手动编辑与八个模板">
<img src="docs/manage.png" width="23%" alt="检查更新、说明、公告与模块管理">
</p>

以下说明与截图对应 3.1 正式版。截图来自 APK 同一套界面资源，在浏览器中按手机尺寸渲染。方屿的桌面位于应用内，保留手机原有的系统桌面。

## 安装与升级

- 支持 Android 8.0 及以上，需要支持现代 JavaScript 的系统 WebView。希望稳定使用请从 [GitHub 正式发布页](https://github.com/lan0980/Fangyu/releases/latest) 下载 APK。
- 已装 3.0.1、3.0 正式版或 3.0 预览版 4、5 时，打开「管理 → 检查更新 → 正式版 → 下载更新」，按系统提示确认。若旧版提示未获取到有效安装包信息，请先从上方下载 APK 覆盖安装一次。
- 已装本仓库的旧版时，请直接覆盖安装。**保留原应用和应用数据**，首次打开会迁移原桌面。新安装默认展示六张卡片，升级时保持原有布局。测试版通常不能直接覆盖降级，不建议在有重要记录的主力机上尝试回退。
- 其他旧版可直接下载上方 APK 升级。
- 本次发布使用关闭调试的 Release 构建。为支持覆盖升级，沿用了首版在本机生成的 Android Debug 测试证书。自编译版本通常使用不同签名，无法直接覆盖官方包。

3.1 正式版 SHA-256 为 `33e5190d4212676a8a4cff3982741968f72e986c423fb44dcbe8ed2e08f528e2`。

3.0.1 正式版 SHA-256 为 `6b58b5fb4d1351276e6db75c7f12896ce1358e36be38d8456bc498b0573603c6`。

3.0 正式版 SHA-256 为 `ff71637697efb6d2378916f6dc20e932ea53763c8fa09183b8ff558c68d56c44`。

2.0 正式版 SHA-256 为 `26fa663d6b2a94312f8cb45bc281707ff73eda0a2e11b5cd8c2abaf52f7229fa`。

## 3.1 的桌面与天气

<p>
<img src="docs/trend.png" width="30%" alt="6 小时走势，使用模拟数据">
<img src="docs/hourly.png" width="30%" alt="24 小时预报，使用模拟数据">
<img src="docs/design.png" width="30%" alt="自定义标题、配色、圆角和间距">
</p>

长按卡片进入编辑，点右上角的调色盘，或打开「管理 → 外观 → 自定义桌面」。给桌面起名，在晨雾、松风、藤花、杏霞和岩灰中选择背景，调整圆角和间距。修改时可看小样，点「保存外观」后生效。点「恢复默认外观」再保存可还原样式，保留卡片位置与内容。

在「工具箱 → 效率」安装「目标进度」，填入名称、已完成、总量和单位。比如把阅读目标设为 80 页，读完 32 页时，桌面显示 40%。

## 自由摆放卡片

<p>
<img src="docs/desktop.png" width="23%" alt="编辑桌面，专注右边留空，今日清单放在下一行左侧">
<img src="docs/editDark.png" width="23%" alt="深色编辑模式与圆形移除按钮">
<img src="docs/spaced.png" width="23%" alt="清单拉成横卡，专注右边仍然留空">
<img src="docs/collection.png" width="23%" alt="三地时钟、可翻页的主机与按月龄渲染的月相">
</p>

1. 长按「今日清单」约半秒，拖到下一行左边的虚线格，松手后「专注计时」的右边会留空。靠近底栏会继续向下滚动。编辑时直接拖动卡片，点左上角的圆形减号，确认后移除该卡片。
2. 沿卡片边缘的弧线横向拉伸，右列方块向左拉。松手后吸附为方块（1 × 1）或横卡（2 × 1）。占用其他卡片的位置时，会优先交换位置，放不下的卡片移到后面的空位。
3. 松手保存，点「完成」退出编辑。窄屏两列与宽屏四列分别记录位置，共用卡片宽度。已有自定义布局时，新加的卡片排在末尾。

### 横卡可以显示什么

- 点世界时钟选择三座城市。方块显示第一座，横卡并排显示三地时间和日期。
- 点服务器卡片，选择「在这张卡片添加主机」。退出编辑后在卡片内上下滑动或点页码切换，点卡片可刷新或移除当前主机。
- 星轨使用 [NASA 科学可视化工作室的 LROC 月面纹理](https://svs.gsfc.nasa.gov/4720/)（NASA / GSFC / Arizona State University）。受光面按平均朔望月和当前时间在本机估算，供日常参考。
- 存储卡优先使用 [Android 的设备总容量](https://developer.android.com/reference/android/app/usage/StorageStatsManager#getTotalBytes(java.util.UUID))，按十进制 GB 显示。旧版读取数据分区，单位为 GiB。系统无法提供整机容量时会显示「数据分区」。

## 外观与工具箱

默认跟随 Android 系统深浅色。打开「管理 → 外观」可固定浅色或深色。哑光背景上方的玻璃底栏会随下方卡片改变色彩，拖动时高光跟随手指。拖回原页会保留滚动位置，轻点当前页签可回到顶部。不支持背景模糊的 WebView 会使用实色底栏。

进入「工具箱 → 工具」，点名称就能离线试算。比如在折扣计算里输入原价 199、折数 8、折后再减 10，可看到实付 149.20 元，节省 49.80 元。点「添加到桌面」保存参数，再次打开卡片可以继续计算。文字统计只保留工具入口。

## 应用内更新

<img src="docs/updates.png" width="205" align="right" alt="检查更新页，已选择正式版">

打开 **管理 → 检查更新**，点选通道即可查询。选择随桌面一起保存在本机。手动检查默认使用当前安装版本对应的通道。旧客户端将「测试版」称为「预览版」。

- **正式版** 只检查 GitHub 最新正式发布。适合日常使用。
- **测试版** 只选择同时具有 `-preview.N` 标签和预发布标记的版本。应用内显示为 Beta N，正式版只显示版本号。两条通道共享应用和本机数据。
- 从 3.2 Beta 3 开始，自动检查和手动选择通道分别设置。自动检查在前台空闲时运行，避开桌面编辑、创作、输入和弹窗。不想安装测试版时，可选「等正式版，关闭测试版提醒」，仍可手动查询测试版。
- 有更新时，查看更新内容并点「下载更新」。方屿直接从本仓库下载 APK，无需打开浏览器。关闭面板后可再次进入查看进度。可以取消下载，失败后可重新检查。
- 切换通道只改变检查范围。3.1 正式版可覆盖 3.0.1、3.0 正式版和 3.0 预览版。安装较新的测试版后，需等待更高的正式版才能切回安装。
- 查询受限时，按通道改读本仓库的备用清单。APK 直链请求失败时会尝试 GitHub 发布资源接口。沿用当前网络和 VPN 设置。若所有路径均受阻，请检查网络分流后重试。

<br clear="both">

<img src="docs/download.png" width="205" align="right" alt="模拟后续版本下载进度">

### 下载完成后

1. 等待方屿核对大小、SHA-256、包名、版本和签名。安装包必须与当前应用签名一致，版本号必须更高。
2. 点「安装更新」。如果尚未授权，请在系统设置里允许方屿安装应用并返回。随后在 Android 安装界面确认。取消安装后可以重试或删除安装包。
3. 安装完成后重新打开方屿。安装包临时存放在应用私有缓存，应用进程重启或缓存被清理后需要重新下载。

进度截图使用模拟的后续版本和下载数据。实际可用版本以 [GitHub 发布记录](https://github.com/lan0980/Fangyu/releases) 为准。

<br clear="both">

## 第一次使用

1. 打开「工具箱」，按工具、效率、生活、设备或监控筛选。查看功能及数据用途，选择仅安装，或同时添加到桌面。
2. 点桌面右上角 ＋ 可再次添加同一个模块。每张卡片单独保存设置和记录。长按卡片空白处约半秒，卡片轻晃后拖到目标位置，松手保存，再点完成。也可点编辑按钮进入调整模式。专注卡片右下角可暂停、重置。
3. 轻点或拖动底部的玻璃导航切页。进入「管理」可暂时停用整个模块，已添加的卡片会隐藏，计时和秒表会暂停。重新启用即可恢复卡片。
4. 想制作自己的卡片，可以试试「创作 → 手动编辑 → 计数器」，填入名称“本周阅读页数”和步长 5。预览后点保存，桌面上每点一次加号就增加 5 页。

| 分类 | 模块 | 使用方式 |
| --- | --- | --- |
| 工具 · 13 | 单位换算、折扣计算、百分比 | 长度、重量、面积、温度与存储换算，计算实付、占比、增减幅度等 |
| | 日期间隔、文字统计 | 可选包含首尾日期，按 Unicode 码点统计字符数，同时显示行数和 UTF-8 字节数 |
| | AA 分账、单价对比 | 按分分摊余数、比较同单位商品单价 |
| | 下载耗时、图片尺寸、视频体积 | 用带宽估算理想耗时、按比例推算新高度、用总码率估算体积 |
| | 跑步配速、用电量、百公里油耗 | 计算每公里耗时、恒定功率下的电量和费用、平均油耗 |
| 设备 · 7 | 电池状态、存储空间、运行内存 | 查看电量、充电状态、温度，以及存储和内存的总量与可用量 |
| | 网络状态、开机时长、设备信息 | 查看连接类型、联网状态、本次开机时长、机型与系统版本 |
| | 服务器监控 | 体验标有“示例”的曲线，或填写自己的 HTTPS 指标地址 |
| 效率 · 7 | 专注计时、秒表、计数器 | 倒计时 1～99 分钟、分圈记录或按指定步长增减。计时结束仅应用内提示 |
| | 今日清单、随手记、纪念日 | 勾选任务、写便签、设置日期倒计时 |
| | 目标进度 | 按自定总量、单位记录完成比例 |
| 生活 · 7 | 时钟与天气、城市天气、世界时钟 | 查看当地时间、选城市刷新天气、换算城市时区 |
| | 习惯打卡、饮水记录、月历、星轨 | 七天目标、按杯记录、逐日安排和月相估算 |
| 监控 · 5 | 服务状态、API 余量、DeepSeek 余额 | 查询自己的服务与余量接口，或用单次密钥读取账户余额 |
| | 模块总览、用量预算 | 查看应用内插件启停情况，手填预算、累计用量和单位 |

## 本地天气、逐小时曲线和三日预报

<img src="docs/weather.png" width="240" align="right" alt="天气选择页示意，使用模拟天气数据">

- 「时钟与天气」和「城市天气」横卡显示从当地当前小时起的 6 小时气温曲线。方卡显示摘要。点开任意尺寸，横滑查看 24 小时天气和降水概率，缺失概率用「—」表示。预报采用所选城市时间，时钟和刷新时间采用手机时间。
- 手选城市或开启自动定位后，应用桌面在前台约每半小时及跨整点尝试刷新。离线时保留上一次成功预报，请留意刷新时间。
- 新装首次进入桌面或添加天气卡片时，可授权使用前台大致位置。已授权时，新添加的天气卡片自动定位。2.0 的卡片保留原城市，点「使用当前位置」开启。
- 拒绝授权、系统网络定位不可用时，可以手选 38 个常用城市。输入城市名可以筛选，点「联网查找」搜索更多地点。个别地名可尝试拼音，例如 Huzhou。
- 点「关闭自动定位」或手选城市可停止跟随。自动模式显示“当前位置”，不反查详细地址。截图使用模拟天气数据。

<br clear="both">

## 创作、导入与分享

- **手动编辑**　选择基础功能，按字段提示填写，预览会同步变化。
- **代码编辑**　修改 JSON 配置，可以在表单和代码间切换。只接受下表定义的字段，不执行脚本。
- **文件导入**　通过系统文件选择器导入 UTF-8 JSON，或导入根目录只有 `module.json` 的 ZIP。从 Beta 5 起整个文件上限 260 KiB，JSON 上限 256 KiB（3.1 分别为 64 和 16 KiB）。试试 [示例 ZIP](https://github.com/lan0980/Fangyu/raw/refs/heads/main/examples/timer.zip)。导入后可编辑，**确认保存**才会加入应用。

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
- 检查更新时按所选通道访问 GitHub 的 `releases/latest` 或 `releases?per_page=10` 接口。3.1 在线监控需手动刷新。从 3.2 预览版 2 起可为服务状态卡片单独开启前台定时检测。
- 自动天气启用后，在应用桌面前台按需更新，向 [Open-Meteo](https://open-meteo.com/en/docs) 发送四舍五入至两位小数的经纬度。天气仅请求前台大致位置，不保存设备坐标。方屿不申请后台定位。手选会保存所选地点的坐标并用于刷新。联网搜索会把输入地名发送至 [地名服务](https://open-meteo.com/en/docs/geocoding-api)。免费服务适用于[非商业使用](https://open-meteo.com/en/pricing)，网络可用性因地区而异。天气数据归属 [Open-Meteo](https://open-meteo.com/)，依据 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 使用，应用将天气代码转换为中文并对温度取整。
- 服务器卡片默认标明「示例」。填写自有的 HTTPS 只读地址后，应用按需发起 GET 请求。成功时显示读数和本地读取时间，失败时标注并保留该地址的上次读数。曲线仅用于示例，不推算真实历史。
- 指标接口需返回 HTTP 200，JSON 正文上限 64 KB。`cpu` 和 `memory` 为 0 到 100 的百分数，`upload` 为非负 MB/s。禁止在地址中放置密码、密钥等敏感信息。当前版本不支持查询参数、登录或重定向。请仅连接有访问权限的服务。

```json
{"cpu":28,"memory":64,"upload":3.8}
```

- 3.1 的服务状态要求返回 `{"ok":true,"version":"1.2"}`，其中版本可选，耗时包括本次网络往返。请求失败和服务报告异常分开显示。
- API 余量要求返回 `{"remaining":760,"total":1000,"unit":"次"}`，单位可以自定。没有接口时可用「用量预算」手动记账。两种自有接口都沿用上面的 HTTPS 限制。
- [DeepSeek 余额](https://api-docs.deepseek.com/zh-cn/api/get-user-balance/) 只向 `https://api.deepseek.com/user/balance` 发送单次输入的密钥。方屿不保存密钥，接口地址、余额读数、账户可用状态和时间等信息保存在本机。请勿向他人分享密钥或未遮挡的截图。

## 开发与验证

使用 JDK 17 或 21、Android SDK 36、Build Tools 35.0.0 并设置 `ANDROID_HOME`。仓库含 Gradle 8.14.3 Wrapper。Release 构建输出未签名文件，签名密钥不随源码分发。

```powershell
.\gradlew.bat :app:assembleDebug :app:assembleRelease :app:lintRelease
javac -encoding UTF-8 -d build/classes app/src/main/java/io/github/lan0980/fangyu/ModuleFile.java tests/ModuleFileTest.java
java -cp build/classes ModuleFileTest
javac -encoding UTF-8 -d build/classes app/src/main/java/io/github/lan0980/fangyu/UpdateFile.java tests/UpdateFileTest.java
java -cp build/classes io.github.lan0980.fangyu.UpdateFileTest
javac -encoding UTF-8 -d build/classes app/src/main/java/io/github/lan0980/fangyu/SpeedWindow.java tests/SpeedWindowTest.java
java -cp build/classes io.github.lan0980.fangyu.SpeedWindowTest
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node tests/smoke.cjs
node tests/compact.cjs
```

浏览器测试可设置 `BROWSER_CHANNEL=msedge` 使用已安装的 Edge，设置 `SCREENSHOTS=1` 更新截图。测试覆盖模块操作、三种创作方式、旧数据迁移与写入失败、模拟设备和网络回调、版本比较、模拟下载与安装状态、长按触摸摆放、跨行留空、拉宽与缩小、取消拖动、跨午夜逐小时预报、断网缓存、桌面外观保存与取消、目标进度、天气授权与拒绝、余额密钥不写入桌面数据、导航拖动、系统主题切换、工具计算与多尺寸布局。系统文件选择器、实机传感器和覆盖升级见 [真机验收清单](docs/device-test.md)。

[Android 层](app/src/main/java/io/github/lan0980/fangyu) 负责系统接口、文件读写与 HTTPS。界面资源位于 [assets](app/src/main/assets)，其中 `core.js` 管理定义和状态，`modules.js`、`extras.js`、`services.js` 和 `weather.js` 实现卡片，`studio.js` 负责创作，`interface.js` 负责导航与设置，`layout.js` 计算网格位置，`drag.js` 处理拖动和调整宽度，`theme.js` 同步外观，`personal.js` 管理桌面自定义和目标进度，`tools.js` 提供离线工具，`updates.js` 负责筛选发布、比较版本并显示进度，`UpdateFile.java` 和 `UpdateManager.java` 负责下载、校验和请求系统安装，`app.js` 处理页面切换和操作。

## 维护更新清单

上传 APK 后，用 `gh api repos/lan0980/Fangyu/releases/tags/v3.1 | node updates/index.cjs` 生成对应通道的备用清单。替换命令中的版本标签，核对包名、大小和摘要，再将相应 JSON 提交到 main。正式发布标为 Latest，测试发布标为 Pre-release，两个通道的 Android versionCode 按发布顺序递增。

## 许可与协作

方屿的原创代码按 [MIT 许可证](LICENSE) 发布。允许商用、修改和闭源分发，分发副本或实质性部分时请保留版权与许可声明。该声明随 APK 放在 `assets/LICENSE`。第三方数据和服务有各自的条款，商业部署前请核对天气服务的使用条件。

欢迎[提出建议](https://github.com/lan0980/Fangyu/issues/new/choose)或按[贡献指南](CONTRIBUTING.md)提交改动。请遵守[社区行为准则](CODE_OF_CONDUCT.md)，涉及漏洞或敏感数据请[私密报告](SECURITY.md)。

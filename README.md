# 方屿 Fangyu

方屿是一款 Android 卡片工作台。用户在应用内安装模块，再把需要的卡片放到桌面。一个模块可以生成多张卡片，每张卡片独立保存设置和状态。v0.1.0 使用预置功能与本地模板，不需要模型、账号或 API 密钥。

[下载 Android 测试包](https://github.com/lan0980/Fangyu/releases/tag/v0.1.0) · [真机测试清单](docs/device-test.md) · [可导入示例](examples)

<p>
<img src="docs/home.png" width="23%" alt="我的桌面">
<img src="docs/store.png" width="23%" alt="模块库">
<img src="docs/create.png" width="23%" alt="模板创建">
<img src="docs/manage.png" width="23%" alt="模块管理">
</p>

以上截图来自打包前的同一套页面资源，使用桌面浏览器模拟手机尺寸。

## 试用

1. 在「模块库」搜索模块，查看数据使用说明，再选择仅安装或直接添加卡片。
2. 在「桌面」点卡片打开详情，点右上角的加号再添加一个实例。编辑模式支持前移、后移和移除。
3. 在「管理」中停用模块会隐藏它的所有卡片并暂停计时。重新启用后可继续使用。卸载模块会一并删除对应卡片及其配置。
4. 在「创作」中使用表单、手写 JSON 或导入本地文件。预览后保存即可生成个人模块。可在「管理」中再次导出初始定义。

| 内置模块 | 可用功能 |
| --- | --- |
| 时钟与天气 | 本机时钟与日期，选择城市后手动刷新天气 |
| 城市天气 | 每张卡片独立选择城市，显示温度、天气、湿度与读取时间 |
| 服务器监控 | 示例曲线，或手动读取自定义 HTTPS 接口的 CPU、内存和上行速率 |
| 专注计时 | 1 到 99 分钟，开始、暂停、重置和按结束时间恢复。仅应用内提示 |
| 今日清单 | 增删和勾选任务，桌面显示前三项，内容保留到手动删除 |
| 纪念日 | 修改目标日期，显示还有几天、今天或已经过去的天数 |
| 饮水记录 | 每杯 250 ml，支持撤销，按手机本地日期重置 |
| 星轨 | 根据平均朔望月估算月相和照明度 |

## 自建模块格式

UTF-8 JSON，最大 16 KB。标题限 1 到 16 个字符。每个文件只声明一个模块，字段必须与对应模板一致。首版不执行用户脚本，不加载远程插件。

```json
{"type":"day","title":"项目上线","days":18}
```

- [纪念日](examples/day.json) 使用整数 `days`，范围 0 到 9999。每次添加卡片时按当天计算目标日期。
- [专注计时](examples/timer.json) 使用整数 `minutes`，范围 1 到 99。
- [清单](examples/todo.json) 使用 `tasks` 字符串数组，1 到 20 项，每项最多 48 个字符。

导出的定义包含初始任务等模板内容，分享前请检查。导出不包含卡片使用记录、设备地址和桌面布局。数据存储在应用本地，卸载应用或清除数据将丢失本机内容。

## 网络与数据

- 天气在点击刷新后把所选城市的固定坐标发送到 [Open-Meteo](https://open-meteo.com/en/docs)，不读取手机定位。内置 12 座城市。天气数据归属 [Open-Meteo](https://open-meteo.com/)，依据 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 使用，应用将天气代码转换为中文并对温度取整。
- 服务器卡片默认标明「示例」。填写自有的 HTTPS 只读地址后，应用按需发起 GET 请求。成功时显示读数和本地读取时间，失败时标注并保留该地址的上次读数。曲线仅用于示例，不推算真实历史。
- 指标接口需返回 HTTP 200，JSON 正文上限 64 KB。`cpu` 和 `memory` 为 0 到 100 的百分数，`upload` 为非负 MB/s。禁止在地址中放置密码、密钥等敏感信息。当前版本不支持查询参数、登录或重定向。请仅连接有访问权限的服务。

```json
{"cpu":28,"memory":64,"upload":3.8}
```

## 项目结构

- `MainActivity.java` 负责 Android WebView、系统文件选择器、导出和异步 HTTPS 请求。只允许内置页面资源，阻止页面跳转。
- `app/src/main/assets/core.js` 负责模块目录、模板校验、实例化和本机状态。模块标识与卡片标识分离。
- `modules.js` 负责卡片渲染、详情和数据读取。`app.js` 负责页面、操作和状态变更。`art.js`、`style.css` 提供内置插画和样式。
- 开发新内置模块时，在目录和实例工厂登记类型，在渲染、详情及操作分发处实现功能，并补充测试。新增导入模板还需扩展校验器和编辑表单。

## 构建与测试

使用 JDK 17 或 21、Android SDK 36、Build Tools 35.0.0，设置 `ANDROID_HOME`。仓库含 Gradle 8.14.3 Wrapper，首次构建需要下载依赖。

```powershell
.\gradlew.bat :app:assembleDebug :app:lintDebug
```

APK 位于 `app/build/outputs/apk/debug/app-debug.apk`。最低 Android 8.0，需支持现代 JavaScript 的系统 WebView。调试签名仅供测试，同包名覆盖安装需要同一签名。

浏览器测试在项目根目录运行，使用 Node.js 和 Playwright。可设置 `BROWSER_CHANNEL=msedge` 使用已安装的 Edge，设置 `SCREENSHOTS=1` 重新生成截图。

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node tests/smoke.cjs
```

自动化覆盖模块生命周期、同一模块两张卡片的隔离、刷新恢复、模板校验、导入导出、模拟 Android 网络回调、跨日重置和多尺寸布局。系统文件选择器、手机网络及系统返回手势需用真机验证。

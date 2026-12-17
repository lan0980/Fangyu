# 服务状态 · 方屿 3.2 预览版 2

打开「工具箱 → 监控 → 服务状态」，添加后点桌面卡片。可以单独填一个地址，或同时填本机地址和云端状态页做对照。检测不会自动创建第三方账号或修改服务器。请只检测自己的服务或明确允许访问的公开状态接口。

## 选择检测方式

| 想知道什么 | 怎么填 | 结果的含义 |
| --- | --- | --- |
| 这台手机能打开网站吗 | 填域名，选择「网站」 | HTTP 2xx 表示有响应，登录页也可能返回 200 |
| 应用自己报告健康吗 | 填完整的健康检查路径，选择「健康接口」 | 支持纯文本 `ok`、`UP`、`healthy`、`{"ok":true,"version":"1.2"}` 或 `{"status":"UP"}` 等，无法识别会提示 |
| 海外站点能从外部访问吗 | 展开「云端状态页」，只填已配置的公开状态页 | 显示状态页发布的结果。手机需要能访问该状态页，目标服务器可以不对手机开放 |
| 云主机还在运行吗 | 云端选择「云主机快照」，填自建快照文件的完整网址 | 显示厂商报告的实例状态，应用仍可能出现故障 |
| 查看 CPU、内存和上行速率 | 另用「服务器监控」卡片 | 仍需按页面示例提供指标 JSON |

地址默认补 HTTPS，不接受账号、密码、查询参数或片段。请使用最终网址，遇到重定向会提示修改。自动识别会对常见的 `/health`、`/healthz` 路径严格检查，其他路径无法识别健康信息时，普通网页仅显示“网站可访问”。健康响应读取上限为 64 KiB，云端为 1 MiB。证书剩余不足 15 天会提示，耗时为本机收到 HTTP 响应头的时间，包含建连过程。

仅凭主机在线无法判断是否入侵、是否存在漏洞或数据是否安全。应用遵循 Android 当前网络设置。没有可访问的接口或状态页时，方屿无法凭空得到真实状态。

## 使用独立状态页

1. 若已有 [Better Stack 状态页](https://betterstack.com/docs/uptime/status-pages/subscribing-to-status-updates/subscribing-to-api/)，粘贴其公开网址，应用自动补 `/index.json`。可选填页面上唯一的监测项公开名称，留空读取整页状态。若没有，需要先在 Better Stack 为自己的网址创建监测并加入状态页。公开前检查是否能公开服务名称等信息。请核对[免费额度](https://betterstack.com/pricing)，方屿不会代为开通任何付费项目。
2. 对支持 Statuspage 格式的公开页面，选择 Atlassian Statuspage，程序补 `/api/v2/status.json`。只显示整页概况。比如 [GitHub 状态](https://www.githubstatus.com/api/v2/status.json) 反映 GitHub 自身的状态。
3. 本机超时而云端正常时，先确认监测的是同一应用与路径，再查本地网络、DNS、区域访问限制和云端更新时间。云端探测地点、间隔和缓存均由提供方决定。平台总览不能代表某个租户的应用。

## 可选的云厂商采集端

[独立脚本](../examples/cloud-status.cjs) 运行在可信任的管理机上。需要 Node.js 和相应厂商的官方命令行工具。使用实例角色或受限的只读配置，仅授予对应查询操作。无需把访问密钥放入手机、网址或仓库。

```sh
# 按你的厂商选一条，替换地域和实例 ID。先在非公开目录检查标准输出。
node examples/cloud-status.cjs aliyun cn-hangzhou i-example
node examples/cloud-status.cjs tencent ap-hongkong ins-example
node examples/cloud-status.cjs aws us-east-1 i-example
```

- [阿里云 ECS](https://help.aliyun.com/en/ecs/developer-reference/api-ecs-2014-05-26-describeinstancestatus) 使用 `DescribeInstanceStatus`。[腾讯云 CVM](https://intl.cloud.tencent.com/document/product/213/33256?has_map=1) 使用 `DescribeInstancesStatus`。两者查询实例生命周期。
- [AWS EC2](https://docs.aws.amazon.com/cli/latest/reference/ec2/describe-instance-status.html) 使用 `DescribeInstanceStatus`。仅当实例运行且系统和实例检查均通过时显示“实例检查通过”。
- 脚本一次查询一台实例，仅输出格式标记、厂商、状态和毫秒时间戳。示例没有开通托管、部署定时任务或发布快照。若决定使用，请在自己的环境定期运行，成功后原子替换手机可访问的 HTTPS 文件。仅发布允许公开的结果，避免把凭据、实例 ID、日志或 CLI 原始响应放到站点。快照超过 15 分钟会显示过期。云厂商接口、流量和托管费用以各自账号为准。

## 多台服务和记录

每张卡片对应一个目标。点「添加服务」可新增，点「全部服务 → 全部检测」逐台读取已保存的地址。默认手动，可逐卡开启每 5 分钟检测，仅在方屿桌面可见且未编辑、未弹窗时执行。无后台运行和手机系统通知。移除卡片会删除该卡记录，更换地址、监测项或检测方式会重置记录。

每条色块表示一次采样，由左到右从旧到新。浅色占位没有数据。详情按时间倒序显示最近 48 次采样。检测间隔不一定相等，不能用这些样本计算全天可用率。

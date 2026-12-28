# Will It Park? · CrazyGames

中文游戏名《泊车日常》。平台版与 GitHub Pages 共用 100 关小车闯关、4 组各 20 关特殊关卡、18 款日常车和 4 款专用车。首页分设小车、特殊关卡和今日三停入口。每日挑战直接提供三辆试驾车，不会跳过主线或改变车库选择。新存档开放小车第 1 关与每种专用车的首关，基础分达到 60 分后在各自组内逐关解锁。旧版成绩、今日三停和车辆规则见[主说明](../README.md)。通用逻辑改根目录，平台初始化改 `crazygames/boot.js`，生成物不手改。

## Full Launch

首次进入直接显示小车第 1 关和操作提示，按 W 或长按 D 踏板即可前进。首关没有弹窗、菜单或广告。按 P 或点左上角关号暂停，可以返回主页。回访玩家保留原存档和主页。主页可以查看个人战绩和六枚成就，四款车可以用游戏内金币提前解锁。平台不要求额外注册或付费。

在原游戏的 Versions 页面选择 Full Implementation，使用 HTML5、LocalStorage 自动进度同步、单人、移动端横竖屏和 SDK 静音。平台处理全屏和方向。存档键前缀沿用 `willitpark.cg.v1.`，与网页版分开。SDK v3 读取语言和设备类型，支持中、英、西、葡四种语言，其他语言和 SDK 失败场景使用英语。可操作时结束加载，首次送出驾驶画面后开始上报玩法，暂停、离开、结算时停止。按 100 个日常关和 80 个特殊关的通过数上报整数进度。平台静音同时控制驾驶和车库试听。

### 视频广告

只使用 CrazyGames SDK。驾驶、菜单、暂停、失败、重试、今日试驾、主线首关以及没有下一关的结算均不投放。玩家的正常奖励先入账。

- 激励视频。第二关起，过关有新增收益且满足间隔时，可点 “Watch ad +N coins” 再获得同额金币，或直接点同等大小的 “Next”。只有 `adFinished` 可发奖，重复回调、失败、屏蔽和超时均不会多发。两次展示激励选项至少相隔 90 秒。
- 关间广告。过关结算没有激励入口时，点下一关或换新车继续才请求。例如重玩已领过奖励的第二关，不提高成绩后选择下一关。激励视频请求结束或关间视频成功结束后的 90 秒内不再请求视频。平台可另行限频。没有广告时直接进入下一关。
- 请求时锁定结算操作，广告开始后静音，结束后恢复玩家和平台的静音选择。广告未开始且 20 秒内没有回调时恢复操作。SDK 不可用时仍可完成游戏。

## 构建和验证

从项目根目录运行。先在另一个终端用 `npm start` 启动本地服务。

```sh
npm run stamp
node crazygames/build.mjs
node tests/locale.mjs
node tests/locale.mjs webkit
node tests/locale.mjs edge
node tests/full-launch.mjs chrome
node tests/full-launch.mjs webkit
node tests/full-launch.mjs edge
node tests/cg-devices.mjs
BASE=http://127.0.0.1:8719/crazygames/dist/ node tests/five.mjs en
BASE=http://127.0.0.1:8719/crazygames/dist/ EXTRA=1 node tests/cadence.mjs
```

构建复用 Pages 的压缩脚本，把样式和 SDK 入口内嵌在首页。将 `crazygames/dist/` 下的 12 个文件一起上传，确保 `index.html` 位于根目录，保留脚本、按需加载的特种地图、车模、贴图和音频。`stops.webp` 是过关预告和试驾图集，首次进入游戏时不会加载。构建脚本输出文件数、体积、首屏静态资源预算和包含文件名的整体 SHA-256。线上实际下载量以平台预览为准。

`tests/locale.mjs` 检查本地嵌入环境、语言、静音、首关、顺序解锁和刷新后进度。`tests/full-launch.mjs` 用模拟 SDK 驾驶前两关，检查完成、重复回调、屏蔽、限频、异常和超时。可用 `EDGE_PATH` 指定 Edge 可执行文件。`tests/cg-devices.mjs` 模拟 Chromebook、Android 浏览器的低配路径和触控，不能代表真机性能。上传后在平台预览开启测试广告，在同一会话触发两类请求再点 Continue，核对实际下载量、加载、静音、进度、开始和停止事件。自动识别广告请求只说明接入被检测到，实际播放需要另查回调。

## 宣传物料

`release/` 与 `dist/` 为本地忽略目录。三张英文封面为 landscape.jpg、portrait.jpg 和 square.jpg。用 `node crazygames/preview.mjs` 从平台包按键回放录制，需要 FFmpeg、Chrome 和运行中的本地服务。脚本在 `release/full/` 生成两段 19 秒、30 fps、无声 H.264 视频，分辨率为 1920×1080 和 1080×1620。以原封面开场，依次展示第 22、35 关，三轮 T01、巴士 B02、第 9 关和第 3 关。录制使用本地英语环境，静帧保存在 `output/cg-full/frames/`。[英文截图页](../press/)提供六个场景各两张原尺寸 JPEG。视频使用 Art 页的两个预览入口，补充截图使用 Marketing creatives URL。

- [基础发行要求](https://docs.crazygames.com/requirements/intro/)
- [玩法与窗口尺寸](https://docs.crazygames.com/requirements/gameplay/)
- [技术与加载要求](https://docs.crazygames.com/requirements/technical/)
- [广告与奖励](https://docs.crazygames.com/requirements/ads/)
- [自动保存](https://docs.crazygames.com/other/aps/)
- [素材规格](https://docs.crazygames.com/requirements/game-covers/)

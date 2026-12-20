# Will It Park? · CrazyGames

中文游戏名《泊车日常》。平台版与 GitHub Pages 共用 100 关小车闯关、4 组各 20 关特殊关卡、18 款日常车和 4 款专用车。首页分设小车、特殊关卡和今日三停入口。每日挑战直接提供三辆试驾车，不会跳过主线或改变车库选择。新存档开放小车第 1 关与每种专用车的首关，基础分达到 60 分后在各自组内逐关解锁。旧版成绩、今日三停和车辆规则见[主说明](../README.md)。通用逻辑改根目录，平台初始化改 `crazygames/boot.js`，生成物不手改。

## 构建和验证

从项目根目录运行。先在另一个终端用 `npm start` 启动本地服务。

```sh
npm run stamp
node crazygames/build.mjs
node tests/locale.mjs
node tests/locale.mjs webkit
node tests/locale.mjs edge
BASE=http://127.0.0.1:8719/crazygames/dist/ node tests/five.mjs en
BASE=http://127.0.0.1:8719/crazygames/dist/ EXTRA=1 node tests/cadence.mjs
```

构建复用 Pages 的压缩脚本，把样式和 SDK 入口内嵌在首页。将 `crazygames/dist/` 下的 12 个文件一起上传，确保 `index.html` 位于根目录，保留脚本、按需加载的特种地图、车模、贴图和音频。`stops.webp` 是过关预告和试驾图集，首次进入游戏时不会加载。构建脚本输出文件数、体积、首屏静态资源预算和包含文件名的整体 SHA-256。线上实际下载量以平台预览为准。

选用 HTML5、LocalStorage、Mobile BOTH、支持 SDK 静音、单人游戏。平台管理全屏和方向。游戏不要求外部登录，也没有外部广告。SDK v3 使用语言和设备信息，支持中、英、西、葡四种语言，地区变体按主语言匹配，未匹配时用英语。首页可交互后结束加载，首个可玩画面报告开始，暂停、离开、结算时报告停止。平台静音覆盖游戏设置和车库试听，解除后恢复玩家选择。SDK 不可用时仍能用英文进入。存档键前缀为 `willitpark.cg.v1.`，与网页版分开。

`tests/locale.mjs` 在本地模拟 SDK 和嵌入环境，检查语言、静音、实开首关、顺序解锁和刷新后进度。用 `EDGE_PATH` 可以指定 Edge 可执行文件。上传后另在平台 QA 页检查真实下载量、静音和开始/结束事件。低内存或低核心数设备减小标牌贴图与渲染缓冲区，物理和关卡规则不变。

Basic Launch 期间用现有条目的新版本入口进行更新，素材和游戏信息分别保存。发布前后核对后台的起始日期、截止日和版本状态。[官方 FAQ](https://docs.crazygames.com/faq/) 中的 Restart Basic Launch 会重置统计周期。

## 宣传物料

`release/` 与 `dist/` 为本地忽略目录。三张封面分别为 landscape.jpg、portrait.jpg 和 square.jpg，生成提示词保存在 prompts.txt。先准备封面，再用 `node crazygames/preview.mjs` 从平台包按键回放录制横竖视频，需要 FFmpeg 和 Chrome，会重新生成 release 下同名 MP4。两段均为 18 秒无声视频，封面开场，依次展示小车第 15、35 关，半挂 D03、巴士 B02 和小车第 3 关。预览录制使用本地英文回退环境，不向平台发送测试事件。

- [基础发行要求](https://docs.crazygames.com/requirements/intro/)
- [玩法与窗口尺寸](https://docs.crazygames.com/requirements/gameplay/)
- [技术与加载要求](https://docs.crazygames.com/requirements/technical/)
- [素材规格](https://docs.crazygames.com/requirements/game-covers/)

# Will It Park? · CrazyGames

中文游戏名《泊车日常》。平台版和根目录共用 80 关、15 款车、车模、贴图、音效和中英文文案。通用逻辑改根目录，平台初始化改 `crazygames/boot.js`，生成物不手改。

## 构建和验证

从项目根目录运行。先在另一个终端用 `npm start` 启动本地服务。

```sh
npm run stamp
node crazygames/build.mjs
node tests/locale.mjs
node tests/locale.mjs webkit
BASE=http://127.0.0.1:8719/crazygames/dist/ EXTRA=1 node tests/cadence.mjs
```

构建复用离线版的依赖收集和资源内嵌逻辑。只上传 `crazygames/dist/index.html`，选择 HTML5、LocalStorage、Mobile BOTH、支持 SDK 静音、单人游戏。平台管理全屏和方向。游戏不要求外部登录，也没有外部广告。SDK v3 使用语言和设备信息，首个可玩画面报告开始，暂停、离开、结算时报告停止。平台静音覆盖游戏设置和车库试听，解除后恢复玩家选择。SDK 不可用时仍能用英文进入。存档键前缀为 `willitpark.cg.v1.`，与网页试玩分开。

`tests/locale.mjs` 在本地模拟 SDK 和嵌入环境。正式上传后另在平台 QA 页检查真实下载量、静音和开始/结束事件。低内存或低核心数设备减小标牌贴图与渲染缓冲区，物理和关卡规则不变。

## 宣传物料

`release/` 与 `dist/` 为本地忽略目录。三张封面分别为 landscape.jpg、portrait.jpg 和 square.jpg，生成提示词保存在 prompts.txt。用 `node crazygames/preview.mjs` 从游戏按键回放录制横竖视频，需要 FFmpeg 和 Chrome，会重新生成 release 下同名 MP4。预览录制使用本地英文回退环境，不向平台发送测试事件。

- [基础发行要求](https://docs.crazygames.com/requirements/intro/)
- [玩法与窗口尺寸](https://docs.crazygames.com/requirements/gameplay/)
- [技术与加载要求](https://docs.crazygames.com/requirements/technical/)
- [素材规格](https://docs.crazygames.com/requirements/game-covers/)

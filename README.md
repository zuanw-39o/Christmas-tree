# Christmas-tree (`noel.js`)

交互式 3D 粒子圣诞树网页礼物（Vite 6 + Three.js，纯本地零外部依赖），部署于 GitHub Pages：
- 线上地址：`https://zuanw-39o.github.io/Christmas-tree/`

---

## 一、核心设计与模块职责

- **开场星盘转场 & 视角控制**（`src/main.js`、`src/ui/codeOverlay.js`、`src/style.css`）
  - 待机界面展示带 3 旋臂聚能微弧的螺旋星尘盘、自带柔光十字星芒的呼吸种星、稀疏微雪与偶发流星，配中文衬线诗句（`雪落成冬，树亮成星，愿你平安顺遂`）与「点亮」按钮。
  - 点击「点亮」同步拉起音乐并释放双环种星光波，镜头以 `2.45s` 优雅弧线俯冲落位并开启 `OrbitControls`（可拖拽旋转、双指/滚轮缩放，支持 `prefers-reduced-motion`）。
  - 生长阶段由香槟金丝带彗头沿树身盘旋编织、灯珠与彩铃弹跳闪耀点亮；在 `14.15s`（对齐 `14.21s` 音频鼓点）触发全树流光脉冲、顶星星芒绽放与开场流星高潮。
  - 右上角提供随主题色调变化的 `🎵` 与 `</>`（切换 `noel.js` 代码编排面板）图标按钮。
- **3D 粒子圣诞树 & 星河爆散彩蛋**（`src/scene/treeData.js`、`src/scene/treeSystem.js`）
  - 分层树冠松针与充实内部体积星尘（4,600 点）、流动香槟金螺旋花环、带四芒星辉光的高亮灯珠、36 颗双色带金盖挂饰彩铃、铜棕色树干、星尘雪地承托（附柔光地面反光晕染）与带呼吸十字星芒晕的五角星顶饰；内置深丝绒微光树芯遮罩与相机前后纵深明暗着色。
  - 树顶星星在 `Merry Christmas` 开始书写时（`STAR_READY = 14.4s`）同步就绪并显示「点一点」手绘弯箭头引导；轻点星星触发星河爆散漩涡并浮现隐藏寄语（默认 `星河漫漫，愿你岁岁常欢愉`），单点树冠触发自底向上的流光脉冲。
- **氛围背景、3D 飘雪与矢量花体字**（`src/scene/auroraBackground.js`、`src/scene/snowSystem.js`、`src/scene/greetingPaths.js`、`src/scene/greetingParticles.js`）
  - 极光帷幕（高空连贯丝绸帷幕构图，与树冠冷暖色相分离） + 多层山脊剪影 + 远空偶发流星，随相机 360° 水平旋转呈现星空/极光/山脊多层视差；轻点夜空任意处可召唤许愿流星（支持连点流星雨）。
  - 前景柔焦大雪花 + 中远景细雪的 3D 景深飘雪系统，搭配树周 96 颗缓慢螺旋上升的暖色萤火星尘。
  - 基于预烘焙矢量路径 `Path2D` 采样的跨平台统一花体 `Merry Christmas` 星尘书写效果（桌面横排、手机双行+花体拖尾）。
- **音频与鼓点卡点同步**（`src/assets/christmas-eve.mp3`、`src/audio/christmasAudio.js`、`src/introTimeline.js`）
  - `christmas-eve.mp3` 为去除原视频开头静音与结尾「抖音」尾音、并做了 `2.20s` 平滑淡出循环处理的 `59.76s` 立体声 MP3（`112k / 44.1kHz`）。
  - 使用原生 `<audio loop playsinline webkit-playsinline x5-playsinline>` 播放（配合 `navigator.audioSession.type = 'playback'` 与 `WeixinJSBridgeReady`），确保微信内置浏览器与 iOS Safari 静音开关下正常出声。
  - 时间轴 `INTRO_END = 16.6`（点击后约 `15.85s` 完成），`aurora (13.8)` 与 `greeting (14.4)` 精准对齐音频第 `14.21s` 的鼓点落拍。

---

## 二、个性化配置与 URL 参数

核心配置集中在 `src/config.js`（默认主题为 `rose` 樱花粉雪，默认署名 `风屿`）：

- **专属暗号短链 `?for=<代号>`**：在 `RECIPIENTS` 中配置（已内置单字母色系暗号）：
  - `r` (`rose` 樱花粉雪)、`i` (`ice` 极地冰晶)、`l` (`lavender` 薰衣草紫梦)、`g` (`gold` 香槟鎏金)、`m` (`mint` 薄荷雪青)、`s` (`sunset` 晚霞橘粉)、`c` (`classic` 银雪极光)、`e` (`emerald` 经典森绿)
  - 也可新增人名代号同时覆盖 `theme`、`recipient`、`headline`、`wish`、`signature`。
- **常用 URL 覆盖参数**：
  - `?to=称呼`：开场显示 `To 称呼`
  - `?title=开场文案` / `?wish=点星星寄语` / `?sign=署名`
  - `?theme=主题名` / `?treeColor=HEX` / `?auroraColor=HEX`
  - `?minimal=0`（默认显示 `noel.js` 代码）/ `?music=0`（默认不自动播）/ `?skipGate=1`（跳过开场）

---

## 三、开发、部署与避坑备忘

- **本地命令**（Windows PowerShell 需用 `npm.cmd`）：
  - 安装 / 开发：`npm.cmd install` / `npm.cmd run dev`
  - 打包 / 预览：`npm.cmd run build` / `npm.cmd run preview -- --host 127.0.0.1 --port 5173`
- **自动部署**：`.github/workflows/deploy.yml` 监听 `main` / `master` 分支推送并自动构建发布 `./dist` 到 GitHub Pages（`vite.config.js` 中 `base: './'`）。
- **已踩坑规避（后续修改勿回退）**：
  1. **移动端首屏 `300×150` 拉伸竞态**：`index.html` 内联了 `#app` 初始全屏宽高，且 `src/main.js` 通过 `ResizeObserver` + `visualViewport` + `animate()` 每帧自检兜底尺寸。
  2. **高分屏粒子过曝**：WebGL 渲染 DPR 限制为手机端 `<= 2.0` / 桌面端 `<= 1.5`，配合着色器最大点径上限与 `UnrealBloomPass(0.40, 0.36, 0.66)` 平衡辉光与暗部反差。
  3. **手机端音频静音**：必须保持点击「点亮」手势内同步触发原生 `<audio>`，不可改回纯 `AudioContext`（iOS 静音键会屏蔽）。

---

## 四、演进与修改记录

| 提交 | 内容摘要 |
| --- | --- |
| `a3bd9e5` ~ `bd67d5f` | 初始化 Vite + Three.js 脚手架，完成 `noel.js` 逐行代码编排、3D 粒子圣诞树、极光背景、粒子手写体与星星爆散原型 |
| `fef42b6` ~ `af1959a` | 优化缩放流畅度，默认极简模式与自动音乐，新增多套主题与署名 `风屿`，配置 GitHub Pages 自动部署 |
| `354dd2d` | 修复移动端星体方形过曝、提升竖屏 DPR 与极光/祝福密度 |
| `ce22b9b` | 新增 3D 螺旋星尘盘「点击点亮」开场仪式转场与 `?to=` 称呼定制 |
| `f898f52` | 修复生产包 JS 早于 CSS 执行导致的 `300×150` 画布拉伸问题并微调 Bloom |
| `e8aefa9` | 升级原生 `<audio>` 播放方案，打通 iOS 静音模式与微信 WebView 音乐解锁 |
| `f8fc582` | 更新开场诗句「雪落成冬，树亮成星，愿你平安顺遂」、按钮「点亮」与 `?for=` 隐蔽暗号主题 |
| `216395a` | 新增 3D 景深飘雪与流星；强化树芯纵深、流动金丝带、星芒灯珠与雪地承托；固化全平台一致的矢量花体书法；优化图标按钮与星河寄语彩蛋；接入去水印平滑循环的 `christmas-eve.mp3` 并对齐 `14.21s` 鼓点 |
| `28e13a9` | 新增深丝绒微光树芯遮罩与前后纵深着色，扩充内芯体积星尘至 4,600 点；增加极光随树体投影动态让位与主题冷暖色相分离；收紧 `UnrealBloomPass(0.40, 0.36, 0.66)` 阈值提升前后景对比度 |
| `c1647da` | 将「点一点」与星星解锁时机对齐 `greeting`（`14.4s`）；强化默认 `rose` 主题纯正樱花粉发色；全主题升级双色高对比带金盖彩铃挂饰 |
| `eceff5f` | 收敛彩铃尺寸亮度并调柔 `rose` 副色为珍珠冰蓝；星河爆散期间淡隐 `Merry Christmas`；优化「点一点」防碰撞边界、原生音频暂停事件同步、动态 `document.title` 与矮屏花体排版 |
| `bb7e7be` | 取消极光树外屏幕挖洞，将极光抬升为高空连贯微拱丝绸帷幕，仅由树芯自身物理遮挡，消除全局视角违和感 |
| `da3f0e1` | 微调竖屏镜头高度与距离下限并优化底部 `Merry Christmas` 及交互提示留白，避免窄屏/矮屏下文字与树底雪地重叠 |
| `044b90d` | 新增轻点夜空召唤许愿流星与单点树身流光脉冲交互；接入 360° 星空/极光/山脉多层视差、顶星柔光十字星芒、树底雪地暖光晕染及 96 颗慢升暖色萤火星尘 |
| `d38aa5c` | 升级开场动画仪式感：三旋臂星漩与发光种星待机态、点击双环光波与 `2.45s` 弧线俯冲运镜、金丝带流光彗头编织、装饰弹跳点亮及 `14.15s` 鼓点高潮脉冲+开场流星 |

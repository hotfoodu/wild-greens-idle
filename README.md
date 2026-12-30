# 野菜割不完 · 春山赴集

Windows x64 单人休闲采集游戏，版本 0.9.0。[下载 Windows 试玩版](https://github.com/hotfoodu/wild-greens-idle/releases/download/v0.9.0/WildGreens-0.9.0-win-x64.zip)，右键选择“全部解压缩”，再运行文件夹内的 WildGreens.exe。此前遇到压缩包显示为空的玩家请重新下载修正版。网页版可在源码目录用 `npm run dev` 启动并访问 [本机游戏](http://127.0.0.1:4175)。所有游戏资源均在 dist 中。网页与桌面存档独立，可通过存档菜单导入、导出。

## 第一趟上山

点击野菜走近挖取，或者按 F。集齐六株荠菜后按 R 回收购站，售出后按 J 交给桂婶。试吃馄饨，选择 80 金币扩容或 120 金币买铲。G 打开图鉴，点击野菜可以定位成熟植株。茶座建成后，连采会在满筐或备齐追踪材料时自动返程。

| 操作 | 按键 |
| --- | --- |
| 步行和视角 | WASD、中键或右键拖动、滚轮缩放、C 回正 |
| 采集与加速 | F，指针位于金区时再按一次 |
| 连续采集 | Shift + F 切换，X 停止，空格按住就近采集 |
| 返程、背篓、小铺、地图 | R、B、T、M |
| 集市、厨房、信物、当地能力 | J、K、L、Q |
| 手记、摄影、暂停、帮助、全屏 | G、P、Esc、F1、F11 |

三份存档保存在 `%APPDATA%\WildGreensIdle\saves`，支持自动备份与导入前预览。换季保留地图、图鉴、集市进度和相册。离线最多结算两小时，帮手收获受成熟植株与背篓容量限制。

## 从源码构建

使用 Node.js 24 与 Windows x64。`npm ci --ignore-scripts` 后执行 `npm run build:win`。输出目录须为空缺路径，默认 build/win-0.9.0。可设置 ELECTRON_ZIP 指向官方 electron-v45.8.2-win32-x64.zip。脚本校验运行时压缩包和 rcedit 的 SHA-256 后才打包。

构建完成后执行 `npm run package:win` 生成便携版，默认输出至 `build/WildGreens-0.9.0-win-x64.zip`。已有构建可用 `npm run package:win -- "构建文件夹" "新压缩包路径.zip"`。打包使用 Windows PowerShell 和资源管理器的压缩文件夹组件，验证根目录可见、中文文件名和解压后的全部文件校验值。不要用 `tar -a -cf … -C 目录 .` 代替，带 `./` 的条目可能导致资源管理器显示空文件夹。

- `npm run check` 与 `npm test` 检查语法和回归用例。`npm run onboarding`、`npm run balance`、`npm run fair` 刷新仿真报告。
- 桌面测试需把 Electron 45.8.2 的可执行文件放入 PATH。`npm run qa:player` 测输入、镜头、布局和换图，`npm run qa:desktop` 测桌面协议和存档。GREEN_PACKAGE 可指向解压后 resources/app 目录。
- `npm run assets` 生成胶囊图与游戏截图。`npm run trailer` 需要带 libx264 的 FFmpeg，可通过 GREEN_FFMPEG 指定。GREEN_RELEASE 指向输出目录，默认 release。该目录有春山原画.png 和春山竖版.png 时优先使用，否则读取游戏内插画。
- 发行范围和使用方法见 [发行检查](steam/发行检查.md) 与 [商店文案](steam/商店文案.md)。开发基线 3fdd154，旧站点发布记录仅作历史参考。

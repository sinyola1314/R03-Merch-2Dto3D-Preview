# R03Render API · v0.1.0

本 SDK 可免费公开调用。二次发布须免费公开，并保留原作者、许可及第三方版权声明；详细条款见 `LICENSE.md`，自动化工具见 `AGENTS.md`。渲染技术来源：R03 小熊猫预览机 · 囿一九_YOKKY。

## 1. 载入（离线）

```html
<script src="vendor/three.min.js"></script>
<script src="vendor/room-environment.js"></script>
<script src="engine/r03-render.min.js"></script>
```

这些脚本按顺序在浏览器页面运行，接口挂载于 `globalThis.R03Render`。请勿用其他 Three.js 版本替换依赖而不重新测试。

## 2. 一次性渲染

```js
const { blob, width, height } = await R03Render.render({
  product: 'b58',
  artwork: file,                 // File/Blob、Canvas、已加载 Image、Data URL
  width: 58,                     // mm
  finish: 'gloss',
  rotation: {x: 8, y: -20, z: 0}, // 度
  background: 'transparent',
  resolution: 2048
});
```

结果为 PNG `Blob`，尺寸是实际像素。一次性接口自行创建并释放渲染器。原始图稿限制到长边 2048 像素用于纹理，不会修改源文件。避免直接传入外域 URL：远程图像可能导致 Canvas 污染；SDK 不需要联网，推荐传入本地 File/Blob 或 Canvas。

## 3. 交互式实例（推荐）

```js
const renderer = R03Render.createRenderer(document.querySelector('canvas'));
await renderer.setProduct({product:'keychain', artwork:file, size:60, resolution:640});
renderer.update({rotation:{x:15,y:35,z:0}, lighting:'soft'});
renderer.update({resolution:2048});
const png = await renderer.toPNG();
renderer.update({resolution:640});
renderer.dispose(); // 面板关闭时释放资源
```

- `getPresets()`：返回基础预设的深拷贝，可用于界面读取。
- `createRenderer(canvas?)`：创建独立实例；不传 canvas 时自动建立。
- `setProduct(config)`：切换制品/图稿，异步建模并渲染，返回 `{width,height}`。连续并发切换时旧任务可能返回 `Render superseded`。
- `update(patch)`：更新参数并重新渲染，同步返回尺寸。灯光、背景、分辨率、视角、缩放只重新渲染；尺寸/贴图适应等会重新建模。切换制品和图稿请调用 `setProduct`。
- `render()`：重新绘制当前状态，返回尺寸。
- `toPNG()`：返回 `Promise<Blob>`。`toDataURL()`：返回 PNG Data URL。
- `dispose()`：释放 WebGL、贴图及几何资源，不再使用该实例。

## 4. 参数清单

### 所有制品

| 参数 | 类型 | 范围/选项 |
|---|---|---|
| product | string | `getPresets().products` 的 13 个 ID |
| artwork | image | 必填，正面图稿 |
| backArtwork | image | 可选，纸片/亚克力背面图稿 |
| finish | string | `gloss` / `matte` / `none`（普通表面） |
| fit | string | `contain` / `cover` / `stretch`（纸片/吧唧） |
| scale | number | 10–200，百分比 |
| x, y | number | -100–100 mm，图稿位移 |
| corner | number | 0–20 mm；圆形吧唧与自动异形不使用 |
| paperColor | string | #RRGGBB，纸片/吧唧留白 |
| rotation | object | x/y/z，各 -180–180° |
| zoom | number | 0.6–1.8 |
| lighting | string | `soft` / `paper` / `side` / `top` |
| light | object | azimuth -180–180°、elevation 0–90°、key/fill/environment 0–2、temperature 2500–10000 K |
| background | string | `transparent` 或 #RRGGBB |
| resolution | number | 128–4096，输出长边像素 |
| aspect | number | 宽/高，0.4–2.5；默认 1 |
| materials | object | 可选，按 `gloss` / `matte` / `none` 覆盖 roughness、clearcoat、clearcoatRoughness（0–1） |

### 吧唧 / 纸片

- `width`, `height`：20–300 mm；圆形的高度自动等于宽度。
- `wrap`：吧唧单边包边 0–15 mm。包边与印刷区域按图稿适应方式映射。
- `pin`：吧唧背面普通别针开关。
- `thickness`：纸片厚度 0.08–10 mm；吧唧鼓面由固定普通马口铁几何生成，不从此参数控制。

### 亚克力

- `size`：图稿长边 10–300 mm（不是最终轮廓尺寸）；`thickness`：0.5–20 mm。
- `offset`：自动轮廓外扩 0–8 mm；`white`、`transparency`、`innerShadow`：0–100。
- `whiteMask`：可选透明度遮罩（alpha 为白墨覆盖范围）；未提供时从正面图稿 alpha 生成。
- `hole`、`hardware`：仅普通挂件；`holeDiameter`：2–10 mm。
- `baseWidth`：20–200 mm；`baseDepth`：18–150 mm；`baseThickness`：2–12 mm；`tabWidth`：6–30 mm；`baseShape`：`oval` / `rect`。仅普通立牌。
- 透卡按图稿长宽比建立圆角矩形；挂件与立牌从图稿透明区域自动提取主体轮廓。无透明区域的图片会生成矩形。建议单一连通主体（分离小图形不一定纳入最大轮廓）。

## 5. 外部 JSON 的用法

`presets/` 是供宿主编辑的基础配置快照。引擎内置默认值，直接改 JSON 文件不会自动改变运行状态；请由宿主读取后传给接口。无需修改引擎。例如在支持本地文件读取的宿主中读取 `badge.json` 得到对象 `badge`，再使用：

```js
await renderer.setProduct({ ...badge.b58, product:'b58', artwork: file });
renderer.update({light: lighting.soft, materials: materials});
```

其中 badgeBody 与 acrylic 物理参数是参考值；v0.1 对外允许通过上述选项调整普通表面材质，不开放核心几何算法或内部板材配方的任意覆盖。

## 6. 错误与限制

无效产品 ID、无图稿、完全透明的自动刀线图稿、参数越界和 WebGL 不可用会抛出异常；请在宿主捕获并提示用户。浏览器渲染与 Photoshop 宿主的 GPU、色彩与图像合成环境不同；输出为 sRGB PNG，不包含可编辑 PSD 图层。不可将输出当作印刷色彩校样。

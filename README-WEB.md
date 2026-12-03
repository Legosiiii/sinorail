# Sinorail Web 发布说明

这个目录是由 `_build_web.ps1` 生成的纯静态网站，可直接上传到 Netlify、Vercel、Cloudflare Pages、GitHub Pages 或普通静态服务器。

## 网站入口

- `index.html`：城市选择首页
- `guangzhou.html`：广州游戏
- `wuhan.html`、`hongkong.html`、`zhongshan.html`、`quanzhou.html`
- `zhuhai-macau.html`、`nanchang.html`

所有页面都使用相对路径，不需要 Node.js、数据库或后端 API。

## 本地验证

不要直接双击 `index.html`。浏览器对本地文件的音频和部分加载行为有限制，请在发布目录中启动 HTTP 服务：

```powershell
python -m http.server 8080
```

然后访问 `http://localhost:8080/`。

## Netlify

最简单的方法是把 `Sinorail-web` 文件夹直接拖入 Netlify Drop。站点根目录中的 `netlify.toml` 和 `_headers` 会自动生效。

## Vercel

在发布目录中执行：

```powershell
vercel --prod
```

或者把该目录作为 Vercel 项目的 Output Directory。

## GitHub Pages

推荐使用仓库根目录中的 `.github/workflows/pages.yml` 自动部署。也可在
`Settings → Pages` 中选择 `main` 分支和 `/ (root)` 目录。

## 存档说明

- 游戏进度保存在玩家浏览器的 `localStorage`。
- 换域名、清理浏览器数据或使用无痕窗口会导致存档不可用。
- 当前没有云端账号和跨设备同步。

## 性能说明

`city-maps.js` 是主要的大文件，城市页首次进入时需要下载。建议启用 Brotli/Gzip 和长期静态缓存。首页本身不会加载所有城市地图数据。

## 音频说明

浏览器禁止无用户操作自动播放音频。玩家点击城市后，城市专属音频才会播放。

## 数据许可

地图和交通数据声明见站点根目录的 `OSM_DATA_NOTICE.txt`。

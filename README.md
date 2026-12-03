# Sinorail GitHub Pages

这是可直接作为 GitHub 仓库根目录上传的静态网站。

## 最快发布方式

1. 创建一个 GitHub 仓库，默认为 `main` 分支。
2. 把当前目录中的**全部文件和文件夹**上传到仓库根目录。
3. 打开仓库的 `Settings` → `Pages`。
4. 将 `Build and deployment` 的 Source 设为 `GitHub Actions`。
5. 打开 `Actions`，运行或等待 `Deploy Sinorail to GitHub Pages`。
6. 数分钟后访问 `https://你的用户名.github.io/仓库名/`。

如果不想使用工作流：

1. 进入 `Settings` → `Pages`。
2. 在 `Branch` 中选择 `main`，文件夹选择 `/ (root)`。
3. 点击 `Save`。

不要在 Pages 设置里选择 `None`。

## 注意事项

- 仓库名如果使用 `用户名.github.io`，访问地址是该域名的根路径。
- 其他仓库会部署到 `用户名.github.io/仓库名/`。
- 页面全部使用相对路径，因此两种地址形式都可以正常运行。
- 第一次发布可能需要数分钟。
- 如果启用 GitHub Actions，后续推送到 `main` 会自动重新部署。
- 浏览器存档保存在玩家本机，不会上传到 GitHub。

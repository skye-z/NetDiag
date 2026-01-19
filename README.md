# NetDiag 在线网络诊断工具

## 功能

- 延迟测试：测试多个主流站点的加载延迟取平均值
- 速度测试：使用[spiritLHLS/speedtest.cn-CN-ID](https://github.com/spiritLHLS/speedtest.cn-CN-ID)提供的服务器执行上传下载测试
- 站点可用性测试：测试当前网络访问主流网站的状态
- CDN可用性测试：当前网络访问主流CDN节点的延迟
- 解锁测试：检测各种在线服务锁区状态(由于跨域限制不太准确)
- 测试报告：支持导出美观易读的测试报告PDF

## 使用

推荐使用官方托管的服务

点这里 👉 [network.betax.dev](https://network.betax.dev)

如果你想自己部署也很简单

1. `clone` 当前仓库
2. `cd` 进入项目目录
3. `yarn install` 安装依赖
4. `yarn run build` 执行构建
5. 将 `dist` 目录上传到你的服务器上

## 开源

本项目使用 [AGPL-3.0 许可](LICENSE)
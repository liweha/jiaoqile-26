# 交齐了
为班委核对名单和跟进补交设计的校园服务应用。只收文本和分享链接，不存文件。截止日期供提醒，过期仍能补交。

- [自动发布入口](https://liweha.github.io/jiaoqile-26/) · [全栈站](https://jiaoqile-26.helpfuldeck8.chatgpt.site) · [健康检查](https://jiaoqile-26.helpfuldeck8.chatgpt.site/health)
- [Git 仓库](https://github.com/liweha/jiaoqile-26) · [流水线](https://github.com/liweha/jiaoqile-26/actions) · [失败证据](https://github.com/liweha/jiaoqile-26/actions/runs/50596710465)
- 点击“体验八人班级”创建独立免密班委身份，个人视图可演示学生操作。每次体验新建一份示例。入口链接持有人即获相应权限，班委管理链接请妥善保管，学生链接单独私发。仅使用虚构名单和无敏感信息的内容。共享电脑使用隐私窗口，关闭全部隐私窗口后离开。
- 本机演练只在当前页面内存中运行，刷新即丢失，不和云端同步。演练不能代替云端验收。

## 本地启动
安装 Node.js 24.10 或以上版本，无第三方运行依赖。Windows 可双击 start.cmd。或依次执行

    node lint.js
    node build.js
    node --test test.js
    node local.js

访问 http://127.0.0.1:8787 ，如端口占用请设置环境变量 PORT。SQLite 自动初始化 study.db。测试使用内存数据库。修改后重新构建、启动。

## 部署
在 Sites 创建独立项目，将平台分配的 ID 写入 .openai/hosting.json，d1 绑定 DB，配置公开访问。node build.js 将组件及页面打包至 dist/server/index.js，连同 dist/.openai/hosting.json 发布。worker.js 执行建表并在演示时写入种子。首次访问 /health 确认 status 和 database 都是 ok。换域名时同步修改 public/ui.js 的 base。
GitHub Pages 来源选择 Actions。push 或 PR 执行 npm ci、静态检查、预构建、测试和正式构建。仅 main 的推送通过后自动部署 dist/client，后端单独发布。故障先检查 Actions 日志与 /health，前端用 git revert 撤销错误提交并复测后合并，服务端重新发布上一可用版本，数据库变更前单独备份。

## 手工验收
1. 打开体验并生成催交名单，未交两人、待补交一人，待核验不计入。
2. 第一行进入个人视图，补交后返回班委视图。退回时写明原因，再次提交并确认收齐，催交人数应为 2。
3. 新建两人名单，分别在隐私窗口打开个人入口，只能看到对应信息。刷新班委端，筛选并导出 CSV 核对。导出不含访问凭证。

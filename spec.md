# 交齐了 · 需求与验收
校园服务方向。班委收集实验报告链接时需要核对全班名单、识别缺交和退回后未补交的同学。学生需要确认提交是否已被接收。
## 表及契约
boards(id,owner,title,due) 保存随机管理凭证与截止日期。entries(id,board,name,pass,body,state,note,version,updated) 为名单中的每人保存独立入口和最新提交。只交文字或 HTTPS 分享链接，不托管附件。
POST /api/create 接收 title,due,names 数组，POST /api/demo 创建独立示例，均返回 key。其余请求用 Authorization 发送随机凭证。GET /api/view 返回 title,due,role,rows。管理端可见全班和个人链接，学生只见自己。POST /api/submit 接收 body，POST /api/review 接收 id,state,note,version。错误为 JSON，400 输入错误、403 权限不足、409 状态冲突。GET /health 读库检查。
## 可验证小任务
1. 发布任务，拒绝空名单、重复名字、非法日期。
2. 输入有效凭证可恢复管理界面，错误凭证拒绝。
3. 学生提交后仅自己可查，状态变为待核验，版本加一。
4. 管理者可确认或写明原因退回。已收齐锁定，补交后重新待核验。旧页面不能审核新版本。
5. 筛选和导出名单，催交只包含未交、待补交，排除待核验和已收齐。
6. 演示数据独立。检查失败跳过部署，主分支通过后发布，健康检查读库。

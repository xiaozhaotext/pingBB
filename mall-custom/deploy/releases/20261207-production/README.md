# 2026-12-07 线上实际运行版本

本目录是服务器正在运行的部署文件快照，线上文件为版本依据。`runtime-files.json` 记录四个运行目录/文件的真实路径及全部 SHA-256；`snapshot.json` 记录完整归档及分片的校验值。分片仅用于满足 GitHub 单文件大小限制，合并后的归档与服务器归档逐字节相同。

恢复命令（Python 3.12+，目标目录必须为空）：

```powershell
python mall-custom/deploy/restore-production-snapshot.py D:/Temp/production-runtime-20261207
```

输出包括 `admin/`、`storefront/`、`mall-admin.jar`、`mall-portal.jar`。恢复程序同时验证归档、分片、全部文件内容及文件清单。它不会连接服务器或修改数据库。

本次已用线上文件覆盖本地两个前端的 `dist/`；后端原包位于对应模块的 `target/production/`。这些构建目录仍按原规则忽略，Git 中通过本快照完整保留。

## 源码边界

源码基线为 `b274292e4d0cb0e6783cbbb281926d5e8685a681`。服务器还存在多个历史构建目录，不能把其中任一目录视为当前线上完整源码。本次原样回补了线上留存的 `WalletAdminController.java`、管理端 `banner-editor.js`、`wallet-debit.js` 及 HTML 引用。

**本快照保证运行产物一致，不保证现有源码重新构建后与线上一致。** 历史直接修改编译产物的部分（包括地址手机号校验等）应以此快照为准，后续若改为源码重建，需要另行回补并验证。不要用未验证的重新构建结果覆盖线上版本。

未包含数据库、会员/金额/订单数据、外部运行配置、证书私钥、后台上传图片及栏目图片配置。这些是服务器独立持久数据，保持原样。本次没有重启、重新部署或改变线上服务。

原本地修改已保存在 `before-production-sync-20261207` Git stash；远端原 main 另保留备份分支。

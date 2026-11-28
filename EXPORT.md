# RiichScore 完整源码导出

## 版本与内容

- 对应 Sites 最新保存版本：v14。
- 来源提交：`860f01ab2e7973bf4a10bbff4ee4ffa0e5f842f8`。
- 站点：https://riichscore.phzdjxy.chatgpt.site
- 包含全部 186 个已跟踪原始文件：应用页面、服务端接口、组件、资源、构建脚本、依赖配置与锁文件、数据库结构、两份迁移及其元数据、测试和初始对局 JSON。原始文件未作修改。
- 另附 `database/schema.sql`（两份原始迁移的顺序合并）和本说明。
- 不包含 node_modules、Git 历史、本地缓存、运行时凭据或线上数据库数据。本包是源码导出，不是线上数据备份。`data/initial-matches.json` 是项目自带的五场历史初始记录。

## 安装与开发

需要 Node.js >= 22.13.0 和 npm；依赖版本以 `package-lock.json` 为准。

```sh
cd riichscore
npm ci
npm run dev -- --hostname 127.0.0.1
```

默认开发端口为 5173。构建使用 `npm run build`，构建后本地 Worker 使用 `npm start`。本项目使用 Vinext、Cloudflare Worker 和 D1，沿用 Sites 工具链；迁移到其他平台需要配置相应数据库绑定及身份认证。

## 数据库建表与迁移

- 类型化表结构：`db/schema.ts`。
- Drizzle 配置：`drizzle.config.ts`。
- 首次迁移：`drizzle/0000_curious_nick_fury.sql`，创建 `matches`。
- 第二次迁移：`drizzle/0001_absurd_doctor_strange.sql`，创建 `availability_responses`。
- 迁移顺序和快照：`drizzle/meta/`，完整保留。
- 合并建表文件：`database/schema.sql`，只用于空数据库初始化。不要与上述迁移重复执行。

在空 SQLite 数据库中初始化结构示例：

```sh
sqlite3 riichscore.sqlite < database/schema.sql
```

该 SQLite 文件用于结构验证；应用运行时仍需绑定 Cloudflare D1 的 `DB`。Sites 发布会应用 `drizzle/` 中的迁移；自行部署时，应按 `_journal.json` 的顺序应用并记录迁移。`npm run db:generate` 根据类型化结构生成后续迁移。

## 部署与环境说明

`.openai/hosting.json` 保留原站点标识和 `DB` 绑定，以保证导出忠实。部署到新站点时应先替换站点标识，并配置自己的 D1 数据库。

原始 README 中关于 owner-private 的描述早于当前站点设置；导出时 Sites 返回的访问模式为 public。访问设置属于托管平台配置，不包含在此源码包中。管理员身份检查位于 `lib/availability-server.ts`；登录依赖 Sites 注入的已验证身份。自行部署时需按实际环境配置这些边界。

## 本次验证

- 依赖清单与锁文件的直接依赖、开发依赖逐项一致。
- 两份迁移已按顺序在内存 SQLite 中执行，生成两张预期表，列名与最新 Drizzle 快照一致。
- 23 项现有测试全部通过：

```sh
node --experimental-strip-types --test lib/scoring.test.ts lib/hand-calculator.test.ts lib/availability.test.ts
```

未重新安装依赖、构建或部署；测试使用现有项目依赖。

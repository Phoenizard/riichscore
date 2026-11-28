# RiichScore

个人使用的半庄记分册，源码由 GitHub 管理，部署在自己的 Cloudflare Workers 与 D1。公开登记表保持开放；组织者后台使用独立的管理员密码登录。

- 四麻：25,000 点开始；(最终点数 − 30,000) / 1,000 + 50 / 10 / −10 / −30。同分平分顺位点。
- 三麻：(最终点数 − 35,000) / 1,000 + 15 / 0 / −15。同分按开局座次排序。
- 低于 0 点终局，保留终局负点；三麻、四麻独立累计。
- 输入采用百点单位，例如 184 = 18,400 点。
- 新增、修改、删除对局，自动更新排行榜；规则页提供符、番、点数速查。

`data/initial-matches.json` 是 2026-10-09 的五场截图记录。截图没有开局座次，因此标为未知；已有记录无同分，结算不受影响。初始数据只在部署后显式导入，不在网页加载或数据库迁移时重新插入。

## 开发与部署

Node.js >= 22.13.0。安装依赖后运行：

```sh
npm ci
npm run dev
npm run build
node --experimental-strip-types --test lib/scoring.test.ts lib/hand-calculator.test.ts lib/availability.test.ts lib/admin-session.test.ts
npx tsc --noEmit
```

Cloudflare Workers Builds 连接此仓库的 `main` 分支：

- Build command: `npm run build`
- Deploy command: `npm run db:migrate && npm run deploy`
- Node.js version: `24`
- Preview builds: 关闭，避免预览误用生产数据库。

`wrangler.jsonc` 声明自己的账号、Worker 和 D1 `DB` 绑定。数据库结构在 `db/schema.ts`，按顺序应用 `drizzle/` 迁移；后续变更使用 `npm run db:generate` 创建新迁移。线上迁移记录由 Wrangler 管理，不要重复执行 `database/schema.sql`。

初始示例数据不会自动导入。线上数据通过单独迁移复制到新的 D1，数据导出不提交到 GitHub。

## 组织者登录

Cloudflare → Workers & Pages → riichscore → Settings → Variables and Secrets → Add：

- Type: `Secret`
- Variable name: `ADMIN_PASSWORD`
- Value: 由管理员自行设置，至少 12 个字符。

保存并部署后访问 `/login`，输入该密码即可查看 `/availability/admin`。密码不写入 GitHub；服务端使用 HttpOnly、Secure、SameSite=Lax 的签名会话 cookie，12 小时后过期。修改密钥后，旧会话自动失效。未配置密钥时，后台拒绝访问。

无需开通 Cloudflare Zero Trust 或新增账单服务。登入请求限制为同源 POST，并限制单个 Worker 实例上的失败尝试。

公开对局记分接口沿用 v14 的访问方式，登记表仍使用每份答卷自己的随机修改凭证。旧修改链接换成新域名后保留原路径及 fragment；浏览器不会自动迁移旧域名的 localStorage。

## 分数与役种

`/scoring` 包含点选牌张的和牌计算器、用户提供的役种／点数图片、符数表及半庄积分公式。`/rules` 保留对局规则与牌桌约定。

计算器在浏览器中运行，使用 MIT 许可的 [@kobalab/majiang-core](https://github.com/kobalab/majiang-core) 识别和牌与番符，`lib/hand-calculator.ts` 适配 M 联赛与雀魂三麻。输入手牌不含和牌张和副露；宝牌填写实际牌而非指示牌，赤五自动计入。支持三麻拔北、自摸损、本场与供托。结果为普通付款分配，包牌责任支付另行分摊。计算器不会修改对局记录。

测试：`node --experimental-strip-types --test lib/scoring.test.ts lib/hand-calculator.test.ts`。

计算器牌面使用 [lietxia/mahjong_graphic](https://github.com/lietxia/mahjong_graphic) 的原始 SVG，存放于 `public/tiles`，保留 M+ 字型许可与来源版本记录。

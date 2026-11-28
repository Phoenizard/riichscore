# RiichScore

个人使用的半庄记分册，部署在 ChatGPT Sites，记录保存于配套 D1 数据库。网站保持 owner-private，仅站点所有者可访问，访问控制由 Sites 执行。

- 四麻：25,000 点开始；(最终点数 − 30,000) / 1,000 + 50 / 10 / −10 / −30。同分平分顺位点。
- 三麻：(最终点数 − 35,000) / 1,000 + 15 / 0 / −15。同分按开局座次排序。
- 低于 0 点终局，保留终局负点；三麻、四麻独立累计。
- 输入采用百点单位，例如 184 = 18,400 点。
- 新增、修改、删除对局，自动更新排行榜；规则页提供符、番、点数速查。

`data/initial-matches.json` 是 2026-10-09 的五场截图记录。截图没有开局座次，因此标为未知；已有记录无同分，结算不受影响。初始数据只在部署后显式导入，不在网页加载或数据库迁移时重新插入。

## 开发

使用 Sites 配套 Vinext 工具链，无需用户安装或运行本地服务。

```sh
npm run dev -- --hostname 127.0.0.1
node --experimental-strip-types --test lib/scoring.test.ts
npx tsc --noEmit
```

数据库结构在 `db/schema.ts`，迁移在 `drizzle/`。Sites 发布时应用迁移。本地预览数据库与线上数据库相互独立。

本应用依赖 Sites 的私有访问边界；如以后改变网站受众，应同时增加应用内写入权限控制。

## 分数与役种

`/scoring` 包含点选牌张的和牌计算器、用户提供的役种／点数图片、符数表及半庄积分公式。`/rules` 保留对局规则与牌桌约定。

计算器在浏览器中运行，使用 MIT 许可的 [@kobalab/majiang-core](https://github.com/kobalab/majiang-core) 识别和牌与番符，`lib/hand-calculator.ts` 适配 M 联赛与雀魂三麻。输入手牌不含和牌张和副露；宝牌填写实际牌而非指示牌，赤五自动计入。支持三麻拔北、自摸损、本场与供托。结果为普通付款分配，包牌责任支付另行分摊。计算器不会修改对局记录。

测试：`node --experimental-strip-types --test lib/scoring.test.ts lib/hand-calculator.test.ts`。

计算器牌面使用 [lietxia/mahjong_graphic](https://github.com/lietxia/mahjong_graphic) 的原始 SVG，存放于 `public/tiles`，保留 M+ 字型许可与来源版本记录。

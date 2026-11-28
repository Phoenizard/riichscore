import Header from "../header";
import Calculator from "./calculator";
export default function Scoring() {
  return <><Header active="scoring" /><main className="container rules-container"><div className="intro"><div><h1>分数与役种</h1></div><a href="/rules" className="text-link">查看牌桌规则 ↗</a></div>
    <nav className="rule-nav" aria-label="分数目录"><a href="#calculator">和牌计算器</a><a href="#yaku">役种图鉴</a><a href="#fu">符数表</a><a href="#points">点数表</a><a href="#settlement">半庄积分</a></nav>
    <section id="calculator" className="rule-section"><h2>和牌计算器</h2><Calculator /></section>
    <section id="yaku" className="rule-section"><div className="section-head"><h2>役种图鉴</h2><a href="/reference/yaku-chart.png" target="_blank" rel="noreferrer" className="text-link">打开原图 ↗</a></div><a className="reference-image" href="/reference/yaku-chart.png" target="_blank" rel="noreferrer"><img src="/reference/yaku-chart.png" alt="凤鸣麻雀社制作的立直麻将全部役种一览表，包含番数、成立条件和示例牌型" width="3840" height="2160" loading="lazy" /></a><p className="rule-copy">图中双倍役满适用于雀魂；M 联赛的国士十三面、四暗刻单骑、纯正九莲与大四喜均按单个役满计算，可与其他役满复合。宝牌、赤宝牌、里宝牌与拔北宝牌不能单独作为和牌的役。</p></section>
    <section id="fu" className="rule-section"><h2>常用符数表</h2><div className="table-scroll"><table className="rule-table"><thead><tr><th>项目</th><th>符数</th><th>说明</th></tr></thead><tbody>
      <tr><th>副底</th><td>20</td><td>一般和牌的基础符</td></tr><tr><th>门前荣和</th><td>+10</td><td>未副露，荣和时加符</td></tr><tr><th>自摸</th><td>+2</td><td>平和自摸不加；七对子不另加</td></tr><tr><th>边张、嵌张、单骑</th><td>+2</td><td>两面、双碰不加等待符</td></tr><tr><th>役牌雀头</th><td>+2</td><td>三元牌、自风或场风；连风雀头：四麻 2 符，雀魂三麻 4 符</td></tr><tr><th>中张牌明刻 / 暗刻</th><td>2 / 4</td><td>中张牌指二至八</td></tr><tr><th>幺九牌明刻 / 暗刻</th><td>4 / 8</td><td>幺九牌含一、九及字牌</td></tr><tr><th>中张牌明杠 / 暗杠</th><td>8 / 16</td><td>加杠按明杠</td></tr><tr><th>幺九牌明杠 / 暗杠</th><td>16 / 32</td><td>加杠按明杠</td></tr><tr><th>顺子、非役牌雀头</th><td>0</td><td>不加符；三麻北作雀头不是役牌</td></tr>
    </tbody></table></div><p className="rule-copy">总符数向上取整到十位。七对子固定 25 符；平和自摸 20 符、荣和 30 符；副露无符的荣和按 30 符。荣和完成的刻子按明刻计算，但不会因此失去门前荣和的 10 符。</p></section>
    <section id="points" className="rule-section"><div className="section-head"><h2>和牌点数表</h2><a href="/reference/yaku-guide.avif" target="_blank" rel="noreferrer" className="text-link">打开原图 ↗</a></div><a className="reference-image" href="/reference/yaku-guide.avif" target="_blank" rel="noreferrer"><img src="/reference/yaku-guide.avif" alt="凤鸣麻雀社制作的立直麻将点数表，按子家与庄家列出各番符的荣和及自摸点数" width="1052" height="549" loading="lazy" /></a>
      <p className="rule-copy">四麻 M 联赛的 30 符 4 番、60 符 3 番切上满贯；累计 13 番以上仍为三倍满。雀魂三麻不切上满贯，有累计役满；自摸仅由实际两家付款，缺少一家的点数不补足。</p>
      <p className="rule-copy">基本点 = 符 × 2^(番 + 2)，达到满贯及以上时按对应上限。荣和：子家基本点 × 4，庄家 × 6；自摸：子家和牌时子家付基本点、庄家付基本点 × 2，庄家和牌时每家付基本点 × 2。各付款向上取整到百位，再加本场与供托。</p>
      <p className="rule-copy">一本场：四麻荣和加 300 点，三麻荣和加 200 点；自摸时每位付款者各加 100 点。每根供托立直棒为 1,000 点。三麻流局不听罚符合计 2,000 点。</p>
    </section>
    <section id="settlement" className="rule-section"><h2>半庄积分</h2><div className="rule-grid"><article className="rule-card"><h3>四麻 · M 联赛计分</h3><p>每人 25,000 点开始，30,000 点返还。</p><p className="math">积分 = (最终点数 − 30,000) ÷ 1,000<br />＋ 名次加分：+50 / +10 / −10 / −30</p><p>第一名的 +50 已含头名赏。</p><ul><li>同分者平分所占名次的加分。三人同分时保留一位小数，余数按开局东、南、西、北顺序优先分配。</li><li>终局剩余供托归第一名；并列第一则平分，余数按起家顺序处理后再录入。</li></ul></article>
    <article className="rule-card"><h3>三麻 · 雀魂基础精算</h3><p>每人 35,000 点开始，以 35,000 点精算。</p><p className="math">积分 = (最终点数 − 35,000) ÷ 1,000<br />＋ 顺位马：+15 / 0 / −15</p><p>不计段位奖励或段位扣分。40,000 点为头名终局门槛，不是本榜的精算基准。</p><ul><li>同分按开局东、南、西顺序确定名次。终局剩余供托归第一名，分配后再录入。</li></ul></article></div>
    <p className="rule-copy">分配供托后，四麻合计 100,000 点，三麻合计 105,000 点。</p></section>

  </main></>;
}

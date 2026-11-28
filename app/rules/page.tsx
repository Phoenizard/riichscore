import Header from "../header";
export default function Rules() {
  return <><Header active="rules" /><main className="container rules-container"><div className="intro"><div><h1>规则速查</h1></div><a href="/scoring" className="text-link">分数、符数与役种 ↗</a></div>
    <nav className="rule-nav" aria-label="规则目录"><a href="#game-rules">对局规则</a><a href="#table-rules">牌桌约定</a><a href="/scoring#settlement">半庄积分 ↗</a></nav>
    <section id="game-rules" className="rule-section"><h2>对局规则</h2><div className="rule-grid">
      <article className="rule-card"><h3>四麻 · M 联赛</h3><ul><li>半庄，每人 25,000 点开始。</li><li>有食断、后付、一发、里宝牌；赤五万、赤五筒、赤五索各一张。</li><li>头跳，不双响；无途中流局、无流局满贯。</li><li>庄家和牌或听牌连庄；无西入、无和了止。</li></ul></article>
      <article className="rule-card"><h3>三麻 · 雀魂</h3><ul><li>半庄，每人 35,000 点开始。</li><li>去掉二至八万，不能吃；可拔北，红五筒、红五索各一张。一万与九万互为宝牌指示关系。</li><li>有双响、流局满贯及九种九牌／四杠散了。</li><li>庄家听牌连庄；末局第一名庄家达到 40,000 点可自动和了止／听牌止，未达门槛可西入。</li></ul></article>
    </div><p className="rule-copy"><b>共同约定：</b>有人点数低于 0，本场半庄结束；0 点可继续。终局负点照实结算，不截断为 0。</p></section>
    <section id="table-rules" className="rule-section"><h2>牌桌约定</h2><div className="rule-grid">
      <article className="rule-card"><h3>犯规处罚</h3><p>犯规发生的当前小局作废，不计本场、立直棒及场供。犯规者按跳满自摸的点数向其他各家赔付：</p>
        <ul><li><b>子家犯规：</b>向庄家支付 6,000 点，向其他每位子家支付 3,000 点。</li><li><b>庄家犯规：</b>向其他每位选手支付 6,000 点。</li></ul>
      </article>
      <article className="rule-card"><h3>役满小费</h3><p>如果出现役满，请给同桌人小费支持捏 （&lt;ゝω・）☆</p></article>
    </div></section>


  </main></>;
}

export default function Header({ active = "scorebook" }: { active?: "scorebook" | "rules" | "scoring" | "availability" }) {
  return <header className="site-header"><a className="brand" href="/"><span className="tile" aria-hidden="true"><i /></span><span>RiichScore<small>立直记分</small></span></a>
    <nav aria-label="主导航">{[["scorebook", "/", "记分册"], ["rules", "/rules", "规则速查"], ["scoring", "/scoring", "分数与役种"], ["availability", "/availability", "登记表"]].map(([key, href, label]) => <a key={key} href={href} aria-current={active === key ? "page" : undefined}>{label}</a>)}</nav>

  </header>;
}

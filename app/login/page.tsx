import Header from "@/app/header";
import { env } from "cloudflare:workers";
import { passwordConfigured, safeReturnPath } from "@/lib/admin-session";
export const dynamic = "force-dynamic";
export const metadata = { title: "组织者登录 · RiichScore", robots: { index: false } };
export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string; return_to?: string }> }) {
  const params = await searchParams;
  const ready = passwordConfigured(env.ADMIN_PASSWORD);
  return <><Header active="availability"/><main className="container availability"><h1>组织者登录</h1><p className="availability-lead">输入管理员密码，查看报名汇总。</p>
    {!ready ? <p role="status" className="message">管理员密码尚未设置，请联系网站管理员。</p> : <form action="/api/auth/login" method="post" className="panel availability-confirm">
      <label htmlFor="admin-password">管理员密码</label><input id="admin-password" name="password" type="password" autoComplete="current-password" required maxLength={1024}/>
      <input type="hidden" name="return_to" value={safeReturnPath(params.return_to ?? null)}/>
      {params.error && <p role="alert" className="message error">密码不正确，请重试。</p>}
      <button className="primary" type="submit">登录</button>
    </form>}
    <footer><a href="/availability">返回登记表</a><a href="/">返回记分册</a></footer></main></>;
}

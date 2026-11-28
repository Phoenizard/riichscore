import Header from "@/app/header";
import { getChatGPTUser, chatGPTSignInPath } from "@/app/chatgpt-auth";
import { isOrganizer } from "@/lib/availability-server";
import Dashboard from "./dashboard";
export const dynamic = "force-dynamic";
export default async function Page() {const user=await getChatGPTUser();return <><Header active="availability"/><main className="container availability"><div className="eyebrow">仅组织者可见</div><h1>本周意愿后台</h1><p className="availability-lead">2026 年 11 月 2–8 日 · 费城当地时间</p>{!user?<div className="panel availability-confirm"><p>请使用管理员密码登录。</p><a className="primary" target="_top" href={chatGPTSignInPath("/availability/admin")}>登录组织者账号</a></div>:!isOrganizer(user)?<p role="alert" className="message error">此账号不是网站组织者，无权查看答卷。</p>:<><Dashboard/><form action="/api/auth/logout" method="post"><button type="submit">退出登录</button></form></>}<footer><a href="/availability">前往填写页</a><a href="/">返回记分册</a></footer></main></>;}

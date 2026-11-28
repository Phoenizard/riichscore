"use client";
import { useEffect, useState } from "react";
import { DAYS, emptyDays, dayOptions, type Answer, type Day } from "@/lib/availability";
export default function AvailabilityForm() {
 const [answer,setAnswer] = useState<Answer>({nickname:"", days:emptyDays(), notes:""});
 const [token,setToken] = useState(""); const [loadFailed,setLoadFailed] = useState(false); const [loading,setLoading] = useState(true); const [busy,setBusy] = useState(false); const [saved,setSaved] = useState(false); const [error,setError] = useState(""); const [editLink,setEditLink] = useState(""); const [copied,setCopied] = useState(false);
 useEffect(() => { const t = new URLSearchParams(location.hash.slice(1)).get("edit"); if (!t) {setLoading(false);return;} if (!/^[a-f0-9]{64}$/.test(t)) {setLoadFailed(true);setError("修改链接格式不正确，请使用完整链接。");setLoading(false);return;} setToken(t); fetch("/api/availability",{headers:{Authorization:`Bearer ${t}`},cache:"no-store"}).then(async r=>{const v=await r.json() as Answer & {error?:string};if(!r.ok)throw Error(v.error);setAnswer({nickname:v.nickname,days:v.days,notes:v.notes});setSaved(true);setEditLink(location.href)}).catch(e=>{setLoadFailed(true);setError(e.message)}).finally(()=>setLoading(false)); },[]);
 function changeDay(index:number, patch:Partial<Day>) {
  setSaved(false);
  setAnswer(a=>({...a,days:a.days.map((d,i)=> {
    if(i!==index)return d;
    const next={...d,...patch};
    next.status=(next.morning||next.afternoon||next.evening)?"available":"unsure";
    return next;
  })}));
 }
 async function submit(e:React.FormEvent) {e.preventDefault();setBusy(true);setError("");setCopied(false); let t=token; if(!t){t=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,"0")).join("");setToken(t);} try {const r=await fetch("/api/availability",{method:"PUT",headers:{"Content-Type":"application/json",Authorization:`Bearer ${t}`},body:JSON.stringify(answer)});const v=await r.json() as {error?:string};if(!r.ok)throw Error(v.error);const link=`${location.origin}/availability#edit=${t}`;history.replaceState(null,"",link);setEditLink(link);setSaved(true);}catch(e){setError(e instanceof Error?e.message:"保存失败，请重试。");}finally{setBusy(false);} }
 if(loading)return <p role="status">正在读取你的登记…</p>;
 return <>{error&&<p role="alert" className="message error">{error}</p>}
 <form onSubmit={submit} className="availability-form"><label className="availability-label">昵称 <span>必填</span><input required maxLength={60} value={answer.nickname} onChange={e=>{setSaved(false);setAnswer({...answer,nickname:e.target.value})}} autoComplete="nickname" placeholder="群昵称或者录分的名字"/></label>
 <section aria-label="报名日期">
 <div className="availability-days">{DAYS.map((name,i)=><fieldset className="availability-day" key={name}><legend>{name}</legend><div className="availability-options">{dayOptions(i).map(([key,label])=><label key={key} className={answer.days[i][key]?"chosen":""}><input type="checkbox" checked={answer.days[i][key]} onChange={e=>changeDay(i,{[key]:e.target.checked})}/>{label}</label>)}</div></fieldset>)}</div></section>
 <label className="availability-label">备注 <span>选填</span><textarea maxLength={1000} rows={4} value={answer.notes} onChange={e=>{setSaved(false);setAnswer({...answer,notes:e.target.value})}} placeholder=""/></label>
 <button className="primary" disabled={busy||loadFailed}>{busy?"正在保存…":editLink?"保存修改":"提交"}</button>
 </form>{saved&&<section className="availability-confirm" role="status"><h2>已保存</h2><label>修改链接<input readOnly value={editLink} onFocus={e=>e.target.select()}/></label><button className="primary" onClick={async()=>{try{await navigator.clipboard.writeText(editLink);setCopied(true)}catch{setError("复制未成功，请手动选中并保存链接。")}}}>{copied?"已复制":"复制修改链接"}</button><p className="small">保存链接，方便之后修改</p></section>}</>;
}

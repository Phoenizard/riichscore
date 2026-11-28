import Header from "../header";
import AvailabilityForm from "./form";
export const metadata = { title: "11/2-11/8 报名 · RiichScore", referrer: "no-referrer" };
export default function Page() { return <><Header active="availability"/><main className="container availability"><h1>11/2-11/8 报名</h1><AvailabilityForm/><footer><a href="/">返回记分册</a><a href="/availability/admin">组织者后台</a></footer></main></>; }

// Manual, metadata only. Inspect the diff before committing. No model calls or outbound messages.
import {writeFileSync,renameSync} from "node:fs";
import {topics,searchURL,extract} from "./discovery.mjs";
const target = new URL("../resolvers/studies.json",import.meta.url);
const day = new Date().toISOString().slice(0,10);
const index = {checked:day,provider:"Europe PMC",studies:{}};
for (const id of Object.keys(topics)) {
  const response=await fetch(searchURL(id,day),{signal:AbortSignal.timeout(55000)});
  if(!response.ok) throw Error(id+" search returned "+response.status);
  const rows=extract(await response.json(),day);
  if(!rows.length) throw Error("No usable rows for "+id);
  index.studies[id]=rows;
  console.log(id,rows.length,"studies");
}
const temp = new URL(target.href+".tmp");
writeFileSync(temp,JSON.stringify(index,null,2)+"\n");
renameSync(temp,target);

import {test} from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {execFileSync} from "node:child_process";
import {checkSession, openedPages, country, runState, nextQuestion} from "./evidence.mjs";
const sources = ["https://example.org/a", "https://example.net/b"];
const pages = new Map(sources.map(url => [url,"January intake 1,100 kg."]));
const make = () => ({
  decision:{kind:"measurement",before:"Target",finding:"1,100 kg",limit:"Sample",decision:"Verify",next:"Who received it?",test:"Match logs",sources},
  report_update:{title:"Partners",summary_points:["Intake","Details"],body:"Intake details from January. ".repeat(10),sources},
  new_organizations:[], hardware_proposals:[], introduction_candidates:[], funding_leads:[], accountability_flags:[],
  findings_delta:[{text:"1100 kg", sources}],top_of_mind:["Field check","Receipt"],status_line:"Under review",run_notes:""
});
const check = r => checkSession(r, pages, {methods_tracked:["intake"]}, {});
test("accept two opened pages and carry next test forward",()=>{
  const row = make();
  check(row);
  assert.match(nextQuestion(null,row),/Match logs/);
});
for (const [name,change] of Object.entries({
  "missing decision":r=>delete r.decision,
  "one page with alternate fragments":r=>r.decision.sources=[sources[0],sources[0]+"#fragment"],
  "search snippet only":r=>r.findings_delta[0].sources=["https://example.org/snippet"],
  "uncited figure":r=>r.report_update.body+=" 15 million",
  "missing source":r=>r.report_update.sources=[],
  "unsafe URL":r=>r.new_organizations.push({url:"javascript:alert(1)",name:"Name",method:"intake",sources}),
  "no change":r=>r.decision.before=r.decision.finding,
  "summary only":r=>r.report_update.body="Short"
})) test("reject " + name,()=>{const r=make(); change(r); assert.throws(()=>check(r),/Evidence check/);});
test("only successful fetches qualify",()=>{
  const result = {type:"web_fetch_tool_result", content:{url:sources[0],type:"web_fetch_result",content:{source:{type:"text",data:"value"}}}};
  const events = [{role:"assistant", content:[result, {type:"web_search_tool_result"}, {type:"web_fetch_tool_result",content:{type:"web_fetch_tool_error",url:sources[1]}}]}];
  assert.deepEqual([...openedPages(events)],[[sources[0],"value"]]);
});
test("HQ countries drop unknowns and normalize aliases",()=>{
  assert.deepEqual(["Unknown","International",null,"USA","United States"].map(country),[null,null,null,"United States","United States"]);
});
test("failure status excludes raw error text",()=>{
  const state=runState([{type:"run_completed",ts:"2026-03-01"},{type:"run_failed",ts:"2026-03-02",detail:"grammar private"}]);
  assert.equal(state.result,"Failed");
  assert.doesNotMatch(JSON.stringify(state),/private/);
});
test("dry fleet leaves the run log untouched",()=>{
  const cwd=new URL("../",import.meta.url), log=new URL("runs/log.jsonl",cwd);
  const before=fs.readFileSync(log,"utf8");
  const output=execFileSync(process.execPath,["pipeline/run-fleet.mjs","--dry"],{cwd,encoding:"utf8"});
  assert.match(output,/prompt ready/);
  assert.equal(fs.readFileSync(log,"utf8"),before);
});

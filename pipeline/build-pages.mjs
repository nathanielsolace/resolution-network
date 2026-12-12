#!/usr/bin/env node
// Keep all report content readable without running client JavaScript.
import { mkdirSync } from "node:fs";
import { site, data, page, esc, date, orb, accent, areas, reportUrl, issue, repo, metric, link, sources } from "./layout.mjs";
import {desk,field,script,byMethod} from "./exchange.mjs";
const net = data("network");
mkdirSync(new URL("resolvers/",site), {recursive:true});
const paragraphs = text => text.split(/\n\n+/).map(p=>`<p>${esc(p)}</p>`).join("");
const entry = (title,body) => `<details><summary>${esc(title)}</summary><div>${body}</div></details>`;
const list = rows => `<ul>${rows.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`;

function reportPage(r) {
  const s = data(r.id+"-report"), c = s.review, focus = s.decision || c;
  const ledger = "/live?resolver="+r.id+"#commons";
  const changes = [ ...s.hardware_proposed, ...s.funding_leads, ...s.accountability_flags ];
  const updates = s.updates.map(u=>entry(date(u.date)+" / "+u.title,
    list(u.summary_points)+paragraphs(u.body)+sources(u.sources))).join("");
  const findings = [...s.findings].reverse().map(f=>`<article><p>${esc(f.text)}</p>${sources(f.sources)}</article>`).join("");
  const method = Object.entries(s.chain).map(([k,v])=>`<p><b>${esc(k)}</b> &nbsp; ${esc(v)}</p>`).join("");
  const watches = s.watches.map(w=>`<article><b>${w.url?link(w.url,w.name):esc(w.name)}</b><p>${esc(w.what)} ${esc(w.why)}</p><small>${w.citations ?? "No"} references in the archive</small></article>`).join("");
  const runs = net.pulse.filter(e=>e.resolver===r.id).slice(0,10).map(e=>`<p><time>${esc(e.ts.slice(0,16).replace("T"," "))} UTC</time> &nbsp; ${esc(e.detail)}</p>`).join("");
  const stats = `<div class="stats">
    ${metric(r.orgs_mapped,"Directory records",ledger)}
    ${metric(r.countries,"HQ locations",ledger)}
    ${metric(r.sources_cited,"Source links",ledger)}
    ${metric(s.updates.length,"Report updates","#archive")}</div>`;
  return `<div class="report" ${accent(r)}>
<div class="crumbs"><a href="/#resolvers">&#8592; All Resolvers</a><span>${net.resolvers.map(x=>`<a href="${reportUrl(x)}" ${x.id===r.id?'aria-current="page"':""}>${x.name}</a>`).join("")}</span></div>
<section class="reporthero">
  <div><small>${r.designation} &nbsp; / &nbsp; ${areas[r.id]}</small>
    <h1>${r.name}</h1><p class="lead">${esc(field(r.id).focus)}</p>
    <div class="actions"><a class="btn primary" href="#research">Find people &amp; papers &#8595;</a><a class="btn" href="#chat-panel">Ask ${r.name}</a><a href="#review">Source review</a></div>
  </div><div class="identity">${orb(r)}</div>
</section>
${desk(r)}
<section id="review" class="split">
  <div><small>Source review &nbsp; / &nbsp; ${date(c.checked)}</small>
    <h2>${esc(c.title)}</h2>
    <p class="bright">${esc(c.finding)}</p>
    <details><summary>Evidence and limitations</summary><div><p>${esc(c.before)}</p><h3>What remains uncertain</h3><p>${esc(c.limit)}</p>
    <h3>What this changes</h3><p>${esc(c.decision)}</p>
    </div></details>${sources(c.sources)}
    <a class="line" href="/live?resolver=${r.id}&amp;q=${encodeURIComponent(c.search)}#commons">Inspect the directory record &#8594;</a>
    ${s.decision ? `<h3>Latest Resolver decision &middot; ${date(s.updated)}</h3><p>${esc(focus.finding)} ${esc(focus.limit)} ${esc(focus.decision)}</p>${sources(focus.sources)}` : ""}
  </div>
  <aside class="panel"><small>Next investigation</small>
    <h3>${esc(focus.next)}</h3><details><summary>How to test it</summary><div>${esc(focus.test)}</div></details>
    <a class="line" href="${issue(r.name+" | "+focus.next)}">Contribute a source &#8599;</a>
    <p class="fine">Opens a public GitHub issue. Share public records only.</p>
    <hr><p class="fine">Last successful run &middot; ${date(r.last_run)}<br>Nightly schedule &middot; ${net.schedule.state}</p><a href="/live#operations">See run history</a>
  </aside>
</section>
${stats}
<section class="split coverage"><div><small>Commons coverage</small><h2>Who does what?</h2>
<p>Choose a method to find teams and compare where they work.</p><a class="line" href="${ledger}">See all ${areas[r.id].toLowerCase()} records &#8594;</a></div>${byMethod(r)}</section>
<section id="chat-panel" class="split">
  <div><h2>Ask ${r.name}</h2><p>Choose a question to see an answer drawn from the published records. These answers reflect the date of each report.</p>
    <div class="prompts">${s.qa.map((q,i)=>`<button type="button" aria-pressed="${i===0}" data-answer="q${i}">${esc(q.q)}</button>`).join("")}</div>
  </div>
  <div class="panel" aria-live="polite"><small>${r.name} &nbsp; / &nbsp; Published answers</small>
    ${s.qa.map((q,i)=>`<div class="reply" id="q${i}" ${i?"hidden":""}><p>${esc(q.a)}</p>${sources(q.sources)}<p class="fine">${q.id==="next" && !s.decision ? "Source review / "+date(c.checked) : q.id==="activity" ? "Directory breakdown" : "Archive / "+date(s.updated)+" or earlier"}</p></div>`).join("")}
  </div>
</section>
<section id="archive"><div class="sectionhead"><h2>The ${r.name} report</h2><a class="line" href="/data/${r.id}-report.json" download>Report JSON &#8595;</a></div>
  ${entry("Mandate",paragraphs(s.premise))}
  <p class="fine">These dated reports preserve the original claims. Read the <a href="#review">source review</a> above for later corrections and limitations.</p>
  ${updates}
  ${entry("Standing findings ("+s.findings.length+")",findings)}
  ${entry("Last field notes",paragraphs(s.status_line || "")+list(s.top_of_mind))}
  ${changes.length ? entry("Proposals and leads at the time of publication",changes.map(v=>`<article><b>${esc(v.name||v.org)}</b><p>${esc(v.description||v.relevance||v.concern)}</p><p>${esc(v.addresses||v.amount_note||"")}</p>${sources(v.sources)}</article>`).join("")):""}
</section>
<section id="detail"><h2>Behind the report</h2>
  <p>${r.connections.proposed} introductions await review. ${r.connections.connected} confirmed connections. A steward checks each draft before anyone is contacted.</p>
  ${s.connections.confirmed.map(v=>`<p>${esc(v.org_a)} and ${esc(v.org_b)}. ${esc(v.overlap)}</p>${sources(v.sources)}`).join("")}
  ${entry("Mandate and four workstreams",list(r.tracking)+method)}
  ${entry("Standing sources",watches)}
  ${entry("Methods and regions",list(Object.entries(r.methods).map(([k,v])=>k.replaceAll("-"," ")+" / "+v))+list(s.coverage_by_region.map(x=>x.name+" / "+x.count+" regional mentions")))}
  ${entry("Recent log entries",runs || '<a href="/live#operations">View the network log</a>')}
  <div class="actions"><a href="${ledger}" class="btn primary">Search ${r.name}'s directory</a>
    <a href="/data/${r.id}-organizations.json" class="btn" download>Download JSON &#8595;</a>
    <a id="follow" href="${repo}/commits/main.atom">Follow updates via Atom &#8599;</a></div>
</section></div>`;
}
for (const r of net.resolvers) page("resolvers/"+r.id,r.name+" / "+areas[r.id],r.one_liner,reportPage(r),script);

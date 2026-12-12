import {data,areas,esc,link,reportUrl,repo,issue,date,accent,origin,orb} from "./layout.mjs";
import {topics} from "./discovery.mjs";
import {paper} from "./papers.mjs";
const net=data("network");
const snapshot=data("exchange");
export const script='<script type="module" src="/assets/exchange.js"></script>';
export const field=id=>snapshot.exchanges[id];
export const byMethod=r=>{
  const rows=Object.entries(r.methods).sort((a,b)=>b[1]-a[1]);
  return `<div class="methodplot"><small>${r.orgs_mapped} records by method</small>${rows.map(([name,count])=>
    `<a href="/live?resolver=${r.id}&amp;method=${encodeURIComponent(name)}#commons"><span>${esc(name.replaceAll("-"," "))}</span><i><b style="width:${100*count/rows[0][1]}%"></b></i><strong>${count}</strong></a>`).join("")}</div>`;
};
function chart(r){
  const rows=Object.entries(r.methods).sort((a,b)=>b[1]-a[1]);
  const scale=[100,82,69,56,49,43,37,30,25];
  const color=i=>`color-mix(in srgb,var(--accent) ${scale[i]||20}%,#161928)`;
  let offset=0;
  const arcs=rows.map(([,v],i)=>{
    const start=offset;
    offset+=100*v/r.orgs_mapped;
    return color(i)+" "+start+"% "+(offset-.45)+"%, transparent "+(offset-.45)+"% "+offset+"%";
  });
  return `<div class="instrument" ${accent(r)}>
    <small>${r.name} &middot; Directory coverage</small>
    <div class="wheelplot">
      <div class="wheel" style="background:conic-gradient(${arcs.join(",")})">
        <a href="/live?resolver=${r.id}#commons"><strong>${r.orgs_mapped}</strong>records</a>
      </div>
      <div class="segments">${rows.map(([name,count],i)=>`<a style="--tone:${color(i)}" href="/live?resolver=${r.id}&amp;method=${encodeURIComponent(name)}#commons">${esc(name.replaceAll("-"," "))}<b>${count}</b></a>`).join("")}</div>
    </div>
    <small>Next field question</small><h3>${esc((r.decision||r.review).next)}</h3>
    <div class="sources"><a href="/exchange?topic=${r.id}#research">Find people &amp; tools &#8594;</a><a href="/live?resolver=${r.id}#commons">Search teams &#8594;</a></div>
  </div>`;
}
function pathway(r,dashboard) {
  const x=field(r.id), studies=snapshot.studies[r.id], url="/exchange?topic="+r.id+"#research";
  const discussion=issue("[Exchange] "+r.name+" | ")+ "&body="+encodeURIComponent(
    "What I can share or what I need\n\nPublic resource link and reuse terms\n\nWhat I learned or want to test\n\nI welcome replies in this thread. Please keep private contacts and unpublished data out of the discussion.\n\n"+origin+url);
  return `<article class="pathway" ${accent(r)} data-topic="${r.id}" data-name="${r.name}">
    ${dashboard?chart(r):""}<div class="pathintro" ${dashboard?"hidden":""}><small>${r.name} &nbsp; / &nbsp; ${areas[r.id]}</small>
      <h3 class="question">${esc(x.headline)}</h3>
      <div class="bridge"><b>${esc(x.teams[0])}</b><svg aria-hidden="true" viewBox="0 0 100 30"><path d="M5 15 Q25 -2 50 15 T95 15 M5 15 Q25 32 50 15 T95 15" fill="none" stroke="currentColor"/><circle cx="5" cy="15" r="4"/><circle cx="50" cy="15" r="3"/><circle cx="95" cy="15" r="4"/></svg><b>${esc(x.teams[1])}</b></div>
      <div class="basis">${esc(x.tie)} &middot; ${link(x.source,"Project source")}${["triton","ignis"].includes(r.id)?" &middot; "+link(r.id==="triton"?r.review.sources[1].url:"https://www.watchduty.org/about/about-us","Other team"):""}</div>
      <p class="ask">${esc(x.ask)}</p>
      <div class="profile"><i aria-hidden="true">${x.person.split(" ").map(s=>s[0]).join("")}</i><span>${link(x.source,x.person)}<em>${esc(x.role)}</em></span></div>
      <div class="sources"><a class="worksheet" href="/data/${r.id}-worksheet.csv" download>${esc(x.asset)} &darr; CSV</a><a href="/live?resolver=${r.id}#commons">${r.orgs_mapped} directory records &#8594;</a></div>
      <details class="contribute"><summary>Share a resource or ask for help</summary>
      <div><p>Post a public link, insight or request on GitHub. Anyone can read. Sign in to GitHub to post or reply. Leave out private contacts. Introductions need human review.</p>
      <div class="sources"><a href="${esc(discussion)}" target="_blank" rel="noopener noreferrer">Start a public thread &#8599;</a>
      <a href="${repo}/issues?q=is%3Aissue%20in%3Atitle%20%22%5BExchange%5D%20${r.name}%22" target="_blank" rel="noopener noreferrer">Read threads &#8599;</a>
      <button class="js-only" data-copy="">Copy field brief</button></div></div></details>
    </div>
    <div class="stream"><div class="streamhead"><div><small>Open papers &nbsp; / &nbsp; ${topics[r.id][0]}</small>
    <span class="stamp">Europe PMC &middot; ${date(snapshot.checked)}</span></div>
    <button class="btn js-only scan" type="button">Search live</button></div>
    <div class="papers">${studies.map(paper).join("")}</div>
    <div class="sources"><a href="${reportUrl(r)}#review">Reviewed findings &#8594;</a>
    <button type="button" class="saved" hidden>Show saved studies</button>
    <a class="boardlink" href="${url}">Link to this topic</a></div></div>
  </article>`;
}
export function desk(r,dashboard=false){
  const fleet=r?[r]:net.resolvers;
  return `<section id="research" class="desk">
    <div class="sectionhead"><h2>${r?"People and open research":dashboard?"Research by topic":"Research exchange"}</h2>
      ${r?'':`<button class="btn primary js-only" id="all-topics">Search all five live &#8599;</button>`}</div>
    ${r?"":`<div class="missions js-only" role="group" aria-label="Investigation">
      ${fleet.map(x=>`<button data-switch="${x.id}" ${accent(x)} aria-pressed="false">${orb(x)}<span><b>${areas[x.id]}</b><i>${({triton:"Ocean",terra:"Food",aether:"Air",ignis:"Fire",nereus:"Water"})[x.id]}</i><em>${x.orgs_mapped} records</em></span></button>`).join("")}</div>`}
    <div class="updates" role="status"></div>
    ${fleet.map(item=>pathway(item,dashboard)).join("")}
    <div class="desknote"><span>Papers are research leads. A listing does not imply an endorsement or an offer to collaborate.</span>
    <details><summary>How search works</summary><div>Live searches look for recent CC BY papers in Crossref using preset topic and title filters. If that fails, Europe PMC supplies open papers. We show up to five per topic, with up to eight authors each. Saved studies come from Europe PMC. A paper can suggest a method without resolving the field question. A new search only updates this tab. <a href="/data/exchange.json">Download saved index</a> &middot; <a href="/live#operations">Nightly run history</a></div></details></div>
    <dialog id="copy-fallback"><form method="dialog"><label>Copy this brief<textarea readonly></textarea></label><button class="btn">Close</button></form></dialog>
  </section>`;
}

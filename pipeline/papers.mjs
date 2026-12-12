// Render the same semantic list on first visit and after a live query.
import {articleURL} from "./discovery.mjs";
const esc = value=>String(value??"").replaceAll("&","&amp;").replaceAll('"',"&quot;").replaceAll("<","&lt;").replaceAll(">","&gt;");
const date = s=>new Date(s).toLocaleDateString("en-GB",{timeZone:"UTC",day:"numeric",month:"short",year:"numeric"});
export function paper(p){
  const [lead,...others]=p.authors;
  const person=a=>`<span>${a.orcid?`<a href="https://orcid.org/${esc(a.orcid)}" target="_blank" rel="noopener noreferrer">${esc(a.name)} &#8599;</a>`:esc(a.name)}${a.institution?`<em>${esc(a.institution)}</em>`:""}</span>`;
  return `<details class="paper" data-id="${esc(p.doi||p.pmid)}">
    <summary><span><time>${date(p.date)}</time><b>${esc(p.title)}</b>${esc(lead.name)}${lead.institution?" &middot; "+esc(lead.institution):""}</span></summary>
    <div><small>${p.doi?"Crossref &middot; CC BY 4.0":"Europe PMC"} &middot; Selected authors</small><div class="byline">${[lead,...others].map(person).join("")}</div>
      <div class="sources"><a href="${articleURL(esc(p.doi||p.pmid))}" target="_blank" rel="noopener noreferrer">Read the paper &#8599;</a>
      <button type="button" data-copy="${esc(p.doi||p.pmid)}" class="js-only">Copy research brief</button></div></div></details>`;
}

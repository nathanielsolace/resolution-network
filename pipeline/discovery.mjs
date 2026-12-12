// Shared by the public search and the free, manually refreshed research index.
// Queries are fixed. Visitor searches, contact details and drafts never leave the device.
export const topics = {
  triton: ["River plastics", 'TITLE:("river plastic" OR "riverine plastic" OR "floating litter" OR "riverine litter" OR "plastic interception")'],
  terra: ["Seed collections", 'TITLE:(genebank OR genebanks OR "seed bank") AND TITLE_ABS:(crop OR germplasm)'],
  aether: ["Particle sensors", 'TITLE:(PM2.5 OR "particulate matter") AND TITLE:(sensor OR sensors) AND TITLE_ABS:(calibration OR monitoring)'],
  ignis: ["Early fire detection", 'TITLE:(wildfire OR wildfires OR "forest fire") AND TITLE:(detection OR "early warning")'],
  nereus: ["Solar desalination", 'TITLE:("solar desalination" OR "solar-powered desalination" OR "brackish water desalination")']
};
export function searchURL(id, day = new Date().toISOString().slice(0,10), lite=false) {
  if (!Object.hasOwn(topics,id)) throw Error("Unknown Resolver");
  const query = topics[id][1]+" AND OPEN_ACCESS:Y AND SRC:MED AND FIRST_PDATE:[2015-01-01 TO "+day+"] sort_date:y";
  const api = new URL("https://www.ebi.ac.uk/europepmc/webservices/rest/search");
  api.search = new URLSearchParams({query,format:"json",resultType:lite?"lite":"core",pageSize:"8"});
  return api.href;
}
export const articleURL = id => /^10\./.test(id) ? "https://doi.org/"+id : "https://europepmc.org/article/MED/"+id;
const tidy = s => String(s||"").replace(/&lt;\/?(?:sub|sup|i|b)&gt;/gi,"").replace(/<[^>]*>/g,"").replaceAll("&amp;","&").replace(/\s+/g," ").trim();
function author(a) {
  if (!a?.firstName || !a.lastName) return null;
  const name=tidy(a.firstName+" "+a.lastName);
  if (name.length>90 || /[@:/<>]/.test(name)) return null;
  const person={name};
  if (a.authorId?.type==="ORCID" && /^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/.test(a.authorId.value)) person.orcid=a.authorId.value;
  // Only keep the institutional fragment. Drop address, email and telephone fields.
  for(const item of a.authorAffiliationDetailsList?.authorAffiliation||[]){
    const parts=tidy(item.affiliation).split(/[,;]/).map(s=>s.trim()).filter(s=>
      /univer|institu|academy|academia|polytechnic|college|cnrs|laboratory|universität/i.test(s)
      && s.length<105 && !/[@:/<>\d]|address|contact|e-?mail|telephone|street|road\b/i.test(s));
    const fragment=parts.find(p=>/univer|polytechnic/i.test(p))||parts[0];
    if(fragment){person.institution=fragment.replace(/\.$/,"");break;}
  }
  return person;
}
export function extract(payload, day = new Date().toISOString().slice(0,10)) {
  const rows=payload?.resultList?.result;
  if (!Array.isArray(rows)) throw Error("Invalid publication index");
  const found=new Map();
  for(const row of rows){
    if (row.source!=="MED" || row.isOpenAccess!=="Y" || !/^\d{5,10}$/.test(row.id) || !row.title
        || !/^\d{4}-\d\d-\d\d$/.test(row.firstPublicationDate) || row.firstPublicationDate>day
        || /leaf spot|retract|withdrawn|correction:|erratum|expression of concern/i.test(row.title)) continue;
    const authors=(row.authorList?.author||[]).map(author).filter(Boolean).slice(0,8);
    if (!authors.length && !row.authorList && typeof row.authorString==="string") {
      for (const part of tidy(row.authorString).replace(/\.$/,"").split(", ").slice(0,8)) {
        if (part && part.length<90 && !/[@:/<>\d]/.test(part)) authors.push({name:part});
      }
    }
    if (!authors.length || !tidy(row.title)) continue;
    found.set(row.id,{pmid:row.id, title:tidy(row.title).replace(/\.$/,""), date:row.firstPublicationDate,authors});
  }
  return [...found.values()].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5);
}
// Narrow live queries to recent CC BY records. Validate title fit and license on the returned item too.
const focus={
  triton:["river plastic pollution monitoring",/river|stream|waterway/i,/plastic|litter|debris/i],
  terra:["crop genebank genetic resources",/gene ?bank|germplasm|seed bank/i,/crop|plant|seed|genetic|germplasm|wheat|maize|rice/i],
  aether:["air quality PM2.5 sensor calibration",/air quality|particulate matter|pm\s?2\.5/i,/sensor|monitor|calibrat/i],
  ignis:["wildfire early detection remote sensing",/wildfire|forest fire|wildland fire/i,/detect|warning|monitor/i],
  nereus:["solar desalination brackish water",/solar|brackish/i,/desalin|de-salin/i]
};
const ccby="https://creativecommons.org/licenses/by/4.0/";
export function crossrefURL(id){
  if(!Object.hasOwn(focus,id))throw Error("Unknown Resolver");
  const url=new URL("https://api.crossref.org/works");
  url.search=new URLSearchParams({"query.title":focus[id][0],filter:"type:journal-article,license.url:"+ccby+",from-pub-date:2024-01-01",rows:"20",select:"title,DOI,author,published,license"});
  return url.href;
}
export function crossrefRows(payload,id,day=new Date().toISOString().slice(0,10)){
  const rows=new Map();
  for(const item of payload.message.items){
    const title=tidy(item.title?.[0]), doi=item.DOI;
    if(!/^10\.\d{4,9}\/[a-zA-Z0-9._;()/-]+$/.test(doi) || !focus[id].slice(1).every(pattern=>pattern.test(title))
      || /^editorial:|retract|withdrawn|correction:|erratum|expression of concern/i.test(title))continue;
    const parts=item.published?.["date-parts"]?.[0];
    if(parts?.length!==3)continue;
    const date=parts.map(x=>String(x).padStart(2,"0")).join("-");
    if(date<"2024-01-01" || date>day || !/^\d{4}-\d\d-\d\d$/.test(date) || !item.license?.some(l=>l.URL===ccby && l.start?.["date-time"]?.slice(0,10)<=day && l["content-version"]==="vor")) continue;
    const authors=(item.author||[]).map(a=>author({firstName:a.given,lastName:a.family,
      authorId:{type:"ORCID",value:a.ORCID?.split("/").pop()},
      authorAffiliationDetailsList:{authorAffiliation:a.affiliation?.map(org=>({affiliation:org.name}))}
    })).filter(Boolean).slice(0,8);
    if(authors.length)rows.set(doi,{doi,date,title,authors});
  }
  return [...rows.values()].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5);
}

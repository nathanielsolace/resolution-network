import {test} from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {topics,searchURL,extract,crossrefRows,crossrefURL} from "./discovery.mjs";
import {paper} from "./papers.mjs";
const day="2026-12-12";
const row={id:"12345678",source:"MED",isOpenAccess:"Y",firstPublicationDate:"2026-11-01",title:"PM&lt;sub&gt;2.5&lt;/sub&gt; &amp; sensors",authorList:{author:[{firstName:"First",lastName:"Last",authorId:{type:"ORCID",value:"0000-0000-0000-123X"},authorAffiliationDetailsList:{authorAffiliation:[{affiliation:"College of Sciences, Test University, 46 College Street, mail@example.org"}]}}]}};
const run=(...items)=>extract({resultList:{result:items}},day);
test("all topic queries are fixed at Europe PMC and have a cutoff",()=>{
  assert.equal(Object.keys(topics).length,5);
  for(const id of Object.keys(topics)){
    const u=new URL(searchURL(id,day,true));
    assert.equal(u.origin,"https://www.ebi.ac.uk");
    assert.equal(u.searchParams.get("resultType"),"lite");
    assert.equal(u.searchParams.get("query").includes(day),true);
  }
  assert.throws(()=>searchURL("free form"));
});
test("deduplicates papers and retains only public professional details",()=>{
  const result=run(row,row);
  assert.equal(result.length,1);
  assert.equal(result[0].title,"PM2.5 & sensors");
  assert.deepEqual(result[0].authors,[{name:"First Last",orcid:"0000-0000-0000-123X",institution:"Test University"}]);
});
test("lite search names are bounded, unsafe data stays out of markup",()=>{
  const result=run({...row,authorList:null,authorString:"Name A, Name B, me@example.com",title:"An <img src=x> & field study"});
  assert.equal(result[0].authors.length,2);
  const page=paper(result[0]);
  assert.doesNotMatch(page,/<img|example\.com/);
  assert.match(page,/&amp; field study/);
});
test("unreliable and unsupported records never enter the index",()=>{
  assert.throws(()=>extract({error:"Busy"}));
  for(const invalid of [{id:"bad"},{source:"PPR"},{firstPublicationDate:"2030-01-01"},{isOpenAccess:"N"},{authorList:{}},{title:"Retraction of paper"}])
    assert.equal(run({...row,...invalid}).length,0);
});
test("stored metadata is traceable, bounded and has no contact or draft fields",()=>{
  const saved=JSON.parse(fs.readFileSync(new URL("../resolvers/studies.json",import.meta.url)));
  for(const id of Object.keys(topics)){
    const studies=saved.studies[id];
    assert(studies.length>0 && studies.length<=5);
    assert.equal(new Set(studies.map(p=>p.pmid)).size,studies.length);
    for(const s of studies){
      assert.match(s.pmid,/^\d{5,10}$/);
      assert(s.date<=saved.checked && s.authors.length && s.authors.length<=8);
      assert.doesNotMatch(JSON.stringify(s),/@|intro_draft|e-mail|\bphone\b/i);
    }
  }
});

test("Crossref requires a current, open license, a matching title, a DOI, and a dated paper",()=>{
  const url=new URL(crossrefURL("aether"));
  assert.equal(url.origin,"https://api.crossref.org");
  const record={DOI:"10.1000/abc",title:["Calibration of air quality sensors"],
    published:{"date-parts":[[2026,1,5]]},author:[{given:"First",family:"Name"}],
    license:[{URL:"https://creativecommons.org/licenses/by/4.0/","content-version":"vor",start:{"date-time":"2026-02-01"}}]};
  const rows=crossrefRows({message:{items:[record,record,{...record,license:[],DOI:"10.1000/def"},
    {...record,DOI:"https://example.org"}, {...record,DOI:"10.1000/xyz",title:["Brake sensor calibration"]}]}},"aether",day);
  assert.equal(rows.length,1);
  assert.match(paper(rows[0]),/https:\/\/doi.org\/10.1000\/abc/);
  assert.equal(crossrefRows({message:{items:[record]}},"aether","2026-01-15").length,0);
});

import {readFileSync, writeFileSync} from "node:fs";
export const site = new URL("../../site/", import.meta.url);
export const repo = "https://github.com/nathanielsolace/resolution-network";
export const origin = "https://resolutionnetwork.netlify.app";
export const data = name => JSON.parse(readFileSync(new URL("data/"+name+".json", site)));
export const esc = s => String(s ?? "").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
export const date = s => s ? new Date(s).toLocaleDateString("en-US", {month:"short",day:"numeric",year:"numeric",timeZone:"UTC"}) : "No run";
export const areas = {triton:"Ocean cleanup",terra:"Food security",aether:"Air quality",ignis:"Wildfire response",nereus:"Water supply",poseidon:"Deep ocean"};
export const modes = {triton:"listening",terra:"solving",aether:"working",ignis:"composing",nereus:"searching"};
export const orb = r => `<canvas aria-hidden="true" class="orb" data-orb="${modes[r.id]}" data-color="${r.accent}" data-speed="0.32"></canvas>`;
export const accent = r => `style="--accent:${r.accent};--soft:${r.accent_soft}"`;
export const reportUrl = r => "/resolvers/" + r.id;
export const issue = title => repo + "/issues/new?title=" + encodeURIComponent(title);
export function link(url, label) {
  try {
    const u = new URL(url);
    if (/^https?:$/.test(u.protocol)) return `<a href="${esc(u.href)}" target="_blank" rel="noopener noreferrer">${esc(label || u.hostname.replace(/^www\./,""))} &#8599;</a>`;
  } catch {}
  return "";
}
export const sources = list => `<div class="sources">${(list || []).map(s => link(s.url || s, s.label)).join("")}</div>`;
export const metric = (number, label, href) => `<a href="${esc(href)}"><strong>${esc(number)}</strong><span>${esc(label)}</span></a>`;
export const mark = `<a class="brand" href="/"><span aria-hidden="true" class="mark"></span>Resolution Network</a>`;
const nav = [["/#resolvers","Resolvers"],["/live","Dashboard"],["/exchange","Exchange"],["/impact","Impact plan"],["/protocol","Method"],["/funding","Funding"]];
export function page(file, title, desc, content, extra="") {
  const path = file === "index" ? "/" : "/" + file;
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} | Resolution Network</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${origin+path}">
<meta property="og:title" content="${esc(title)} | Resolution Network">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${origin+path}">
<meta property="og:image" content="${origin}/assets/share.png">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Ccircle cx='16' cy='16' r='13' fill='%2307070c' stroke='%23e8eaf2' stroke-width='3'/%3E%3Ccircle cx='16' cy='16' r='5' fill='%23e8eaf2'/%3E%3C/svg%3E">
<link rel="stylesheet" href="/assets/resolution.css">\n<link rel="stylesheet" href="/assets/exchange.css">
<script defer src="/assets/orbs.js"></script>
<script defer src="/assets/network.js"></script>
${extra}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header><div class="wrap head">${mark}
<button class="menu" type="button" aria-controls="nav" aria-expanded="false">Menu</button>
<nav id="nav" aria-label="Network">${nav.map(([url,name])=>`<a href="${url}" ${path===url?'aria-current="page"':""}>${name}</a>`).join("")}</nav></div></header>
<main id="main" class="wrap">
${content}
</main>
<footer><div class="wrap foot">${mark}
<a href="/protocol#record-contract">Data policy</a><a href="/privacy">Privacy</a>
<a href="/#follow">Follow</a><a href="${repo}">GitHub &#8599;</a></div></footer>
</body></html>`;
  writeFileSync(new URL(file+".html", site),html.replace(/[^\x00-\x7f]/gu,c=>"&#"+c.codePointAt(0)+";")+"\n");
}

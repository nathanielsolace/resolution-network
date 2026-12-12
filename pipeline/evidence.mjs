// Publication rules shared by live sessions and recorded-output checks.
export const changes = ["coverage", "gap", "duplication", "measurement", "connection", "correction"];
const fields = ["kind", "before", "finding", "limit", "decision", "next", "test"];
export const decisionSchema = {
  type: "object", additionalProperties: false, required: [...fields, "sources"],
  properties: {
    ...Object.fromEntries(fields.map(k => [k, { type: "string" }])),
    kind: { type: "string", enum: changes },
    sources: { type: "array", items: { type: "string" } }
  }
};

function key(url) {
  try {
    const u = new URL(url);
    if (!/^https?:$/.test(u.protocol) || u.username || u.password) return null;
    u.hash = "";
    return u.href.replace(/\/$/, "");
  } catch { return null; }
}

export function openedPages(messages) {
  const pages = new Map();
  for (const m of messages) {
    if (m.role !== "assistant" || !Array.isArray(m.content)) continue;
    for (const b of m.content) {
      const page = b.content, source = page?.content?.source;
      if (b.type !== "web_fetch_tool_result" || page?.type !== "web_fetch_result") continue;
      const url = key(page.url);
      if (url && source?.data?.length) pages.set(url, source.type === "text" ? source.data : "");
    }
  }
  return pages;
}

const clean = x => typeof x === "string" && x.trim().length > 0 && !/placeholder|lorem ipsum/i.test(x);
const figures = s => (s.replace(/(\d),(?=\d{3}\b)/g, "$1").match(/\d+(?:\.\d+)?/g) || []);
export function checkSession(result, pages, resolver, report) {
  const require = (ok, message) => { if (!ok) throw Error("Evidence check: " + message); };
  const u = result.report_update, d = result.decision;
  require(u && clean(u.title) && clean(u.body) && u.body.trim().length >= 200, "incomplete report");
  require(Array.isArray(u.summary_points) && u.summary_points.length >= 2 && u.summary_points.every(clean), "missing summary");
  require(d && changes.includes(d.kind) && fields.every(k => clean(d[k])), "missing decision or next test");
  require(d.finding !== d.before && d.finding !== report.decision?.finding, "unchanged finding");
  const cited = (row, min = 1) => {
    require(Array.isArray(row?.sources) && row.sources.every(x => typeof x === "string" && pages.has(key(x))), "unopened source");
    const urls = new Set(row.sources.map(key));
    require(urls.size >= min, "insufficient distinct pages");
    return urls;
  };
  const reportLinks = cited(u, 2), decisionLinks = cited(d, 2);
  require([...decisionLinks].every(s => reportLinks.has(s)), "missing decision reference in report");
  // Presence is a minimum bar. A reader still needs to check units and context.
  function checkNumbers(row, values) {
    const tokens = new Set([...cited(row)].flatMap(s => figures(pages.get(s))));
    for (const n of figures(values.join(" "))) require(tokens.has(n), "figure missing from cited text: " + n);
  }
  checkNumbers(d, [d.finding]);
  checkNumbers(u, [u.title, u.body, ...u.summary_points]);
  for (const f of result.findings_delta) {
    require(clean(f?.text), "empty finding");
    checkNumbers(f, [f.text]);
  }
  for (const o of result.new_organizations) {
    require(clean(o?.name) && key(o.url) && resolver.methods_tracked.includes(o.method), "invalid organization or method");
    require(o.hq_country == null || clean(o.hq_country), "invalid HQ");
    require(o.regions == null || (Array.isArray(o.regions) && o.regions.every(clean)), "invalid region");
    checkNumbers(o, [o.founded, o.scale_note]);
  }
  for (const c of result.introduction_candidates) {
    require([c?.org_a, c?.org_b, c?.intro_draft, c?.overlap].every(clean), "invalid introduction");
    require(c.org_a.toLowerCase().trim() !== c.org_b.toLowerCase().trim(), "self-introduction");
  }
  for (const a of [...result.hardware_proposals, ...result.funding_leads, ...result.accountability_flags, ...result.introduction_candidates]) {
    cited(a);
    if (a.url) require(key(a.url), "invalid link");
  }
  require(result.top_of_mind.length >= 2 && result.top_of_mind.every(clean) && clean(result.status_line), "missing report context");
  require(typeof result.run_notes === "string", "missing notes");
}

export function country(value) {
  const s = value?.trim();
  if (!s || /^(unknown|international)$/i.test(s)) return null;
  return s === "USA" ? "United States" : s;
}

export function nextQuestion(review, report) {
  const last = report.decision || review;
  return [last.finding, last.limit, last.decision, last.next, last.test,
    ...last.sources.map(s => typeof s === "string" ? s : s.url)].join("\n");
}

export function runState(events) {
  const last = events.filter(e => ["run_started","run_completed","run_failed"].includes(e.type)).at(-1);
  const failed = events.filter(e => e.type === "run_failed").at(-1);
  const reason = !failed ? null : /grammar/i.test(failed.detail) ? "Output format exceeded the API limit"
    : /authenticat|api.?key/i.test(failed.detail) ? "Authentication failed"
    : /evidence check/i.test(failed.detail) ? "Evidence check failed"
    : /timed out/i.test(failed.detail) ? "Timed out" : "Session interrupted";
  return {
    last_attempt: last?.ts ?? null,
    result: ({run_completed:"Completed",run_failed:"Failed",run_started:"Unconfirmed"})[last?.type] ?? "No run",
    last_failure: failed?.ts ?? null, reason,
    attempts_on_last_day: last ? events.filter(e => e.type === "run_started" && e.ts.slice(0,10) === last.ts.slice(0,10)).length : 0
  };
}

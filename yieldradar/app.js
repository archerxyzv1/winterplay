// Sui Yield Radar board. Everything renders from window.RADAR (data.js),
// scored by lib/model.ts from the dated DefiLlama snapshot.
const B = window.RADAR;
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const fmtUsd = (n) => n >= 1e6 ? "$" + (n / 1e6).toFixed(2) + "M" : n >= 1e3 ? "$" + (n / 1e3).toFixed(0) + "k" : "$" + Math.round(n);
const fmtApy = (n) => n == null ? "n/a" : n.toFixed(2) + "%";
// Clean display names: no underscores, dashes, or raw slugs shown to users.
const clean = (s) => String(s ?? "").replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
const cleanSymbol = (s) => clean(String(s ?? "").split("-").join(" / "));
const cleanText = (s) => String(s ?? "").replace(/\s*—\s*/g, ", ").replace(/[_]+/g, " ");
const label = (p) => clean(p.projectName) + (p.poolMeta ? " · " + clean(p.poolMeta) : "");
const protoIcon = (p, cls = "picon") =>
  `<img class="${cls}" src="https://icons.llamao.fi/icons/protocols/${esc(p.project)}" alt="" loading="lazy" onerror="this.outerHTML='<span class=\'${cls} fallback\'>${esc(clean(p.projectName).charAt(0) || "?")}</span>'">`;
const assetIcon = (symbol) =>
  `<span class="aicon" aria-hidden="true">${esc(cleanSymbol(symbol).charAt(0) || "?")}</span>`;

$("#meta").innerHTML =
  B.poolCount + " Sui pools scored<br>Snapshot " + esc(B.fetchedAt.replace("T", " ").replace("Z", " UTC")) +
  "<br>Model " + esc(B.model) + " · source DefiLlama";

const h = B.hero;
$("#hero").innerHTML = h ? `
  <div class="tag">Hero pick · best risk-adjusted stablecoin yield</div>
  <h2>${protoIcon(h, "picon big")} ${esc(label(h))} · ${assetIcon(h.symbol)} ${esc(cleanSymbol(h.symbol))}</h2>
  <p>Highest Yield Score among gated stablecoin pools (single-asset, no IL, $1M+ TVL, APY ≤ 30%).
     ${h.rewardShare === 0 ? "Paid entirely by real fees/interest, no emissions." : ""}</p>
  <div class="nums">
    <div><b>${h.score}</b><span>Yield Score</span></div>
    <div><b>${fmtApy(h.apy)}</b><span>Headline APY</span></div>
    <div><b>${fmtApy(h.sustainableApy)}</b><span>Sustainable APY</span></div>
    <div><b>${fmtUsd(h.tvlUsd)}</b><span>TVL</span></div>
  </div>` : "<p>No pool passed the hero gate in this snapshot.</p>";
if (h) $("#hero").onclick = () => openDetail(h);

$("#top5").innerHTML = B.top5.map((p, i) => `
  <div class="card" data-pool="${esc(p.pool)}">
    <span class="score">${p.score}</span>
    <h3>${i + 1}. ${assetIcon(p.symbol)} ${esc(cleanSymbol(p.symbol))}</h3>
    <p>${protoIcon(p)} ${esc(label(p))}</p>
    <p>APY ${fmtApy(p.apy)} · sustainable ${fmtApy(p.sustainableApy)}</p>
    <p>TVL ${fmtUsd(p.tvlUsd)} · ${esc(p.assetClass)}</p>
  </div>`).join("");

$("#byAsset").innerHTML = Object.entries(B.bestByAsset)
  .sort((a, b) => b[1].score - a[1].score)
  .map(([asset, p]) => `<span class="chip" data-pool="${esc(p.pool)}">${assetIcon(asset)} <b>${esc(cleanSymbol(asset))}</b> → ${protoIcon(p)} ${esc(clean(p.projectName))} · ${fmtApy(p.apy)} · score ${p.score}</span>`)
  .join("");

function renderRows() {
  const q = $("#q").value.toLowerCase();
  const cls = $("#cls").value;
  const sort = $("#sort").value;
  const rows = B.pools
    .filter((p) => (!cls || p.assetClass === cls) &&
      (!q || (p.projectName + " " + p.symbol + " " + (p.poolMeta || "")).toLowerCase().includes(q)))
    .sort((a, b) => (b[sort] ?? -1) - (a[sort] ?? -1));
  $("#rows").innerHTML = rows.map((p, i) => `
    <tr data-pool="${esc(p.pool)}">
      <td class="rank">${i + 1}</td>
      <td><span class="proto">${protoIcon(p)} ${esc(label(p))}</span></td>
      <td>${assetIcon(p.symbol)} ${esc(cleanSymbol(p.symbol))}</td>
      <td><span class="pill${p.assetClass === "stablecoin" ? " stable" : ""}">${esc(p.assetClass)}</span></td>
      <td class="num">${fmtApy(p.apy)}</td>
      <td class="num">${fmtApy(p.sustainableApy)}</td>
      <td class="num">${fmtUsd(p.tvlUsd)}</td>
      <td class="num scorecell">${p.score}</td>
    </tr>`).join("");
}
["q", "cls", "sort"].forEach((id) => $("#" + id).addEventListener("input", renderRows));
renderRows();

const MAX = { sustainableApy: 25, tvlDepth: 20, rewardIndependence: 20, ilExposure: 15, stability: 10, maturity: 10 };
const NAMES = { sustainableApy: "Sustainable APY", tvlDepth: "TVL depth", rewardIndependence: "Reward independence",
  ilExposure: "IL / exposure", stability: "APY stability", maturity: "Maturity" };

function openDetail(p) {
  $("#drawerBody").innerHTML = `
    <h2>${protoIcon(p, "picon big")} ${esc(cleanSymbol(p.symbol))} on ${esc(label(p))}</h2>
    <p>Yield Score <strong>${p.score}</strong> · ${esc(p.assetClass)} · TVL ${fmtUsd(p.tvlUsd)}</p>
    <p>Headline APY ${fmtApy(p.apy)} (base ${fmtApy(p.apyBase)}, reward ${fmtApy(p.apyReward)}) ·
       sustainable ${fmtApy(p.sustainableApy)}</p>
    ${Object.keys(MAX).map((k) => `
      <div class="bar"><label>${NAMES[k]}</label>
        <div class="track"><div class="fill" style="width:${(p.breakdown[k] / MAX[k]) * 100}%"></div></div>
        <span>${p.breakdown[k]}/${MAX[k]}</span></div>`).join("")}
    <h3>Risk flags</h3>
    ${p.flags.length ? p.flags.map((f) => `<p class="flag">⚠ ${esc(cleanText(f))}</p>`).join("") : '<p class="ok">No flags on this pool.</p>'}
    <h3>Deposit plan</h3>
    <ol class="plan">${p.plan.map((s) => `<li>${esc(cleanText(s))}</li>`).join("")}</ol>
    ${p.url ? `<p>Official site: <a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.url)}</a></p>` : ""}
    <p class="hint">Research, not financial advice. Verify live APY before depositing.</p>`;
  $("#drawer").hidden = false;
  $("#scrim").hidden = false;
}
function closeDetail() { $("#drawer").hidden = true; $("#scrim").hidden = true; }
$("#close").onclick = closeDetail;
$("#scrim").onclick = closeDetail;
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-pool]");
  if (el) openDetail(B.pools.find((p) => p.pool === el.dataset.pool));
});
if (location.hash.startsWith("#pool=")) {
  const p = B.pools.find((x) => x.pool === decodeURIComponent(location.hash.slice(6)));
  if (p) openDetail(p);
}

document.querySelectorAll(".seg button").forEach((b) => b.onclick = () => {
  document.querySelectorAll(".seg button").forEach((x) => x.classList.toggle("on", x === b));
  $("#cls").value = b.dataset.cls;
  renderRows();
});

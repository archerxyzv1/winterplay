// Sui Yield Radar board. Everything renders from window.RADAR (data.js),
// scored by the open Yield Score model from the dated DefiLlama snapshot.
const B = window.RADAR;
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const fmtUsd = (n) => n >= 1e6 ? "$" + (n / 1e6).toFixed(2) + "M" : n >= 1e3 ? "$" + (n / 1e3).toFixed(0) + "k" : "$" + Math.round(n);
const fmtApy = (n) => n == null ? "n/a" : n.toFixed(2) + "%";
// Clean display names: no underscores, dashes, or raw slugs shown to users.
const clean = (s) => String(s ?? "").replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
const cleanSymbol = (s) => String(s ?? "").split("-").map((x) => clean(x)).join(" / ");
const cleanText = (s) => String(s ?? "").replace(/\s*—\s*/g, ", ").replace(/[_]+/g, " ");
// Pool label without duplication: "Ember Earn", not "Ember · Ember Earn".
const label = (p) => {
  const name = clean(p.projectName), meta = clean(p.poolMeta || "");
  if (!meta) return name;
  if (meta.toLowerCase().startsWith(name.toLowerCase())) return meta;
  return name + " · " + meta;
};
// Real token logos, served locally from assets/tokens (official coin
// metadata icon URLs, verified 14 Dec 2026; CoinGecko where metadata was
// empty). Bridged variants use the underlying token logo.
const TOKEN_ICONS = {
  USDC: "usdc.svg", BUCK: "buck.svg", SVBTC: "svbtc.png", USDY: "usdy.svg",
  HASUI: "hasui.svg", ENZOBTC: "enzobtc.png", RCUSDP: "rcusdp.svg",
  VSUI: "vsui.png", USDSUI: "usdsui.png", SUI: "sui.png", DEEP: "deep.svg",
  WAL: "wal.svg", HBTC: "hbtc.svg", XBTC: "xbtc.png", USDT: "usdt.png",
  NAVX: "navx.png", WBTC: "wbtc.png", TRUTH: "truth.png", ETH: "eth.png",
  ESUI: "esui.svg", HAEDAL: "haedal.png", SUSN: "susn.png", HAWAL: "hawal.png",
  EEARN: "eearn.svg", CETUS: "cetus.png", TATO: "tato.png", US: "us.png",
  SUIUSDT: "usdt.png", SUIETH: "eth.png", SBUSDT: "usdt.png",
};
const tokenIcon = (part, cls = "aicon") => {
  const file = TOKEN_ICONS[String(part).toUpperCase()];
  if (!file) return `<span class="${cls} fallback" aria-hidden="true">${esc(clean(part).charAt(0) || "?")}</span>`;
  return `<img class="${cls}" src="assets/tokens/${file}" alt="" loading="lazy" onerror="this.outerHTML='<span class=\\'${cls} fallback\\'>${esc(clean(part).charAt(0) || "?")}</span>'">`;
};
// One icon for single asset, overlapping pair for LP symbols.
const assetIcons = (symbol, cls = "aicon") => {
  const parts = String(symbol ?? "").split("-").filter(Boolean);
  if (parts.length <= 1) return tokenIcon(parts[0] || symbol, cls);
  return `<span class="pair" aria-hidden="true">${parts.slice(0, 2).map((x) => tokenIcon(x, cls)).join("")}</span>`;
};
const protoIcon = (p, cls = "picon") =>
  `<img class="${cls}" src="assets/protocols/${esc(p.project)}.png" alt="" loading="lazy" onerror="this.outerHTML='<span class=\\'${cls} fallback\\'>${esc(clean(p.projectName).charAt(0) || "?")}</span>'">`;

$("#meta").innerHTML =
  B.poolCount + " Sui pools scored<br>Snapshot " + esc(B.fetchedAt.replace("T", " ").replace("Z", " UTC")) +
  "<br>Source DefiLlama";

const h = B.hero;
$("#hero").innerHTML = h ? `
  <div class="tag">Hero pick · best risk adjusted stablecoin yield</div>
  <div class="hero-head">
    <span class="hero-tile">${protoIcon(h, "picon heroicon")}</span>
    <div class="hero-title">
      <h2>${esc(label(h))}</h2>
      <p class="hero-asset">${assetIcons(h.symbol, "aicon big")} ${esc(cleanSymbol(h.symbol))} · ${esc(clean(h.projectName))}</p>
    </div>
  </div>
  <p>Highest Yield Score among gated stablecoin pools (single asset, no impermanent loss, $1M+ TVL, APY at most 30%).
     ${h.rewardShare === 0 ? "Paid entirely by real fees and interest, no emissions." : ""}</p>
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
    <h3>${assetIcons(p.symbol, "aicon big")} ${esc(cleanSymbol(p.symbol))}</h3>
    <p class="card-proto">${protoIcon(p)} ${esc(label(p))}</p>
    <p>APY ${fmtApy(p.apy)} · sustainable ${fmtApy(p.sustainableApy)}</p>
    <p>TVL ${fmtUsd(p.tvlUsd)} · ${esc(p.assetClass)}</p>
    <span class="rank-no">${i + 1}</span>
  </div>`).join("");

$("#byAsset").innerHTML = Object.entries(B.bestByAsset)
  .sort((a, b) => b[1].score - a[1].score)
  .map(([asset, p]) => `
    <button type="button" class="chip" data-pool="${esc(p.pool)}">
      <span class="chip-top">${assetIcons(asset, "aicon big")}<b>${esc(cleanSymbol(asset))}</b><span class="chip-score">${p.score}</span></span>
      <span class="chip-sub">${protoIcon(p)} ${esc(clean(p.projectName))} · ${fmtApy(p.apy)} APY</span>
    </button>`)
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
      <td><span class="asset-cell">${assetIcons(p.symbol)} ${esc(cleanSymbol(p.symbol))}</span></td>
      <td><span class="pill${p.assetClass === "stablecoin" ? " stable" : ""}">${esc(p.assetClass)}</span></td>
      <td class="num">${fmtApy(p.apy)}</td>
      <td class="num sust">${fmtApy(p.sustainableApy)}</td>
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
  const host = p.url ? (() => { try { return new URL(p.url).hostname.replace(/^www\./, ""); } catch { return ""; } })() : "";
  $("#drawerBody").innerHTML = `
    <div class="drawer-head">
      <span class="hero-tile light">${protoIcon(p, "picon heroicon")}</span>
      <div>
        <h2>${esc(cleanSymbol(p.symbol))} on ${esc(label(p))}</h2>
        <p class="drawer-sub">${assetIcons(p.symbol, "aicon big")} ${esc(p.assetClass)} · TVL ${fmtUsd(p.tvlUsd)}</p>
      </div>
    </div>
    <p>Yield Score <strong>${p.score}</strong> · Headline APY ${fmtApy(p.apy)}
       (base ${fmtApy(p.apyBase)}, reward ${fmtApy(p.apyReward)}) ·
       sustainable ${fmtApy(p.sustainableApy)}</p>
    ${Object.keys(MAX).map((k) => `
      <div class="bar"><label>${NAMES[k]}</label>
        <div class="track"><div class="fill" style="width:${(p.breakdown[k] / MAX[k]) * 100}%"></div></div>
        <span>${p.breakdown[k]}/${MAX[k]}</span></div>`).join("")}
    <h3>Risk flags</h3>
    ${p.flags.length ? p.flags.map((f) => `<p class="flag">⚠ ${esc(cleanText(f))}</p>`).join("") : '<p class="ok">No flags on this pool.</p>'}
    <h3>Deposit plan</h3>
    <ol class="plan">${p.plan.map((s) => `<li>${esc(cleanText(s))}</li>`).join("")}</ol>
    ${p.url ? `<p class="drawer-cta"><a class="site-btn" href="${esc(p.url)}" target="_blank" rel="noopener">Open official site${host ? ` · ${esc(host)}` : ""}
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg></a></p>` : ""}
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

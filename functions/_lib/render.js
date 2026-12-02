// The HTML for a shared link's page, from what the link-preview function says it shows (its
// view.ts in the hyrox_tracker repo). Pure functions, so `node --test` runs test/ against them.
// Every value from the function is escaped; nothing here runs in the browser.

export const host = "https://go.hybridsplits.gloaton.com";
const appStore = "https://apps.apple.com/app/id6840206697";

export function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

/** Up to two initials, for a person or club without a photo. */
function initials(name) {
  return String(name).trim().split(/\s+/).slice(0, 2).map((w) => [...w][0] ?? "").join("").toUpperCase();
}

function layout({ title, description, path, image, imageAlt, body, wide = false }) {
  const url = host + path;
  return `<!doctype html>
<html lang="en" data-store="live">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://toolbox.marketingtools.apple.com; object-src 'none'; base-uri 'self'; form-action 'none'">
  <meta name="robots" content="noindex">
  <meta name="theme-color" content="#000000">
  <meta name="apple-itunes-app" content="app-id=6840206697, app-argument=${esc(url)}">
  <title>${esc(title)} · HybridSplits</title>
  <meta name="description" content="${esc(description)}">
  <link rel="canonical" href="${esc(url)}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="HybridSplits">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${esc(url)}">
  <meta property="og:image" content="${esc(host + image)}">
  <meta property="og:image:type" content="image/png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${esc(imageAlt)}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="/favicon.ico" sizes="32x32">
  <link rel="icon" type="image/png" href="/img/favicon-64.png">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  <link rel="stylesheet" href="/home.css">
  <link rel="stylesheet" href="/link.css">
  <script src="/js/site.js" defer></script>
</head>
<body>
  <header class="nav">
    <div class="wrap">
      <a class="brand" href="https://gloaton.com/"><img src="/img/icon-256.png" alt="" width="32" height="32">HybridSplits</a>
      <nav class="nav-links" aria-label="Main"><a class="keep" href="https://gloaton.com/support">Support</a></nav>
      <a class="pill" href="https://gloaton.com/#download" data-magnetic>Get the app</a>
    </div>
  </header>

  <main class="link-page">
    <div class="link-card${wide ? " wide" : ""}">
${body}
      <div class="get">
        <h2>Don't have HybridSplits yet?</h2>
        <p>Race splits and pacing for hybrid fitness races, on Apple Watch and iPhone. Free.</p>
        <div class="store">
          <a class="store-badge" href="${appStore}"><img src="https://toolbox.marketingtools.apple.com/api/v2/badges/download-on-the-app-store/black/en-us" alt="Download on the App Store" width="145" height="48"></a>
          <span class="store-soon">Coming soon to the App Store</span>
        </div>
      </div>

      <div class="small-links">
        <a href="https://gloaton.com/">Home</a>
        <a href="https://gloaton.com/support">Support</a>
        <a href="https://gloaton.com/privacy">Privacy Policy</a>
        <a href="https://gloaton.com/terms">Community Terms</a>
      </div>
    </div>
  </main>
</body>
</html>
`;
}

function avatar(src, name, big) {
  const cls = big ? "avatar big" : "avatar";
  if (src) return `<img class="${cls}" src="${esc(src)}" alt="" width="${big ? 112 : 44}" height="${big ? 112 : 44}">`;
  return `<div class="${cls} initials" aria-hidden="true">${esc(initials(name))}</div>`;
}

function joinSteps(what, tab, code) {
  return `        <p>Join it in the HybridSplits iPhone app with this code:</p>
        <span class="code">${esc(code)}</span>
        <ol>
          <li>Open <strong>HybridSplits</strong>.</li>
          <li>Go to <strong>Community › ${tab}</strong>.</li>
          <li>Tap <strong>Enter Code</strong> and type the code above.</li>
        </ol>
        <p>Or open this link on an iPhone that has HybridSplits, and it opens the ${what} directly.</p>`;
}

function race(v, key) {
  const who = v.handle
    ? `${v.hasPhoto ? avatar(`/photo/u/${encodeURIComponent(v.handle)}.jpg`, v.name) : ""}<div><strong>${esc(v.name)}</strong> <a href="/u/${encodeURIComponent(v.handle)}">@${esc(v.handle)}</a></div>`
    : `<div><strong>${esc(v.name)}</strong></div>`;
  const strip = v.splits.map((s) => `<span class="${esc(s.category)}" style="flex-grow: ${Number(s.seconds) || 0}"></span>`).join("");
  const sections = v.sections.map((s) =>
    `<div class="${esc(s.category)}"><dt><span class="dot"></span>${esc(s.label)}</dt><dd>${esc(s.time)}</dd></div>`).join("");
  const rows = v.splits.map((s) =>
    `            <tr class="${esc(s.category)}"><th scope="row"><span class="dot"></span>${esc(s.name)}</th><td>${s.estimated ? `<span class="est">est.</span>` : ""}${esc(s.time)}</td><td>${esc(s.elapsed)}</td></tr>`).join("\n");
  const body = `      <section>
        <p class="eyebrow">${esc(v.title)}</p>
        <div class="who">${who}</div>
        <p class="finish">${esc(v.finish)}</p>
        <p class="date">${esc(v.date)}${v.endedEarly ? ` · <span class="early">Ended early</span>` : ""}</p>
${v.caption ? `        <blockquote class="caption">${esc(v.caption)}</blockquote>\n` : ""}${v.splits.length ? `        <div class="strip" aria-hidden="true">${strip}</div>
        <dl class="sections">${sections}</dl>
        <table class="splits">
          <caption class="visually-hidden">Splits</caption>
          <thead><tr><th scope="col">Split</th><th scope="col">Time</th><th scope="col">Total</th></tr></thead>
          <tbody>
${rows}
          </tbody>
        </table>
` : ""}        <p class="credit">${esc(v.credit)}. Open this link on an iPhone that has HybridSplits to see it in the app.</p>
      </section>`;
  return layout({
    title: v.pageTitle, description: v.summary, path: `/r/${key}`, image: `/og/r/${key}.png`,
    imageAlt: `${v.name}: ${v.finish}, ${v.title}`, body, wide: true,
  });
}

function profile(v, key) {
  const body = `      <section>
        ${avatar(v.hasPhoto ? `/photo/u/${encodeURIComponent(v.handle)}.jpg` : null, v.name, true)}
        <h1>${esc(v.name)}</h1>
        <p class="handle">@${esc(v.handle)}</p>
${v.place ? `        <p class="place">${esc(v.place)}</p>\n` : ""}        <p>Open this link on an iPhone that has HybridSplits to see their races and bests, and to connect.</p>
      </section>`;
  return layout({
    title: v.pageTitle, description: v.summary, path: `/u/${key}`, image: `/og/u/${key}.png`,
    imageAlt: `${v.name} on HybridSplits`, body,
  });
}

function event(v, key) {
  const facts = [v.place, `Hosted by ${v.host}`].filter(Boolean).map((f) => `<li>${esc(f)}</li>`).join("")
    + (!v.cancelled && v.going > 0 ? `<li class="going">${esc(v.goingText)}</li>` : "");
  const body = `      <section>
        <p class="eyebrow${v.cancelled ? " cancelled" : ""}">${v.cancelled ? "Cancelled" : "Event invite"}</p>
        <h1>${esc(v.title)}</h1>
        <p class="when">${esc(v.when)}</p>
        <ul class="facts">${facts}</ul>
${v.cancelled ? "        <p>The host cancelled this event.</p>" : `${joinSteps("event", "Events", v.code)}
        <p>Where to meet is in the app.</p>`}
      </section>`;
  return layout({
    title: v.pageTitle, description: v.summary, path: `/e/${key}`, image: `/og/e/${key}.png`,
    imageAlt: `${v.title}, ${v.when}`, body,
  });
}

function club(v, key) {
  const facts = [v.place, v.membersText].filter(Boolean).map((f) => `<li>${esc(f)}</li>`).join("");
  const body = `      <section>
        ${avatar(v.hasPhoto ? `/photo/c/${encodeURIComponent(key)}.jpg` : null, v.name, true)}
        <p class="eyebrow">Club invite</p>
        <h1>${esc(v.name)}</h1>
        <ul class="facts">${facts}</ul>
${v.description ? `        <p class="about">${esc(v.description)}</p>\n` : ""}${joinSteps("club", "Clubs", v.code)}
      </section>`;
  return layout({
    title: v.pageTitle, description: v.summary, path: `/c/${key}`, image: `/og/c/${key}.png`,
    imageAlt: `${v.name}, a HybridSplits club`, body,
  });
}

/** The page for a link: `v` is the function's view, `key` the link's cleaned key. */
export function renderPage(v, key) {
  switch (v?.kind) {
    case "race": return race(v, key);
    case "profile": return profile(v, key);
    case "event": return event(v, key);
    case "club": return club(v, key);
    default: return null;
  }
}

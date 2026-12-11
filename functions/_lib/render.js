// The HTML for a shared link's page, from what the link-preview function says it shows (its
// view.ts in the hyrox_tracker repo). Pure functions, so `node --test` runs test/ against them.
// Every value from the function is escaped; nothing here runs in the browser.
//
// Gyms are shown by where they are, never by name: the name is Apple's, and may only be shown
// beside an Apple map. With a MapKit JS token, js/place.js looks each gym up by its Apple place ID
// and shows its name with a small Apple map; the page allows MapKit's hosts only then.

// The hosts this site answers on: the one links have used since 1.x, and Gloaton's own. A page
// points to the host it was asked on (canonical, og:url and og:image), so a link shared from
// either stays on it. Any other host (a preview build, a local run) is treated as the first.
// The smart banner's app-argument always uses the first: it's the one every version of the app
// opens (RaceCore's DeepLink), so Open lands on the right screen whichever host the page is on.
export const hosts = ["go.hybridsplits.gloaton.com", "go.gloaton.com"];
export const host = `https://${hosts[0]}`;

/** The origin a page names, from the address it was asked on: one of `hosts`, else the first. */
export function siteFor(address) {
  let name = null;
  try {
    name = new URL(String(address ?? "")).hostname;
  } catch {
    // Not an address: the first host.
  }
  return hosts.includes(name) ? `https://${name}` : host;
}

// The App Store as a campaign link: ct says which kind of shared link an install came from
// (App Store Connect › App Analytics › Acquisition › Campaigns). js/site.js swaps in ?src=<slug>.
const appStore = (ct) => `https://apps.apple.com/app/apple-store/id6840206697?pt=129833012&ct=${ct}&mt=8`;

export function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

/** Up to two initials, for a person or club without a photo. */
function initials(name) {
  return String(name).trim().split(/\s+/).slice(0, 2).map((w) => [...w][0] ?? "").join("").toUpperCase();
}

// The page's Content Security Policy. MapKit JS (only on a page with a gym, and with a token) needs
// its CDN, its WebAssembly, its tiles and services, and workers from blob: URLs.
const csp = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://toolbox.marketingtools.apple.com; object-src 'none'; base-uri 'self'; form-action 'none'";
const mapkitCSP = "default-src 'self'; script-src 'self' https://cdn.apple-mapkit.com 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://toolbox.marketingtools.apple.com https://*.apple-mapkit.com; connect-src 'self' https://*.apple-mapkit.com; worker-src blob: https://*.apple-mapkit.com; child-src blob: https://*.apple-mapkit.com; frame-src https://*.apple-mapkit.com; object-src 'none'; base-uri 'self'; form-action 'none'";

function layout({ title, description, path, image, imageAlt, body, wide = false, mapkitToken = null, site = host, campaign = "link-other" }) {
  const url = site + path;
  const maps = !!mapkitToken && body.includes("data-apple-place=");
  return `<!doctype html>
<html lang="en" data-store="live">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta http-equiv="Content-Security-Policy" content="${maps ? mapkitCSP : csp}">
  <meta name="robots" content="noindex">
  <meta name="theme-color" content="#070b18">
  <meta name="apple-itunes-app" content="app-id=6840206697, app-argument=${esc(host + path)}">
  <title>${esc(title)} · Gloaton</title>
  <meta name="description" content="${esc(description)}">
  <link rel="canonical" href="${esc(url)}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Gloaton">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${esc(url)}">
  <meta property="og:image" content="${esc(site + image)}">
  <meta property="og:image:type" content="image/png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${esc(imageAlt)}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="/favicon.ico" sizes="32x32">
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  <link rel="icon" type="image/png" href="/img/favicon-64.png">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  <link rel="stylesheet" href="/home.css">
  <link rel="stylesheet" href="/link.css">
  <script src="/js/site.js" defer></script>
${maps ? `  <script src="/js/place.js" data-token="${esc(mapkitToken)}" defer></script>\n` : ""}</head>
<body>
  <header class="nav">
    <div class="wrap">
      <a class="brand" href="https://gloaton.com/"><img src="/img/icon-256.png" alt="" width="32" height="32">Gloaton</a>
      <nav class="nav-links" aria-label="Main"><a class="keep" href="https://gloaton.com/support">Support</a></nav>
      <a class="pill" href="https://gloaton.com/#download" data-magnetic>Get the app</a>
    </div>
  </header>

  <main class="link-page">
    <div class="link-card${wide ? " wide" : ""}">
${body}
      <div class="get">
        <h2>Don't have Gloaton yet?</h2>
        <p>The fitness community for iPhone and Apple Watch: gyms, coaches, events and race splits. Free.</p>
        <div class="store">
          <a class="store-badge" href="${esc(appStore(campaign))}"><img src="https://toolbox.marketingtools.apple.com/api/v2/badges/download-on-the-app-store/black/en-us" alt="Download on the App Store" width="145" height="48"></a>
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
  return `        <p>Join it in the Gloaton iPhone app with this code:</p>
        <span class="code">${esc(code)}</span>
        <ol>
          <li>Open <strong>Gloaton</strong>.</li>
          <li>Go to <strong>Community › ${tab}</strong>.</li>
          <li>Tap <strong>Enter Code</strong> and type the code above.</li>
        </ol>
        <p>Or open this link on an iPhone that has Gloaton, and it opens the ${what} directly.</p>`;
}

function race(v, key, options) {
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
` : ""}        <p class="credit">${esc(v.credit)}. Open this link on an iPhone that has Gloaton to see it in the app.</p>
      </section>`;
  return layout({
    title: v.pageTitle, description: v.summary, path: `/r/${key}`, campaign: "link-race", image: `/og/r/${key}.png`,
    imageAlt: `${v.name}: ${v.finish}, ${v.title}`, body, wide: true, ...options,
  });
}

// Where a gym is, and its name once js/place.js finds it beside an Apple map. `name` is the
// element the name goes into; `where` what it says until then.
function placeSpot(gym, { name, where, link = null }) {
  const label = `<span data-place-name>${esc(where)}</span>`;
  return `<div class="spot" data-apple-place="${esc(gym.placeId)}">
          ${name.replace("%s", () => (link ? `<a href="${esc(link)}">${label}</a>` : label))}
          <div class="place-map" hidden></div>
          <p class="maps-link"><a href="${esc(gym.mapsURL)}">Open in Apple Maps</a></p>
        </div>`;
}

function coachSection(c) {
  const tags = c.specialties.length ? `        <ul class="tags">${c.specialties.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>\n` : "";
  const gym = c.gym
    ? `        ${placeSpot(c.gym, { name: `<p class="gym-line">Coaches at %s</p>`, where: c.gym.place ? `a gym in ${c.gym.place}` : "their gym", link: c.gym.path })}\n`
    : "";
  return `        <div class="coach">
          <p class="eyebrow verified"><span class="check" aria-hidden="true">✓</span>Verified Coach</p>
          <p class="headline">${esc(c.headline)}</p>
${tags}${gym}          <p class="badge-text">${esc(c.badge.text)}</p>
        </div>
`;
}

function profile(v, key, options) {
  const coach = v.coach ? coachSection(v.coach) : "";
  const open = v.coach
    ? "Open this link on an iPhone that has Gloaton to see their coach profile and ask to be coached."
    : "Open this link on an iPhone that has Gloaton to see their races and bests, and to connect.";
  const body = `      <section>
        ${avatar(v.hasPhoto ? `/photo/u/${encodeURIComponent(v.handle)}.jpg` : null, v.name, true)}
        <h1>${esc(v.name)}</h1>
        <p class="handle">@${esc(v.handle)}</p>
${v.place ? `        <p class="place">${esc(v.place)}</p>\n` : ""}${coach}        <p>${open}</p>
      </section>`;
  return layout({
    title: v.pageTitle, description: v.summary, path: `/u/${key}`, campaign: "link-profile", image: `/og/u/${key}.png`,
    imageAlt: v.coach ? `${v.name}, a coach on Gloaton` : `${v.name} on Gloaton`, body, ...options,
  });
}

function event(v, key, options) {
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
    title: v.pageTitle, description: v.summary, path: `/e/${key}`, campaign: "link-event", image: `/og/e/${key}.png`,
    imageAlt: `${v.title}, ${v.when}`, body, ...options,
  });
}

function club(v, key, options) {
  const facts = [v.place, v.membersText].filter(Boolean).map((f) => `<li>${esc(f)}</li>`).join("");
  const body = `      <section>
        ${avatar(v.hasPhoto ? `/photo/c/${encodeURIComponent(key)}.jpg` : null, v.name, true)}
        <p class="eyebrow">Club invite</p>
        <h1>${esc(v.name)}</h1>
        <ul class="facts">${facts}</ul>
${v.description ? `        <p class="about">${esc(v.description)}</p>\n` : ""}${joinSteps("club", "Clubs", v.code)}
      </section>`;
  return layout({
    title: v.pageTitle, description: v.summary, path: `/c/${key}`, campaign: "link-club", image: `/og/c/${key}.png`,
    imageAlt: `${v.name}, a Gloaton club`, body, ...options,
  });
}

const pinIcon = `<svg viewBox="-60 -80 120 150" width="52" height="64" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M0 58C-12 40-46 4-46-20A46 46 0 1 1 46-20C46 4 12 40 0 58ZM-18-20a18 18 0 1 0 36 0a18 18 0 1 0-36 0Z"/></svg>`;

function gym(v, key, options) {
  const links = [
    v.website ? `<li><a href="${esc(v.website.url)}" rel="nofollow ugc noopener">${esc(v.website.label)}</a></li>` : "",
    v.instagram ? `<li><a href="${esc(v.instagram.url)}" rel="nofollow ugc noopener">${esc(v.instagram.label)}</a></li>` : "",
  ].join("");
  const facts = [v.members > 0 ? v.membersText : null, v.managed ? "Managed by the gym" : null]
    .filter(Boolean).map((f) => `<li>${esc(f)}</li>`).join("");
  const club = v.officialClub ? `        <div class="official">
          <p class="eyebrow">Official club</p>
          <p><strong>${esc(v.officialClub.name)}</strong> · ${esc(v.officialClub.membersText)}</p>
          <p>Join it from the gym's page in the app.</p>
        </div>
` : "";
  const body = `      <section>
        <div class="avatar big pin" aria-hidden="true">${pinIcon}</div>
        <p class="eyebrow">Gym</p>
        <div class="spot" data-apple-place="${esc(v.placeId)}" data-place-title>
          <h1 data-place-name>${esc(v.title)}</h1>
${v.place ? `          <p class="place" data-place-where hidden>${esc(v.place)}</p>\n` : ""}${facts ? `          <ul class="facts">${facts}</ul>\n` : ""}          <div class="place-map" hidden></div>
          <p class="maps-link"><a href="${esc(v.mapsURL)}">Open in Apple Maps</a></p>
        </div>
${v.description ? `        <p class="about">${esc(v.description)}</p>\n` : ""}${links ? `        <ul class="links">${links}</ul>\n` : ""}${club}        <p>Open this link on an iPhone that has Gloaton to see who trains here, its clubs, events and leaderboard, and to add it to your gyms.</p>
        <p>Or find it in the app: <strong>Community › Gyms</strong>, then search for it by name.</p>
      </section>`;
  return layout({
    title: v.pageTitle, description: v.summary, path: `/g/${key}`, campaign: "link-gym", image: `/og/g/${key}.png`,
    imageAlt: `${v.title}, on Gloaton`, body, ...options,
  });
}

/** The page for a link: `v` is the function's view, `key` the link's cleaned key. `mapkitToken`
 * turns on gym names beside an Apple map (js/place.js); `site` is the address the page was asked
 * on, which picks the host it names (siteFor). */
export function renderPage(v, key, { mapkitToken = null, site = null } = {}) {
  const options = { mapkitToken, site: siteFor(site) };
  switch (v?.kind) {
    case "race": return race(v, key, options);
    case "profile": return profile(v, key, options);
    case "event": return event(v, key, options);
    case "club": return club(v, key, options);
    case "gym": return gym(v, key, options);
    default: return null;
  }
}

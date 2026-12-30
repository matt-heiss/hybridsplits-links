// Shows the right message for a shared link opened without the app (404.html).
// It reads only the address in the browser; nothing is fetched and no account data is shown.
(function () {
  var parts = location.pathname.split("/").filter(Boolean);
  if (parts.length !== 2) return;
  var kind = parts[0], value = decodeURIComponent(parts[1]);
  // The App Store badge's campaign (ct), from the kind of link, so App Store Connect's Campaigns
  // shows which shared links bring installs. Anything else keeps the HTML's link-other. js/site.js
  // runs after this and swaps in ?src=<slug> if the address has one.
  var campaigns = { u: "link-profile", r: "link-race", e: "link-event", c: "link-club", g: "link-gym", k: "link-coach", x: "link-challenge", s: "link-session" };
  if (campaigns.hasOwnProperty(kind)) {
    var badges = document.querySelectorAll('a[href^="https://apps.apple.com/"]');
    for (var i = 0; i < badges.length; i++) {
      badges[i].href = badges[i].href.replace(/([?&]ct=)[^&]*/, "$1" + campaigns[kind]);
    }
  }
  function show(id) {
    document.getElementById("generic").hidden = true;
    document.getElementById(id).hidden = false;
  }
  // An invite code as the app shows it: 8 characters read as ABCD-EFGH.
  function inviteCode(text) {
    var code = text.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (code.length < 4 || code.length > 16) return null;
    return code.length === 8 ? code.slice(0, 4) + "-" + code.slice(4) : code;
  }
  var codes = {
    e: { id: "event", title: "Event invite" },
    c: { id: "club", title: "Club invite" },
    k: { id: "coach", title: "Coach's code" },
    x: { id: "challenge", title: "Challenge" }
  };
  if (codes.hasOwnProperty(kind)) {
    var code = inviteCode(value);
    if (!code) return;
    document.getElementById(codes[kind].id + "-code").textContent = code;
    document.title = codes[kind].title + " · Gloaton";
    show(codes[kind].id);
  } else if (kind === "s") {
    // The session is after the #. It's not read here, and a browser never sends it.
    document.title = "A session · Gloaton";
    show("session");
  } else if (kind === "g") {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)) return;
    document.title = "A gym · Gloaton";
    show("gym");
  } else if (kind === "u") {
    var handle = value.toLowerCase();
    if (!/^[a-z0-9_]{3,20}$/.test(handle)) return;
    document.getElementById("profile-title").textContent = "@" + handle + " on Gloaton";
    document.title = "@" + handle + " · Gloaton";
    show("profile");
  } else if (kind === "r") {
    if (!/^[A-Za-z0-9_-]{16,64}$/.test(value)) return;
    document.title = "Shared race · Gloaton";
    show("race");
  }
})();

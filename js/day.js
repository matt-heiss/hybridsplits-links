// A challenge's start or end in the reader's own time zone. The page has the day already; this only
// changes it when theirs is different: <time datetime="2026-12-21T05:59:00Z" data-day>Sun, Dec 20</time>.
(function () {
  var days = document.querySelectorAll("time[data-day]");
  for (var i = 0; i < days.length; i++) {
    var at = new Date(days[i].getAttribute("datetime"));
    if (isNaN(at)) continue;
    days[i].textContent = at.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  }
})();

// Gym names on the shared-link pages (functions/_lib/render.js). A gym is stored only by its Apple
// place ID: its name is Apple's Map Data, which Apple lets us show only beside an Apple map, and
// not keep (Apple Developer Program License Agreement, Attachment 6, §2.4 and §2.5). So each
// [data-apple-place] element is looked up with MapKit JS when the page is shown, and gets its name
// and a small Apple map together, or neither: without a token, or if Apple can't find the place, the
// page keeps saying where the gym is. Nothing is stored.
//
// The page loads this only when the site has a MapKit JS token (the MAPKIT_JS_TOKEN variable),
// passed as data-token. The token is restricted to this domain in the Apple Developer account.
(function () {
  var me = document.currentScript;
  var token = me && me.getAttribute("data-token");
  var spots = [].slice.call(document.querySelectorAll("[data-apple-place]"));
  if (!token || !spots.length) return;

  // MapKit JS 5 answers with a callback; later versions also return a promise. Either way, once.
  function find(lookup, id, then) {
    var done = false;
    function once(error, place) {
      if (done) return;
      done = true;
      if (!error && place) then(place);
    }
    try {
      var result = lookup.getPlace(id, once);
      if (result && typeof result.then === "function") {
        result.then(function (place) { once(null, place); }, function (error) { once(error || true); });
      }
    } catch (error) {
      once(error);
    }
  }

  function show(spot, place) {
    var box = spot.querySelector(".place-map");
    if (!box || !place.name || !place.coordinate) return;
    try {
      box.hidden = false;
      var map = new mapkit.Map(box, {
        isScrollEnabled: false,
        isZoomEnabled: false,
        isRotationEnabled: false,
        showsCompass: mapkit.FeatureVisibility.Hidden,
        showsZoomControl: false,
        showsMapTypeControl: false,
        colorScheme: mapkit.Map.ColorSchemes ? mapkit.Map.ColorSchemes.Dark : undefined,
      });
      map.region = new mapkit.CoordinateRegion(place.coordinate, new mapkit.CoordinateSpan(0.008, 0.008));
      map.addAnnotation(new mapkit.MarkerAnnotation(place.coordinate, { title: place.name, color: "#FFFFFF", glyphColor: "#000000" }));
    } catch (error) {
      // No map, so no name either.
      box.hidden = true;
      return;
    }
    [].forEach.call(spot.querySelectorAll("[data-place-name]"), function (el) { el.textContent = place.name; });
    [].forEach.call(spot.querySelectorAll("[data-place-where]"), function (el) { el.hidden = false; });
    if (spot.hasAttribute("data-place-title")) document.title = place.name + " · Gloaton";
  }

  window.gloatonPlaces = function () {
    var lookup;
    try {
      mapkit.init({ authorizationCallback: function (done) { done(token); } });
      lookup = new mapkit.PlaceLookup();
    } catch (error) {
      return;
    }
    spots.forEach(function (spot) {
      find(lookup, spot.getAttribute("data-apple-place"), function (place) { show(spot, place); });
    });
  };

  var script = document.createElement("script");
  script.src = "https://cdn.apple-mapkit.com/mk/5.x.x/mapkit.core.js";
  script.crossOrigin = "anonymous";
  script.async = true;
  script.setAttribute("data-callback", "gloatonPlaces");
  script.setAttribute("data-libraries", "map,annotations,services");
  document.head.appendChild(script);
})();

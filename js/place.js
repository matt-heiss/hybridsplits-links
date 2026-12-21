// Gym maps and names on the shared-link pages (functions/_lib/render.js), with MapKit JS.
//
// A gym we have our own name for (its managers', or our gym list's from Overture Maps) already shows
// it; this only draws its map. With an Apple place ID ([data-apple-place]) that's Apple's map of the
// place, as before; with only our own point ([data-point], a gym that isn't on Apple Maps), it's the
// same Apple map with a pin at our point. Our name ([data-gym-name]) labels the pin either way.
//
// A gym we have no name for is stored only by its Apple place ID: its name is Apple's Map Data, which
// Apple lets us show only beside an Apple map, and not keep (Apple Developer Program License
// Agreement, Attachment 6, §2.4 and §2.5). So it's looked up when the page is shown, and gets Apple's
// name and a small Apple map together, or neither: without a token, or if Apple can't find the place,
// the page keeps saying where the gym is. Nothing is stored.
//
// The page loads this only when the site has a MapKit JS token (the MAPKIT_JS_TOKEN variable),
// passed as data-token. The token is restricted to this domain in the Apple Developer account.
(function () {
  var me = document.currentScript;
  var token = me && me.getAttribute("data-token");
  var spots = [].slice.call(document.querySelectorAll("[data-apple-place], [data-point]"));
  if (!token || !spots.length) return;

  // MapKit JS 5 answers with a callback; later versions also return a promise. Either way, once.
  function find(lookup, id, then, otherwise) {
    var done = false;
    function once(error, place) {
      if (done) return;
      done = true;
      if (!error && place) then(place);
      else otherwise();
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

  // Our point, "latitude,longitude", as a coordinate, or null.
  function ourPoint(spot) {
    var parts = String(spot.getAttribute("data-point") || "").split(",");
    var lat = Number(parts[0]), lng = Number(parts[1]);
    if (parts.length !== 2 || !isFinite(lat) || !isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
    return new mapkit.Coordinate(lat, lng);
  }

  // A small Apple map with one pin, in the spot's map box. False if it couldn't be drawn.
  function draw(spot, coordinate, title) {
    var box = spot.querySelector(".place-map");
    if (!box || !coordinate || !title) return false;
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
      map.region = new mapkit.CoordinateRegion(coordinate, new mapkit.CoordinateSpan(0.008, 0.008));
      map.addAnnotation(new mapkit.MarkerAnnotation(coordinate, { title: title, color: "#FFFFFF", glyphColor: "#000000" }));
      return true;
    } catch (error) {
      box.hidden = true;
      return false;
    }
  }

  // A gym we have a name for: a pin at our point. Nothing else on the page changes.
  function showOurs(spot) {
    var name = spot.getAttribute("data-gym-name");
    var at = name && spot.hasAttribute("data-point") ? ourPoint(spot) : null;
    if (at) draw(spot, at, name);
  }

  // Apple's place: its map, with our name on the pin if we have one, else Apple's name on the pin
  // and on the page. Without a map, no name either.
  function showApple(spot, place) {
    if (!place.name || !place.coordinate) return false;
    var ours = spot.getAttribute("data-gym-name");
    if (!draw(spot, place.coordinate, ours || place.name)) return false;
    if (ours) return true;
    [].forEach.call(spot.querySelectorAll("[data-place-name]"), function (el) { el.textContent = place.name; });
    [].forEach.call(spot.querySelectorAll("[data-place-where]"), function (el) { el.hidden = false; });
    if (spot.hasAttribute("data-place-title")) document.title = place.name + " · Gloaton";
    return true;
  }

  window.gloatonPlaces = function () {
    try {
      mapkit.init({ authorizationCallback: function (done) { done(token); } });
    } catch (error) {
      return;
    }
    var lookup = null;
    try {
      lookup = new mapkit.PlaceLookup();
    } catch (error) {
      // No lookups: our own points can still be drawn.
    }
    spots.forEach(function (spot) {
      var id = spot.getAttribute("data-apple-place");
      if (!id || !lookup) return showOurs(spot);
      // If Apple can't find its place, a gym with our name and point still gets its pin.
      find(lookup, id, function (place) { if (!showApple(spot, place)) showOurs(spot); }, function () { showOurs(spot); });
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

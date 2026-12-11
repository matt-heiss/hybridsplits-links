// go.gloaton.com/ forwards to gloaton.com with its query string, so a poster's QR code
// (go.gloaton.com/?src=poster-sd) reaches gloaton.com with src for its App Store links.
// index.html's meta refresh is the fallback without JavaScript.
location.replace("https://gloaton.com/" + location.search);

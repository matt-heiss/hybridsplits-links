// /og/<kind>/<key>.png: the preview image a messaging app shows for a shared link (functions/_lib/links.js).
import { image } from "../../_lib/links.js";

export const onRequestGet = (context) => image(context, "og");

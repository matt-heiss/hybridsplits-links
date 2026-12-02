// /photo/<kind>/<key>.jpg: the photo on a profile or club page (functions/_lib/links.js).
import { image } from "../../_lib/links.js";

export const onRequestGet = (context) => image(context, "photo");

// /e/<code>: an event invite (functions/_lib/links.js).
import { linkPage } from "../_lib/links.js";

export const onRequestGet = (context) => linkPage(context, "e", context.params.code);

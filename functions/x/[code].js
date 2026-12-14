// /x/<code>: a challenge's invite (functions/_lib/links.js).
import { linkPage } from "../_lib/links.js";

export const onRequestGet = (context) => linkPage(context, "x", context.params.code);

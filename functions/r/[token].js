// /r/<token>: a race shared as Public or "Anyone with the link" (functions/_lib/links.js).
import { linkPage } from "../_lib/links.js";

export const onRequestGet = (context) => linkPage(context, "r", context.params.token);

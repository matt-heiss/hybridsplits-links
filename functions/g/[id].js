// /g/<gym id>: a gym's page (functions/_lib/links.js).
import { linkPage } from "../_lib/links.js";

export const onRequestGet = (context) => linkPage(context, "g", context.params.id);

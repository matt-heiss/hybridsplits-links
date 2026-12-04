// /u/<handle>: the profile of someone on public leaderboards (functions/_lib/links.js).
import { linkPage } from "../_lib/links.js";

export const onRequestGet = (context) => linkPage(context, "u", context.params.handle);

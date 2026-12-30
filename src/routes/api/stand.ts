import { createFileRoute } from "@tanstack/react-router";
import { bindings } from "../../lib/bindings.server";

// Gemeinsamer Stand: Bier je Person (0 bis 5) und abgehakte Orte. Der neuere Eintrag gewinnt.
const IDS = new Set<string>(["base","duplex","mypeople","karlovy","usudu","vzorkovna","cross","ranger","altstadt","rathaus","karlsbruecke","lennon","gasse","burg","kafka","vysehrad","fernsehturm","wenzel","metronom","riegrovy","pferd","avoid","tanzhaus","madonna","plecnik","tygr","hrocha","vola","energy","varsava","krymsky","vagon","lucerna","roxy","chapeau","thepub","lokaldl","joystick","voka","bukowski","sadu","beergeek","vinpivo","thrift","retro","vytopna","beerspa","pavouk","alchemie","petrin","lehkahlava","lokal","ufleku","krafin","albert","billa","zabka","q_prost","q_foto","q_sprache","q_locals","q_krone","q_wasser","q_trdelnik","q_frueh","q_verloren","p_vignette","p_ranger","p_duplex","p_parken","p_tasche"]);
type Row = { k: string; v: string; t: number };

const obj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
const int = (x: unknown, max: number): x is number => Number.isInteger(x) && (x as number) >= 0 && (x as number) <= max;
const time = (x: unknown): x is number => int(x, Date.now() + 86400000);

function rows(body: unknown): Row[] {
  if (!obj(body)) return [];
  const out: Row[] = [];
  if (obj(body.b))
    for (const [i, q] of Object.entries(body.b)) {
      if (!/^[0-5]$/.test(i) || !obj(q) || !int(q.n, 300) || !time(q.t)) continue;
      const days = obj(q.d) ? Object.entries(q.d).filter(([d, n]) => /^\d\d-\d\d$/.test(d) && int(n, 300)).slice(0, 12) : [];
      out.push({ k: "b:" + i, v: JSON.stringify({ n: q.n, t: q.t, d: Object.fromEntries(days) }), t: q.t });
    }
  if (obj(body.d))
    for (const [id, q] of Object.entries(body.d)) {
      if (!IDS.has(id) || !obj(q) || !time(q.t)) continue;
      const w = q.w;
      if (w !== null && !(Array.isArray(w) && w.length <= 6 && w.every((x) => int(x, 5)))) continue;
      out.push({ k: "d:" + id, v: JSON.stringify({ w, t: q.t }), t: q.t });
    }
  return out;
}

const HEAD = { "cache-control": "no-store", "x-content-type-options": "nosniff" };
const fail = (status: number) => Response.json({ ok: false }, { status, headers: HEAD });

export const Route = createFileRoute("/api/stand")({
  server: {
    handlers: {
      GET: async () => {
        const db = bindings().DB;
        if (!db) return fail(503);
        const { results } = await db.prepare("SELECT k, v, t FROM stand LIMIT 200").all<Row>();
        const b: Record<string, unknown> = {};
        const d: Record<string, unknown> = {};
        for (const r of results) (r.k.startsWith("b:") ? b : d)[r.k.slice(2)] = JSON.parse(r.v);
        return Response.json({ b, d }, { headers: HEAD });
      },
      POST: async ({ request }) => {
        const db = bindings().DB;
        if (!db) return fail(503);
        const text = await request.text();
        if (text.length > 30000) return fail(413);
        let body: unknown;
        try {
          body = JSON.parse(text);
        } catch {
          return fail(400);
        }
        const list = rows(body);
        if (list.length)
          await db.batch(
            list.map((r) =>
              db
                .prepare("INSERT INTO stand (k, v, t) VALUES (?1, ?2, ?3) ON CONFLICT(k) DO UPDATE SET v = excluded.v, t = excluded.t WHERE excluded.t > stand.t")
                .bind(r.k, r.v, r.t),
            ),
          );
        return Response.json({ ok: true }, { headers: HEAD });
      },
    },
  },
});

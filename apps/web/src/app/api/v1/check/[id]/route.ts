import { z } from "zod";
import { CURRENCIES, DEALS, HOME_TYPES, PRICE_PERIODS } from "@pse/listing-check";
import { bad, respond, toId } from "@/lib/listing-check/http";
import { answerDifferent, answerSame, correctFacts, deleteAdvert, getAdvert, recordCheck } from "@/lib/listing-check/store";

type Context = { params: Promise<{ id: string }> };

const words = z.string().trim().max(80).nullable().transform((s) => s || null);
const Action = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("correct"),
    facts: z.object({
      deal: z.enum(DEALS).nullable(),
      price: z.number().positive().max(1e12).nullable(),
      currency: z.enum(CURRENCIES),
      per: z.enum(PRICE_PERIODS).nullable(),
      beds: z.number().int().min(0).max(30).nullable(),
      type: z.enum(HOME_TYPES).nullable(),
      area: words,
      estate: words,
      title: words,
    }),
  }),
  z.object({ action: z.literal("same"), homeId: z.number().int().positive() }),
  z.object({ action: z.literal("different"), homeId: z.number().int().positive() }),
  z.object({ action: z.literal("availability"), status: z.enum(["available", "gone", "no_answer"]), source: z.string().trim().min(2).max(60) }),
]);

export async function GET(_req: Request, { params }: Context) {
  const id = toId((await params).id);
  return id ? respond(() => getAdvert(id)) : bad("Unknown listing.", 404);
}

export async function POST(req: Request, { params }: Context) {
  const id = toId((await params).id);
  if (!id) return bad("Unknown listing.", 404);
  const parsed = Action.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return bad(`Check the details: ${parsed.error.issues[0].path.join(" ") || "request"} isn't valid.`);
  const a = parsed.data;
  return respond(() => {
    switch (a.action) {
      case "correct": return correctFacts(id, a.facts);
      case "same": return answerSame(id, a.homeId);
      case "different": return answerDifferent(id, a.homeId);
      case "availability": return recordCheck(id, a.status, a.source);
    }
  });
}

export async function DELETE(_req: Request, { params }: Context) {
  const id = toId((await params).id);
  return id ? respond(() => deleteAdvert(id)) : bad("Unknown listing.", 404);
}

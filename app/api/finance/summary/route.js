const prisma = require("../../../../lib/prisma");
const { requireAuth } = require("../../../../lib/auth");
const { ok } = require("../../../../lib/response");

export async function GET(request) {
  const auth = requireAuth(request);
  if (auth instanceof Response) return auth;
  const { searchParams } = new URL(request.url);
  const familyId = searchParams.get("familyId");
  const where = familyId ? { familyId: Number(familyId) } : {};

  const [savings, pawnGold] = await Promise.all([
    prisma.financeItem.findMany({ where: { ...where, type: "SAVING" } }),
    prisma.financeItem.findMany({ where: { ...where, type: "PAWN_GOLD" } }),
  ]);

  const sum = (items) => items.reduce((acc, i) => acc + i.amount, 0);

  return ok({
    totalSaving: sum(savings),
    totalPawnGold: sum(pawnGold),
    savingCount: savings.length,
    pawnGoldCount: pawnGold.length,
  });
}

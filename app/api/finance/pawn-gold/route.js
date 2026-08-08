const prisma = require("../../../../lib/prisma");
const { requireAuth } = require("../../../../lib/auth");
const { ok, fail } = require("../../../../lib/response");

const TYPE = "PAWN_GOLD";

export async function GET(request) {
  const auth = requireAuth(request);
  if (auth instanceof Response) return auth;
  const { searchParams } = new URL(request.url);
  const familyId = searchParams.get("familyId");

  const items = await prisma.financeItem.findMany({
    where: { type: TYPE, ...(familyId ? { familyId: Number(familyId) } : {}) },
    orderBy: { createdAt: "asc" },
  });
  return ok(items);
}

export async function POST(request) {
  const auth = requireAuth(request);
  if (auth instanceof Response) return auth;

  const body = await request.json();
  const { amount, description, familyId, familyMemberId, familyMemberName } = body;

  if (!amount || Number(amount) <= 0) return fail("amount must be greater than 0", 400);
  if (!familyId) return fail("familyId is required", 400);

  const item = await prisma.financeItem.create({
    data: {
      type: TYPE,
      amount: Number(amount),
      description: description || null,
      familyId: Number(familyId),
      familyMemberId: familyMemberId ? Number(familyMemberId) : null,
      familyMemberName: familyMemberName || null,
      status: "ACTIVE",
    },
  });

  return ok(item, "Pawn gold entry recorded", 201);
}

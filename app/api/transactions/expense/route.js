const prisma = require("../../../../lib/prisma");
const { requireAuth } = require("../../../../lib/auth");
const { ok, fail } = require("../../../../lib/response");

const TYPE = "EXPENSE";

export async function GET(request) {
  const auth = requireAuth(request);
  if (auth instanceof Response) return auth;

  const transactions = await prisma.transaction.findMany({
    where: { type: TYPE },
    orderBy: { createdAt: "asc" },
  });
  return ok(transactions);
}

export async function POST(request) {
  const auth = requireAuth(request);
  if (auth instanceof Response) return auth;

  const body = await request.json();
  const { amount, category, description, familyId, familyMemberId, familyMemberName } = body;

  if (!amount || Number(amount) <= 0) return fail("amount must be greater than 0", 400);
  if (!familyId) return fail("familyId is required", 400);

  const transaction = await prisma.transaction.create({
    data: {
      type: TYPE,
      amount: Number(amount),
      category: category || null,
      description: description || null,
      familyId: Number(familyId),
      familyMemberId: familyMemberId ? Number(familyMemberId) : null,
      familyMemberName: familyMemberName || null,
      createdByUserId: auth.userId,
    },
  });

  return ok(transaction, `${TYPE === "INCOME" ? "Income" : "Expense"} recorded`, 201);
}

const prisma = require("../../../../lib/prisma");
const { requireAuth } = require("../../../../lib/auth");
const { ok } = require("../../../../lib/response");

export async function GET(request) {
  const auth = requireAuth(request);
  if (auth instanceof Response) return auth;
  const { searchParams } = new URL(request.url);
  const familyId = searchParams.get("familyId");

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const monthLabel = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  const where = {
    ...(familyId ? { familyId: Number(familyId) } : {}),
    createdAt: { gte: monthStart, lt: monthEnd },
  };

  const entries = await prisma.transaction.findMany({ where, orderBy: { createdAt: "desc" } });
  const sumByType = (type) => entries.filter((e) => e.type === type).reduce((acc, e) => acc + e.amount, 0);

  const totalIncome = sumByType("INCOME");
  const totalExpense = sumByType("EXPENSE");

  return ok({
    month: monthLabel,
    totalIncome,
    totalExpense,
    netBalance: totalIncome - totalExpense,
    entries: entries.map((e) => ({
      id: e.id,
      type: e.type,
      category: e.category,
      amount: e.amount,
      recordedAt: e.createdAt,
    })),
  });
}

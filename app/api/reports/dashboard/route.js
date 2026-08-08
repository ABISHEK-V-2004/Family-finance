const prisma = require("../../../../lib/prisma");
const { requireAuth } = require("../../../../lib/auth");
const { ok } = require("../../../../lib/response");

export async function GET(request) {
  const auth = requireAuth(request);
  if (auth instanceof Response) return auth;
  const { searchParams } = new URL(request.url);
  const familyId = searchParams.get("familyId");
  const where = familyId ? { familyId: Number(familyId) } : {};

  const [income, expense, savings, pawnGold] = await Promise.all([
    prisma.transaction.findMany({ where: { ...where, type: "INCOME" } }),
    prisma.transaction.findMany({ where: { ...where, type: "EXPENSE" } }),
    prisma.financeItem.findMany({ where: { ...where, type: "SAVING" } }),
    prisma.financeItem.findMany({ where: { ...where, type: "PAWN_GOLD" } }),
  ]);

  const sum = (arr) => arr.reduce((acc, x) => acc + x.amount, 0);
  const totalIncome = sum(income);
  const totalExpense = sum(expense);
  const totalSaving = sum(savings);
  const totalPawnGold = sum(pawnGold);

  // NOTE: loan totals are intentionally NOT included here - the frontend
  // fetches /api/loans/summary directly so "how much do I still owe" is
  // always exactly current, not derived from a separate aggregation.
  return ok({
    totalIncome,
    totalExpense,
    netBalance: totalIncome - totalExpense,
    transactionCount: income.length + expense.length,
    totalSaving,
    totalPawnGold,
  });
}

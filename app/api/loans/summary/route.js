const prisma = require("../../../../lib/prisma");
const { requireAuth } = require("../../../../lib/auth");
const { ok } = require("../../../../lib/response");

export async function GET(request) {
  const auth = requireAuth(request);
  if (auth instanceof Response) return auth;
  const { searchParams } = new URL(request.url);
  const familyId = searchParams.get("familyId");

  const loans = await prisma.loan.findMany({
    where: familyId ? { familyId: Number(familyId) } : {},
  });

  const sum = (arr, key) => arr.reduce((acc, l) => acc + l[key], 0);

  return ok({
    totalPrincipalBorrowed: sum(loans, "principalAmount"),
    totalOutstanding: sum(loans, "outstandingPrincipal"),
    totalInterestPaid: sum(loans, "totalInterestPaid"),
    activeLoanCount: loans.filter((l) => l.status === "ACTIVE").length,
    closedLoanCount: loans.filter((l) => l.status === "CLOSED").length,
  });
}

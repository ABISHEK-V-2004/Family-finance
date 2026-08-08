const prisma = require("../../../lib/prisma");
const { requireAuth } = require("../../../lib/auth");
const { ok, fail } = require("../../../lib/response");
const { totalInstallments, periodRate, calculateInstallment, toLoanResponse } = require("../../../lib/loanMath");

export async function GET(request) {
  const auth = requireAuth(request);
  if (auth instanceof Response) return auth;
  const { searchParams } = new URL(request.url);
  const familyId = searchParams.get("familyId");

  const loans = await prisma.loan.findMany({
    where: familyId ? { familyId: Number(familyId) } : {},
    orderBy: { createdAt: "desc" },
  });

  return ok(loans.map(toLoanResponse));
}

export async function POST(request) {
  const auth = requireAuth(request);
  if (auth instanceof Response) return auth;

  const body = await request.json();
  const {
    loanType, description, principalAmount, interestRatePercent,
    repaymentFrequency, tenureMonths, startDate, familyId, familyMemberId, familyMemberName,
  } = body;

  if (!loanType || !loanType.trim()) return fail("loanType is required", 400);
  if (!principalAmount || Number(principalAmount) <= 0) return fail("principalAmount must be greater than 0", 400);
  if (interestRatePercent === undefined || Number(interestRatePercent) < 0) return fail("interestRatePercent cannot be negative", 400);
  if (!["WEEKLY", "MONTHLY"].includes(repaymentFrequency)) return fail("repaymentFrequency must be WEEKLY or MONTHLY", 400);
  if (!tenureMonths || Number(tenureMonths) < 1) return fail("tenureMonths must be at least 1", 400);
  if (!familyId) return fail("familyId is required", 400);

  const principal = Number(principalAmount);
  const rate = Number(interestRatePercent);
  const tenure = Number(tenureMonths);
  const start = startDate ? new Date(startDate) : new Date();

  const n = totalInstallments(tenure, repaymentFrequency);
  const r = periodRate(rate, repaymentFrequency);
  const installmentAmount = calculateInstallment(principal, rate, tenure, repaymentFrequency);

  const loan = await prisma.loan.create({
    data: {
      loanType,
      description: description || null,
      principalAmount: principal,
      interestRatePercent: rate,
      repaymentFrequency,
      outstandingPrincipal: principal,
      tenureMonths: tenure,
      totalInstallments: n,
      installmentAmount,
      installmentsPaid: 0,
      totalInterestPaid: 0,
      status: "ACTIVE",
      startDate: start,
      lastAccrualDate: start,
      familyId: Number(familyId),
      familyMemberId: familyMemberId ? Number(familyMemberId) : null,
      familyMemberName: familyMemberName || null,
    },
  });

  return ok(toLoanResponse(loan), "Loan recorded", 201);
}

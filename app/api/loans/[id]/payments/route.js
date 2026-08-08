const prisma = require("../../../../../lib/prisma");
const { requireAuth } = require("../../../../../lib/auth");
const { ok, fail } = require("../../../../../lib/response");
const { periodRate, toLoanResponse, round2 } = require("../../../../../lib/loanMath");

export async function GET(request, { params }) {
  const auth = requireAuth(request);
  if (auth instanceof Response) return auth;

  const loan = await prisma.loan.findUnique({ where: { id: Number(params.id) } });
  if (!loan) return fail(`Loan not found: ${params.id}`, 404);

  const payments = await prisma.loanPayment.findMany({
    where: { loanId: Number(params.id) },
    orderBy: { paidAt: "desc" },
  });

  return ok(payments);
}

/**
 * Records a payment: splits it between accrued interest (schedule-based,
 * not calendar-based - see lib/loanMath.js) and principal, updates the
 * running outstanding balance, and auto-closes the loan once it's paid
 * off. Same mechanics as the old finance-service's LoanService.
 */
export async function POST(request, { params }) {
  const auth = requireAuth(request);
  if (auth instanceof Response) return auth;

  const body = await request.json();
  const amount = Number(body.amount);
  if (!amount || amount <= 0) return fail("amount must be greater than 0", 400);

  const loan = await prisma.loan.findUnique({ where: { id: Number(params.id) } });
  if (!loan) return fail(`Loan not found: ${params.id}`, 404);
  if (loan.status === "CLOSED") return fail("This loan is already closed - nothing left to pay.", 400);

  const r = periodRate(loan.interestRatePercent, loan.repaymentFrequency);
  const interestDue = round2(loan.outstandingPrincipal * r);

  let interestPortion = Math.min(amount, interestDue);
  let principalPortion = amount - interestPortion;
  let paymentAmount = amount;

  // Don't let principal go below zero - cap it, closing the loan cleanly
  // instead of leaving a negative balance on a final larger payment.
  if (principalPortion > loan.outstandingPrincipal) {
    principalPortion = loan.outstandingPrincipal;
    paymentAmount = interestPortion + principalPortion;
  }

  const newOutstanding = round2(loan.outstandingPrincipal - principalPortion);
  const isNowClosed = newOutstanding <= 0.01;

  const updated = await prisma.$transaction(async (tx) => {
    const updatedLoan = await tx.loan.update({
      where: { id: loan.id },
      data: {
        outstandingPrincipal: isNowClosed ? 0 : newOutstanding,
        totalInterestPaid: round2(loan.totalInterestPaid + interestPortion),
        installmentsPaid: loan.installmentsPaid + 1,
        lastAccrualDate: new Date(),
        status: isNowClosed ? "CLOSED" : "ACTIVE",
      },
    });

    await tx.loanPayment.create({
      data: {
        loanId: loan.id,
        amount: paymentAmount,
        principalPortion,
        interestPortion,
        outstandingAfter: updatedLoan.outstandingPrincipal,
      },
    });

    return updatedLoan;
  });

  return ok(toLoanResponse(updated), "Payment recorded");
}

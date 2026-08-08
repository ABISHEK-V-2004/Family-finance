// Same reducing-balance EMI math as the old finance-service's LoanService:
// installment = P * r * (1+r)^n / ((1+r)^n - 1), where r is the interest
// rate FOR ONE PERIOD (derived from the annual rate) and n is the total
// number of installments over the tenure. Each payment's interest portion
// is calculated from the schedule (outstanding x period rate), not from
// elapsed calendar time - correct from the very first payment.

function totalInstallments(tenureMonths, frequency) {
  if (frequency === "MONTHLY") return tenureMonths;
  return Math.round(tenureMonths * (52 / 12));
}

function periodRate(annualRatePercent, frequency) {
  const periodsPerYear = frequency === "MONTHLY" ? 12 : 52;
  return annualRatePercent / 100 / periodsPerYear;
}

function calculateInstallment(principal, annualRatePercent, tenureMonths, frequency) {
  const n = totalInstallments(tenureMonths, frequency);
  const r = periodRate(annualRatePercent, frequency);

  if (!principal || !n || n <= 0) return 0;
  if (r === 0) return round2(principal / n);

  const compounded = Math.pow(1 + r, n);
  return round2((principal * r * compounded) / (compounded - 1));
}

function nextDueDate(lastAccrualDate, frequency) {
  const d = new Date(lastAccrualDate);
  if (frequency === "WEEKLY") {
    d.setDate(d.getDate() + 7);
  } else {
    d.setMonth(d.getMonth() + 1);
  }
  return d;
}

function round2(value) {
  return Math.round(value * 100) / 100;
}

/**
 * Shapes a raw Prisma Loan row into the response shape the frontend
 * expects, computing the as-of-now fields (interest due this
 * installment, next due date, % paid off) the same way for every route
 * that returns a loan (list, get, create, pay).
 */
function toLoanResponse(loan) {
  const isClosed = loan.status === "CLOSED";
  const percentPaidOff = loan.principalAmount === 0
    ? 0
    : round2((1 - loan.outstandingPrincipal / loan.principalAmount) * 100);

  let interestDueThisInstallment = 0;
  let dueDate = null;
  if (!isClosed) {
    const r = periodRate(loan.interestRatePercent, loan.repaymentFrequency);
    interestDueThisInstallment = round2(loan.outstandingPrincipal * r);
    dueDate = nextDueDate(loan.lastAccrualDate, loan.repaymentFrequency);
  }

  return {
    id: loan.id,
    loanType: loan.loanType,
    description: loan.description,
    principalAmount: loan.principalAmount,
    interestRatePercent: loan.interestRatePercent,
    repaymentFrequency: loan.repaymentFrequency,
    outstandingPrincipal: loan.outstandingPrincipal,
    totalInterestPaid: loan.totalInterestPaid,
    status: loan.status,
    startDate: loan.startDate,
    familyId: loan.familyId,
    familyMemberId: loan.familyMemberId,
    familyMemberName: loan.familyMemberName,
    createdAt: loan.createdAt,
    tenureMonths: loan.tenureMonths,
    totalInstallments: loan.totalInstallments,
    installmentAmount: loan.installmentAmount,
    installmentsPaid: loan.installmentsPaid,
    remainingInstallments: Math.max(0, loan.totalInstallments - loan.installmentsPaid),
    interestDueThisInstallment,
    nextDueDate: dueDate,
    percentPaidOff,
  };
}

module.exports = { totalInstallments, periodRate, calculateInstallment, nextDueDate, round2, toLoanResponse };

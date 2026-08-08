// Mirrors finance-service's LoanService amortization math exactly, so the
// loan creation form can show a live "you'll pay ₹X per week" preview
// before submitting - no server round trip needed for the preview.

export function totalInstallments(tenureMonths, frequency) {
  if (frequency === "MONTHLY") return tenureMonths;
  return Math.round(tenureMonths * (52 / 12));
}

export function periodRate(annualRatePercent, frequency) {
  const periodsPerYear = frequency === "MONTHLY" ? 12 : 52;
  return annualRatePercent / 100 / periodsPerYear;
}

export function calculateInstallment(principal, annualRatePercent, tenureMonths, frequency) {
  const n = totalInstallments(tenureMonths, frequency);
  const r = periodRate(annualRatePercent, frequency);

  if (!principal || !n || n <= 0) return 0;
  if (r === 0) return principal / n;

  const compounded = Math.pow(1 + r, n);
  return (principal * r * compounded) / (compounded - 1);
}

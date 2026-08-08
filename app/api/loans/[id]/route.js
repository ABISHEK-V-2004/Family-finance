const prisma = require("../../../../lib/prisma");
const { requireAuth } = require("../../../../lib/auth");
const { ok, fail } = require("../../../../lib/response");
const { toLoanResponse } = require("../../../../lib/loanMath");

export async function GET(request, { params }) {
  const auth = requireAuth(request);
  if (auth instanceof Response) return auth;

  const loan = await prisma.loan.findUnique({ where: { id: Number(params.id) } });
  if (!loan) return fail(`Loan not found: ${params.id}`, 404);

  return ok(toLoanResponse(loan));
}

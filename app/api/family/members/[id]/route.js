const prisma = require("../../../../../lib/prisma");
const { requireAuth } = require("../../../../../lib/auth");
const { ok, fail } = require("../../../../../lib/response");

export async function GET(request, { params }) {
  const auth = requireAuth(request);
  if (auth instanceof Response) return auth;

  const member = await prisma.familyMember.findUnique({ where: { id: Number(params.id) } });
  if (!member) return fail(`Family member not found: ${params.id}`, 404);
  return ok(member);
}

export async function PUT(request, { params }) {
  const auth = requireAuth(request);
  if (auth instanceof Response) return auth;

  const body = await request.json();
  const { fullName, relationship, age, familyId } = body;

  const existing = await prisma.familyMember.findUnique({ where: { id: Number(params.id) } });
  if (!existing) return fail(`Family member not found: ${params.id}`, 404);

  const member = await prisma.familyMember.update({
    where: { id: Number(params.id) },
    data: {
      fullName: fullName ?? existing.fullName,
      relationship: relationship ?? existing.relationship,
      age: age ?? existing.age,
      familyId: familyId ? Number(familyId) : existing.familyId,
    },
  });

  return ok(member, "Family member updated");
}

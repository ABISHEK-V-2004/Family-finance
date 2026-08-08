const prisma = require("../../../../lib/prisma");
const { requireAuth } = require("../../../../lib/auth");
const { ok, fail } = require("../../../../lib/response");

export async function GET(request) {
  const auth = requireAuth(request);
  if (auth instanceof Response) return auth;

  const members = await prisma.familyMember.findMany({ orderBy: { createdAt: "asc" } });
  return ok(members);
}

export async function POST(request) {
  const auth = requireAuth(request);
  if (auth instanceof Response) return auth;

  const body = await request.json();
  const { fullName, relationship, age, familyId } = body;

  if (!fullName || !fullName.trim()) return fail("Full name is required", 400);
  if (!relationship || !relationship.trim()) return fail("Relationship is required", 400);
  if (!familyId) return fail("familyId is required", 400);

  const member = await prisma.familyMember.create({
    data: {
      fullName,
      relationship,
      age: age ?? null,
      familyId: Number(familyId),
      createdByUserId: auth.userId,
    },
  });

  return ok(member, "Family member added", 201);
}

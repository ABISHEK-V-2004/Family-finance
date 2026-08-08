const bcrypt = require("bcryptjs");
const prisma = require("../../../../lib/prisma");
const { signToken } = require("../../../../lib/auth");
const { ok, fail } = require("../../../../lib/response");

export async function POST(request) {
  const body = await request.json();
  const { email, password } = body;

  if (!email || !password) return fail("Email and password are required", 400);

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return fail("Invalid email or password", 401);

  const matches = await bcrypt.compare(password, user.password);
  if (!matches) return fail("Invalid email or password", 401);

  const token = signToken(user);
  return ok({ token, email: user.email, name: user.name, role: user.role }, "Login successful");
}

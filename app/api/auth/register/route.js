const bcrypt = require("bcryptjs");
const prisma = require("../../../../lib/prisma");
const { signToken } = require("../../../../lib/auth");
const { ok, fail } = require("../../../../lib/response");

export async function POST(request) {
  const body = await request.json();
  const { name, email, password } = body;

  if (!name || !name.trim()) return fail("Name is required", 400);
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) return fail("Email must be valid", 400);
  if (!password || password.length < 6) return fail("Password must be at least 6 characters", 400);

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return fail("Email is already registered", 400);

  const hashed = await bcrypt.hash(password, 10);
  // Always MEMBER - there is no way to register as ADMIN. The single
  // admin account only ever comes from prisma/seed.js.
  const user = await prisma.user.create({
    data: { name, email, password: hashed, role: "MEMBER" },
  });

  const token = signToken(user);
  return ok({ token, email: user.email, name: user.name, role: user.role }, "User registered successfully", 201);
}

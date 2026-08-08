// Prisma client singleton - reused across hot reloads in dev and across
// serverless invocations on Vercel (avoids exhausting the DB connection
// pool by creating a new client on every request).
const { PrismaClient } = require("@prisma/client");

const globalForPrisma = globalThis;

const prisma = globalForPrisma.prisma || new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

module.exports = prisma;

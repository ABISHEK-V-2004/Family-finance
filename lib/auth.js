const jwt = require("jsonwebtoken");
const { fail } = require("./response");

const JWT_SECRET = process.env.JWT_SECRET || "dev-only-secret-change-this-in-production";
const JWT_EXPIRES_IN = "1h";

function signToken(user) {
  return jwt.sign(
    { sub: user.email, userId: user.id, role: user.role },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

/**
 * Verifies the Bearer token on an incoming request.
 * Returns { userId, email, role } on success, or null if missing/invalid.
 */
function getAuthUser(request) {
  const header = request.headers.get("authorization");
  if (!header || !header.startsWith("Bearer ")) return null;

  const token = header.substring(7);
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    return { userId: payload.userId, email: payload.sub, role: payload.role };
  } catch {
    return null;
  }
}

/**
 * Call at the top of any protected route handler:
 *   const auth = requireAuth(request);
 *   if (auth instanceof Response) return auth;
 * Returns the auth user object on success, or a 401 Response to return
 * directly if the caller isn't authenticated.
 */
function requireAuth(request) {
  const user = getAuthUser(request);
  if (!user) return fail("Missing or invalid Authorization header", 401);
  return user;
}

module.exports = { signToken, getAuthUser, requireAuth, JWT_SECRET };

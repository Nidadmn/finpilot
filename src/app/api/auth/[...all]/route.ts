import { getAuth } from "@/server/auth";

/** Better Auth's endpoints: sign up, sign in, sign out, session. */
async function handle(request: Request) {
  const auth = await getAuth();
  return auth.handler(request);
}

export { handle as GET, handle as POST };

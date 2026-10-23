import { serverAuth } from "./server";

/** Who is calling a route, as checked against their session. */
export interface Learner {
  id: string;
}

/**
 * Wraps a route handler so it only runs for a signed-in learner; anyone else
 * gets 401. Each /api route checks for itself, whatever the proxy did.
 */
export function forLearner<Context>(
  handler: (request: Request, learner: Learner, context: Context) => Promise<Response> | Response,
) {
  return async (request: Request, context: Context): Promise<Response> => {
    const id = await (await serverAuth()).currentUserId().catch(() => null);
    if (!id) return Response.json({ message: "You were signed out. Log in again." }, { status: 401 });
    return handler(request, { id }, context);
  };
}

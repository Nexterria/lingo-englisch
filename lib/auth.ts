/**
 * Single-user mode: the app runs locally (e.g. in GitHub Codespaces) for one
 * learner, so there is no login. Every request belongs to this local user.
 */
export const LOCAL_USER_ID = "local-user";

const LOCAL_USER_NAME = process.env.LOCAL_USER_NAME || "زبان‌آموز";

export const auth = async () => ({ userId: LOCAL_USER_ID as string | null });

export const currentUser = async () => ({
  id: LOCAL_USER_ID,
  firstName: LOCAL_USER_NAME,
  imageUrl: "/mascot.svg",
});

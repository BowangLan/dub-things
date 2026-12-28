import { currentUser } from "@clerk/nextjs/server";
import type { Identity } from "@/lib/db/dashboard";

export async function dashboardUser(): Promise<Identity | null> {
  const user = await currentUser();
  const primary = user?.primaryEmailAddress;
  if (!user?.id || primary?.verification?.status !== "verified") return null;
  const email = primary.emailAddress.trim().toLowerCase();
  if (
    !email ||
    (email.includes("+clerk_test@") &&
      (process.env.NODE_ENV !== "development" ||
        !process.env.CLERK_SECRET_KEY?.startsWith("sk_test_")))
  )
    return null;
  return {
    id: user.id,
    email,
    name: user.fullName || user.username || email.split("@")[0],
  };
}

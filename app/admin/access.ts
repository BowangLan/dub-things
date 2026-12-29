import { currentUser } from "@/lib/current-user";
import { isAdmin } from "@/lib/admin";

export async function adminAccess() {
  const user = await currentUser();
  const primary = user?.primaryEmailAddress;
  return user &&
    isAdmin(primary?.emailAddress, primary?.verification?.status === "verified")
    ? user.id
    : null;
}

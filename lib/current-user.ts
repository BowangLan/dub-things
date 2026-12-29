import { auth, clerkClient } from "@clerk/tanstack-react-start/server";

export async function currentUser() {
  const { userId } = await auth();
  return userId ? clerkClient().users.getUser(userId) : null;
}

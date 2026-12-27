export function isAdmin(
  email: string | undefined,
  verified: boolean,
  list = process.env.ADMIN_EMAILS,
  testInstance = process.env.CLERK_SECRET_KEY?.startsWith("sk_test_"),
) {
  const address = email?.trim().toLowerCase();
  if (
    !verified ||
    !address ||
    (address.includes("+clerk_test@") && !testInstance)
  )
    return false;
  return !!list
    ?.split(",")
    .some((item) => item.trim().toLowerCase() === address);
}

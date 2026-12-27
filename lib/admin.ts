export function isAdmin(
  email: string | undefined,
  verified: boolean,
  list = process.env.ADMIN_EMAILS,
  testInstance = process.env.CLERK_SECRET_KEY?.startsWith("sk_test_"),
  environment = process.env.NODE_ENV,
) {
  const address = email?.trim().toLowerCase();
  if (
    !verified ||
    !address ||
    (address.includes("+clerk_test@") &&
      (!testInstance || environment !== "development"))
  )
    return false;
  return !!list
    ?.split(",")
    .some((item) => item.trim().toLowerCase() === address);
}

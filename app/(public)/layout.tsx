import { PublicBackdrop } from "./_components/public-backdrop";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <PublicBackdrop />
      <main>{children}</main>
    </>
  );
}

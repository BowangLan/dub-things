import { createFileRoute, Outlet } from "@tanstack/react-router";
import { PublicBackdrop } from "../public/components/public-backdrop";

export const Route = createFileRoute("/_public")({
  component: () => (
    <>
      <PublicBackdrop />
      <main>
        <Outlet />
      </main>
    </>
  ),
});

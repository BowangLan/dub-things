import { createFileRoute, Outlet } from "@tanstack/react-router";
import { ProjectLikes } from "@/components/projects/project-likes";
import { PublicBackdrop } from "../public/components/public-backdrop";

export const Route = createFileRoute("/_public")({
  component: () => (
    <>
      <PublicBackdrop />
      <main>
        <ProjectLikes>
          <Outlet />
        </ProjectLikes>
      </main>
    </>
  ),
});

import { ExternalLink } from "@/components/shared/navigation/external-link";
import { connection } from "next/server";
import { source } from "@/lib/site";
import { projectCounts } from "@/lib/services/projects";
export const metadata = { title: "About" };
export default async function Page() {
  await connection();
  const { total, extra } = await projectCounts();
  return (
    <div className="content">
      <h1>About dub-things</h1>
      <p>
        dub-things is an independent directory of software built by and for
        University of Washington students. It covers Seattle, Bothell, Tacoma,
        and projects shared across campuses.
      </p>
      <h2>What’s Included?</h2>
      <p>
        The 2026 collection includes {total} projects, from course prototypes to
        published apps. {extra} are related projects, earlier work, or entries
        with uncertain dates. Project pages show the source of each date. A
        repository creation date may be different from a launch date.
      </p>
      <p>
        Featured follows the original collection order. Stars, activity, and
        availability reflect the source data at collection time. The directory
        does not verify enrollment or endorse the projects.
      </p>
      <h2>Credits And Corrections</h2>
      <p>
        Builder names and handles follow the supplied public credits. Team links
        are listed together when individual ownership is unclear. To suggest a
        change or request removal, please share only public information.
      </p>
      <p>
        <ExternalLink href={source + "/issues/new"}>
          Open An Issue On GitHub
        </ExternalLink>
      </p>
    </div>
  );
}

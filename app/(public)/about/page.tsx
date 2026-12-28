import { ExternalLink } from "@/components/shared/navigation/external-link";
import { connection } from "next/server";
import { source } from "@/lib/site";
import { projectCounts } from "@/lib/services/projects";
const paragraph = "mt-2.5 leading-[1.7] text-prose";

export const metadata = { title: "About" };
export default async function Page() {
  await connection();
  const { total, extra } = await projectCounts();
  return (
    <div className="m-auto min-h-[80vh] w-[min(90%,820px)] py-13">
      <h1 className="text-[clamp(30px,4vw,40px)]">About Dub Things</h1>
      <p className={paragraph}>
        Dub Things is an independent directory of software built by and for
        University of Washington students. It covers Seattle, Bothell, Tacoma,
        and projects shared across campuses.
      </p>
      <h2 className="mt-8 mb-2.5">What’s Included?</h2>
      <p className={paragraph}>
        The 2026 collection includes {total} projects, from course prototypes to
        published apps. {extra} are related projects, earlier work, or entries
        with uncertain dates. Project pages show the source of each date. A
        repository creation date may be different from a launch date.
      </p>
      <p className={paragraph}>
        We feature projects in the original collection order and sort recent
        projects by the dates shown on their pages. Recently Updated uses the
        latest commit on the default branch of any linked GitHub repository.
        Commit dates and star counts reflect the last successful GitHub sync.
        The directory does not verify enrollment or endorse the projects.
      </p>
      <h2 className="mt-8 mb-2.5">Credits And Corrections</h2>
      <p className={paragraph}>
        Builder names and handles follow the supplied public credits. Team links
        are listed together when individual ownership is unclear. To suggest a
        change or request removal, please share only public information.
      </p>
      <p className={paragraph}>
        <ExternalLink
          className="font-medium text-primary hover:underline"
          href={source + "/issues/new"}
        >
          Open An Issue On GitHub
        </ExternalLink>
      </p>
    </div>
  );
}

import { Link } from "@/components/shared/navigation/link";

export const metadata = { title: "About" };

export default function Page() {
  return (
    <article className="m-auto w-[min(90%,820px)] py-13 [&_h2]:mt-8 [&_p]:mt-2.5 [&_p]:leading-[1.7] [&_p]:text-prose">
      <h1 className="text-[clamp(30px,4vw,40px)]">About Dub Things</h1>
      <p>
        Dub Things is an independent directory of software built by and for
        University of Washington students across Seattle, Bothell, and Tacoma.
      </p>
      <p>
        Our goal is to make student-built software easier to discover, celebrate
        the people behind it, and inspire more students to build.
      </p>
      <p>
        Dub Things is a community project and is not affiliated with, sponsored
        by, or endorsed by the University of Washington.
      </p>

      <h2>What’s Included?</h2>
      <p>
        The 2026 collection includes 150+ projects, ranging from course
        prototypes to published apps.
      </p>
      <p>
        We find projects through public sources and community submissions. We
        sometimes list projects without first contacting their creators. A
        listing doesn’t imply that the creators participate in or endorse Dub
        Things.
      </p>

      <h2>How It Works</h2>
      <p>
        Each project page shows where its date comes from. A repository’s
        creation date may differ from the project’s launch date.
      </p>
      <p>
        The Featured sort in the directory follows the original collection
        order. The homepage features a daily selection. Featured placement
        doesn’t imply a quality ranking or endorsement.
      </p>
      <p>
        Recent Projects lists projects by their displayed dates, newest first.
        Recently Updated uses the latest commit across the default branches of a
        project’s linked GitHub repositories. Commit dates and star counts
        reflect the last successful GitHub sync.
      </p>

      <h2>Accuracy And Safety</h2>
      <p>
        We make reasonable efforts to keep listings accurate, but we can’t
        guarantee that project descriptions, credits, university affiliations,
        or other details are complete or correct.
      </p>
      <p>
        Creators operate their projects independently. We don’t audit their
        security, privacy practices, functionality, or availability. Please use
        caution when sharing personal information or university credentials with
        third-party applications.
      </p>

      <h2>Ownership And Credits</h2>
      <p>
        Projects, trademarks, logos, screenshots, and other third-party
        materials belong to their respective owners. We include them to help
        people identify and discover projects.
      </p>
      <p>
        We credit builders by name or handle using publicly available
        information. When individual contributions are unclear, we list team
        links together.
      </p>
      <p>
        If you’re a project creator or rights holder, find your listing in the{" "}
        <Link
          className="font-medium text-primary hover:underline"
          href="/projects"
        >
          Project Directory
        </Link>
        . Unclaimed listings have two options at the bottom of the project page.
      </p>
      <ul className="mt-2.5 list-disc space-y-2 pl-5 leading-[1.7] text-prose">
        <li>
          Choose <strong>Claim Project</strong> to provide proof of ownership.
          Once we approve your claim, your team can edit the listing.
        </li>
        <li>
          Choose <strong>Request Removal</strong> to ask us to take down the
          listing. If approved, we’ll email you a code. The listing stays public
          until you use the code.
        </li>
      </ul>
    </article>
  );
}

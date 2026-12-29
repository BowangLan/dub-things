import { createFileRoute } from "@tanstack/react-router";
import { Link } from "@/components/shared/navigation/link";
import { submitProjectUrl } from "@/lib/site";

export const Route = createFileRoute("/_public/about")({
  head: () => ({ meta: [{ title: "About · Dub Things" }] }),
  component: Page,
});

function Page() {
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

      <h2>How We Find Projects</h2>
      <p>
        Dub Things currently lists 150+ projects, ranging from course prototypes
        and hackathon experiments to published apps.
      </p>
      <p>
        We find projects through a combination of manual research and
        AI-assisted searches across public sources such as Reddit, Devpost,
        GitHub, personal portfolios, and university websites. We also welcome
        community submissions.
      </p>
      <p>
        <Link
          className="font-medium text-primary hover:underline"
          href={submitProjectUrl}
        >
          Submit Project
        </Link>
      </p>
      <p>
        We use publicly available information to credit builders by name or
        handle. When individual contributions are unclear, we list team links
        together.
      </p>
      <p>
        Some projects may be listed without prior contact with their creators.
        Inclusion does not imply that their creators participate in or endorse
        Dub Things.
      </p>

      <h2>For Creators And Rights Holders</h2>
      <p>
        If your project is already listed, open its page in the{" "}
        <Link
          className="font-medium text-primary hover:underline"
          href="/projects"
        >
          Project Directory
        </Link>
        . At the bottom of an unclaimed listing, you’ll find two options.
      </p>
      <ul className="mt-2.5 list-disc space-y-2 pl-5 leading-[1.7] text-prose">
        <li>
          <strong>Request Removal</strong> — No account is required. If your
          request is approved, we’ll email you a removal code. Your listing
          remains public until you use the code.
        </li>
        <li>
          <strong>Claim Project</strong> — Sign in and provide proof of
          ownership. Once approved, any member of your team can edit the listing
          and its credits. Directory administrators manage linked builder
          profiles.
        </li>
      </ul>
      <p>
        All projects, trademarks, logos, screenshots, and other third-party
        materials belong to their respective owners. Their inclusion is for
        identification and discovery purposes.
      </p>

      <h2>Accuracy And Safety</h2>
      <p>
        Projects are independently operated by their creators. We do not audit
        their security, privacy practices, functionality, or availability.
      </p>
      <p>
        Please exercise caution when sharing personal information and never
        enter your UW password directly into a third-party application.
      </p>
      <p>
        We make reasonable efforts to keep listings accurate, but cannot
        guarantee the completeness or accuracy of project descriptions,
        authorship, university affiliations, or other information.
      </p>
    </article>
  );
}

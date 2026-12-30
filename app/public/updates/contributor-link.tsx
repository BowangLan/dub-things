import { builderUrl } from "@/lib/seo";
import type { ReactNode } from "react";
import { Link } from "@/components/shared/navigation/link";
import { ExternalLink } from "@/components/shared/navigation/external-link";

export function ContributorLink({
  personId,
  login,
  children,
  className,
}: {
  personId: string | null;
  login: string;
  children: ReactNode;
  className: string;
}) {
  return personId ? (
    <Link className={className} href={builderUrl(personId)}>
      {children}
    </Link>
  ) : (
    <ExternalLink className={className} href={"https://github.com/" + login}>
      {children}
    </ExternalLink>
  );
}

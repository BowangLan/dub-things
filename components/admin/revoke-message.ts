import { revokePath } from "@/lib/revoke-path";
import { homeUrl } from "@/lib/seo";

export function revokeMessage(
  id: string,
  project: string,
  code: string,
  source: "editor" | "approval",
) {
  const url = new URL(revokePath(id), homeUrl).href;
  const intro =
    source === "approval"
      ? `Your request to remove ${project} was approved. To finish removing the listing`
      : `To remove ${project} from Dub Things`;
  return `Hi,

${intro}, open the link below and enter the revoke code ${code}.

${url}

Select “Take Down Project” to hide the listing. You don’t need to sign in. Please keep this one-time code private.

Thanks,
Dub Things`;
}

import { directoryTitle } from "@/lib/seo";
import { shareImage } from "./share-image";

export { size } from "./share-image";
export const alt = "dub-things · UW Student Projects";
export const contentType = "image/png";

export default function Image() {
  return shareImage(directoryTitle, "Seattle · Bothell · Tacoma");
}

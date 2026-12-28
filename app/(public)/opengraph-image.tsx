import { directoryTitle } from "@/lib/seo";
import { shareImage } from "./share-image";

export { size } from "./share-image";
export const alt = "Dub Things · UW Student Projects";
export const contentType = "image/png";

export default function Image() {
  return shareImage(directoryTitle, "Seattle · Bothell · Tacoma");
}

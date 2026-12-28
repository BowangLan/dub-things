import { shareImage } from "../share-image";

export { size } from "../share-image";
export const alt = "Project Directory · Dub Things";
export const contentType = "image/png";

export default function Image() {
  return shareImage("Project Directory", "UW Student Projects");
}

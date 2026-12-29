import { adminAccess } from "@/app/admin/access";

export async function GET() {
  return Response.json(await adminAccess(), {
    headers: { "Cache-Control": "private, no-store" },
  });
}

import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { revalidatePath } from "next/cache";
import { authorize } from "@/lib/mcp-auth";
import { directoryServer } from "@/lib/mcp";

export async function POST(request: Request) {
  const denied = await authorize(request);
  if (denied) return denied;
  const server = directoryServer(() => revalidatePath("/", "layout"));
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  await server.connect(transport);
  try {
    return await transport.handleRequest(request);
  } finally {
    await server.close();
  }
}

export async function GET(request: Request) {
  return (
    (await authorize(request)) ??
    new Response(null, { status: 405, headers: { Allow: "POST" } })
  );
}

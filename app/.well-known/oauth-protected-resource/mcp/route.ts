import { metadata } from "@/lib/mcp-auth";

export function GET() {
  const config = metadata();
  return config
    ? Response.json(config, { headers: { "Access-Control-Allow-Origin": "*" } })
    : new Response(null, { status: 503 });
}

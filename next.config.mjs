const config = {
  async headers() {
    return [
      {
        source: "/admin/:path*",
        headers: [
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
    ];
  },
  devIndicators: false,
  outputFileTracingIncludes: { "/*": ["./data/projects.sqlite"] },
  serverExternalPackages: ["drizzle-orm"],
};
export default config;

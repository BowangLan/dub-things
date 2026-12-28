const config = {
  allowedDevOrigins: process.env.DUB_DEV_HOST ? [process.env.DUB_DEV_HOST] : [],
  async redirects() {
    // Keep bookmarked searches and filtered directory views working.
    return ["q", "category", "campus", "platform", "sort", "view", "page"].map(
      (key) => ({
        source: "/",
        has: [{ type: "query", key }],
        destination: "/projects",
        permanent: true,
      }),
    );
  },
  async headers() {
    return [
      {
        source: "/:area(admin|dashboard)/:path*",
        headers: [
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
    ];
  },
  devIndicators: false,
  serverExternalPackages: ["drizzle-orm"],
};
export default config;

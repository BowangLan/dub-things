const config = {
  allowedDevOrigins: process.env.DUB_DEV_HOST ? [process.env.DUB_DEV_HOST] : [],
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

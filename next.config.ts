import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Stops Next.js from adding its own AGENTS.md file to the project.
  agentRules: false,
  experimental: {
    // A CV file can have up to 4 MB. Without this line the limit is 1 MB.
    serverActions: { bodySizeLimit: "4.5mb" },
    agentUpgrade: false,
    // An old cache on disk can crash the dev server after files change
    // (vercel/next.js issue 103265). Without it, the first start is a bit slower.
    turbopackFileSystemCacheForDev: false,
  },
  // Files that the app reads while it runs. Vercel only takes along what it knows about.
  outputFileTracingIncludes: {
    "/**": ["./drizzle/**/*", "./assets/fonts/*"],
  },
  // Your own data and settings never belong in the packed app.
  outputFileTracingExcludes: {
    "/**": ["./data/**/*", "./.env*", "./tests/**/*", "./private/**/*"],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // No other website can show this app inside its own page.
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // This is a private app, so search engines should leave it out.
          { key: "X-Robots-Tag", value: "noindex" },
        ],
      },
    ];
  },
  // Keeps the text of your CV out of the terminal.
  logging: { serverFunctions: false },
  // PGlite loads its own files, so Next.js should not bundle it.
  serverExternalPackages: ["@electric-sql/pglite"],
  turbopack: {
    rules: {
      // Lets Next.js understand Tailwind CSS.
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

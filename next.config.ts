import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Stops Next.js from adding its own AGENTS.md file to the project.
  agentRules: false,
  experimental: { agentUpgrade: false },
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

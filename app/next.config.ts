import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // `next dev` otherwise writes app/AGENTS.md and app/CLAUDE.md on every run;
  // they are not part of this homework and kept reappearing in `git status`.
  agentRules: false,
};

export default nextConfig;

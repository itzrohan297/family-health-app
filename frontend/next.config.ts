import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/family-members",
        destination: "/dashboard/members",
      },
      {
        source: "/family-members/:id",
        destination: "/dashboard/:id",
      },
      {
        source: "/medical-reports",
        destination: "/dashboard/documents",
      },
      {
        source: "/medical-reports/upload",
        destination: "/dashboard/documents/upload",
      },
      {
        source: "/medical-reports/:id",
        destination: "/dashboard/documents/:id",
      },
      {
        source: "/medicines",
        destination: "/dashboard/medicines",
      },
      {
        source: "/health-metrics",
        destination: "/dashboard/metrics",
      },
      {
        source: "/timeline",
        destination: "/dashboard/timeline",
      },
      {
        source: "/ai-assistant",
        destination: "/dashboard/assistant",
      },
      {
        source: "/emergency-card",
        destination: "/dashboard/emergency",
      },
      {
        source: "/settings",
        destination: "/dashboard/settings",
      },
      {
        source: "/notifications",
        destination: "/dashboard/notifications",
      },
      {
        source: "/profile",
        destination: "/dashboard/profile",
      },
    ];
  },
};

export default nextConfig;

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Each tool is its own route; the home page opens the picture of the day.
  // Temporary, so the default tool can change without browsers caching it.
  async redirects() {
    return [{ source: "/", destination: "/apod", permanent: false }];
  },
  cacheLife: {
    // OpenWeatherMap refreshes its own data roughly every ten minutes, and the
    // free plan is metered — twice over, since the tab calls two endpoints:
    // revalidating faster would only spend calls.
    weather: {
      stale: 60 * 5,
      revalidate: 60 * 10,
      expire: 60 * 60,
    },
  },
};

export default nextConfig;

"use server";

import { cacheLife } from "next/cache";
import { type ApodResult, getApod } from "@/lib/apod";

async function getCachedApod(): Promise<ApodResult> {
  "use cache";

  const result = await getApod();

  // A failure is kept only briefly, so the tab recovers as soon as NASA does
  // instead of serving the error for the rest of the hour.
  if (result.status === "ok") {
    cacheLife("hours");
  } else {
    cacheLife("minutes");
  }

  return result;
}

/**
 * Server Action: fetch NASA's picture of the day.
 *
 * The picture changes once a day, around 05:00 UTC, so the result is cached
 * for an hour: every visitor shares the same handful of calls to the NASA API,
 * whose key stays on the server.
 */
export async function fetchApod(): Promise<ApodResult> {
  return getCachedApod();
}

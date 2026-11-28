/** NASA's Astronomy Picture of the Day (APOD), fetched from api.nasa.gov. */

export type ApodMediaType = "image" | "video" | "other";

export interface ApodPicture {
  /** Day the picture was published, as `YYYY-MM-DD` */
  date: string;
  title: string;
  explanation: string;
  /** Photographer or copyright holder, absent when the image is public domain */
  copyright: string | null;
  mediaType: ApodMediaType;
  /** Still to display: the picture itself, or the thumbnail of a video */
  imageUrl: string | null;
  /**
   * Video file to play in place, on the days when NASA serves the video as a
   * plain file (`.mp4`) rather than as an embedded player
   */
  videoUrl: string | null;
  /** Full resolution version, when NASA publishes one */
  hdImageUrl: string | null;
  /** What the picture links to: the image itself, or the video to watch */
  sourceUrl: string;
  /** The apod.nasa.gov page of that day, with its original caption */
  pageUrl: string;
}

/** Shape returned by the APOD endpoint; every field but `date` is optional. */
interface ApodResponse {
  date?: string;
  title?: string;
  explanation?: string;
  copyright?: string;
  media_type?: string;
  url?: string;
  hdurl?: string;
  thumbnail_url?: string;
}

const APOD_ENDPOINT = "https://api.nasa.gov/planetary/apod";

/**
 * How long a fetch is given before the tab falls back to its error state. The
 * NASA API is occasionally slow to answer a cold request, hence the margin.
 */
const TIMEOUT_MS = 15_000;

/**
 * Extensions apod.nasa.gov serves as a plain file, which a `<video>` element
 * can play on its own. Anything else (a YouTube or Vimeo URL) is an embedded
 * player, only linkable.
 */
const PLAYABLE_VIDEO_EXTENSIONS = [".mp4", ".webm", ".ogv"];

function toMediaType(value: string | undefined): ApodMediaType {
  if (value === "image") return "image";
  if (value === "video") return "video";
  return "other";
}

/**
 * A missing field comes back from the API either omitted or as an empty
 * string — `thumbnail_url` is empty on the days when the video is a file —
 * and both have to end up as `null` rather than as an unusable URL.
 */
function toUrl(value: string | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed === undefined || trimmed === "" ? null : trimmed;
}

/** Whether a URL points at a video file rather than at an embedded player. */
function isVideoFile(url: string | null): boolean {
  if (url === null) return false;

  // Only the file name carries the format: drop the query and the fragment.
  const path = url.split(/[?#]/)[0].toLowerCase();

  return PLAYABLE_VIDEO_EXTENSIONS.some((extension) =>
    path.endsWith(extension),
  );
}

/**
 * The apod.nasa.gov permalink of a given day, whose file name is the date
 * written as `apYYMMDD.html`.
 */
export function buildApodPageUrl(date: string): string {
  const [year, month, day] = date.split("-");
  return `https://apod.nasa.gov/apod/ap${year.slice(2)}${month}${day}.html`;
}

function toPicture(payload: ApodResponse): ApodPicture {
  const mediaType = toMediaType(payload.media_type);
  const date = payload.date ?? new Date().toISOString().slice(0, 10);
  const url = toUrl(payload.url);
  const hdUrl = toUrl(payload.hdurl);

  // A video day is served either as an embedded player, or as a file hosted by
  // apod.nasa.gov: that one is played on the page instead of being linked to.
  const videoUrl = mediaType !== "image" && isVideoFile(url) ? url : null;

  // Embedded videos have no image of their own: `thumbs=true` asks NASA for a
  // still. Video files get none — they are their own preview.
  const imageUrl =
    mediaType === "image" ? (url ?? hdUrl) : toUrl(payload.thumbnail_url);

  return {
    date,
    title: payload.title ?? "",
    explanation: payload.explanation ?? "",
    copyright: payload.copyright?.trim().replace(/\s+/g, " ") ?? null,
    mediaType,
    imageUrl,
    videoUrl,
    hdImageUrl: mediaType === "image" ? hdUrl : null,
    sourceUrl: url ?? buildApodPageUrl(date),
    pageUrl: buildApodPageUrl(date),
  };
}

/**
 * What the tab gets back: either a picture, or the reason there is none. The
 * two failures are told apart because they call for different fixes — one is
 * the API key, the other is NASA's side.
 */
export type ApodResult =
  | { status: "ok"; picture: ApodPicture }
  | { status: "unauthorized" }
  | { status: "unavailable" };

/**
 * How many days to walk back when the latest picture is asked for: today, then
 * the two days before, in case today's is not served yet.
 */
const LATEST_ATTEMPTS = 3;

/**
 * Today's date as APOD counts it: api.nasa.gov turns the day over at midnight
 * US Eastern time, not UTC, and rejects a date it considers in the future.
 */
function apodToday(): string {
  // en-CA formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
  }).format(new Date());
}

/** The `YYYY-MM-DD` date `days` days before `date`. */
function daysBefore(date: string, days: number): string {
  // Noon keeps the arithmetic clear of any day boundary.
  const time = new Date(`${date}T12:00:00Z`).getTime() - days * 86_400_000;
  return new Date(time).toISOString().slice(0, 10);
}

/** One call to the APOD endpoint, for one given day. */
async function fetchDay(apiKey: string, date: string): Promise<ApodResult> {
  const url = new URL(APOD_ENDPOINT);
  url.searchParams.set("api_key", apiKey);
  // Ask for a still for the days when the APOD is an embedded video.
  url.searchParams.set("thumbs", "true");
  url.searchParams.set("date", date);

  let response: Response;
  try {
    response = await fetch(url, {
      method: "GET",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    return { status: "unavailable" };
  }

  // api.nasa.gov answers 403 to a missing or invalid key.
  if (response.status === 401 || response.status === 403) {
    return { status: "unauthorized" };
  }

  if (!response.ok) return { status: "unavailable" };

  let payload: ApodResponse;
  try {
    payload = (await response.json()) as ApodResponse;
  } catch {
    return { status: "unavailable" };
  }

  if (isPlaceholder(payload)) return { status: "unavailable" };

  return { status: "ok", picture: toPicture(payload) };
}

/**
 * Whether the API answered with the science.nasa.gov page chrome instead of a
 * picture. Since apod.nasa.gov started redirecting to science.nasa.gov/apod/,
 * the API scrapes the wrong page and returns, with a 200, the "NASA Science"
 * site logo as the picture of any day.
 */
function isPlaceholder(payload: ApodResponse): boolean {
  return [payload.url, payload.hdurl].some((url) =>
    url?.includes("/nasa-child/assets/images/nasa-logo"),
  );
}

/**
 * Fetch the picture of a given day (`YYYY-MM-DD`), or without one the latest
 * published picture.
 *
 * The latest picture is always asked for by its date: the endpoint called
 * without one has been seen answering a bare 500 while every dated request,
 * today's included, succeeds. Should today's still be missing, the previous
 * days are tried in turn.
 *
 * The API key is read from the environment on the server and never reaches the
 * browser.
 */
export async function getApod(date?: string): Promise<ApodResult> {
  const apiKey = process.env.NASA_API_KEY;

  if (apiKey === undefined || apiKey === "") return { status: "unauthorized" };

  if (date !== undefined) return fetchDay(apiKey, date);

  const today = apodToday();
  let result: ApodResult = { status: "unavailable" };

  for (let attempt = 0; attempt < LATEST_ATTEMPTS; attempt++) {
    result = await fetchDay(apiKey, daysBefore(today, attempt));
    // A rejected key will not get better on another day.
    if (result.status !== "unavailable") return result;
  }

  return result;
}

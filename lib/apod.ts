/**
 * NASA's Astronomy Picture of the Day (APOD), fetched from the "APOD Basic"
 * JSON feed of science.nasa.gov, where APOD moved from apod.nasa.gov.
 */

export type ApodMediaType = "image" | "video" | "other";

export interface ApodPicture {
  /** Day the picture was published, as `YYYY-MM-DD` */
  date: string;
  title: string;
  explanation: string;
  /** Who made the picture, as NASA credits it; absent when NASA gives no one */
  credit: string | null;
  /** NASA's own description of the picture, for screen readers */
  alt: string | null;
  mediaType: ApodMediaType;
  /** Still to display: the picture itself, or the thumbnail of a video */
  imageUrl: string | null;
  /**
   * Video file to play in place, on the days when NASA serves the video as a
   * plain file (`.mp4`) rather than as an embedded player
   */
  videoUrl: string | null;
  /** Full resolution version, when NASA publishes one apart from `imageUrl` */
  hdImageUrl: string | null;
  /** What the picture links to: the image itself, or the video to watch */
  sourceUrl: string;
  /** The science.nasa.gov page of that day, with its original caption */
  pageUrl: string;
}

/**
 * What the tab gets back: either a picture, or the reason there is none. The
 * feed needs no key, so the only failure is NASA's side.
 */
export type ApodResult =
  | { status: "ok"; picture: ApodPicture }
  | { status: "unavailable" };

/** Shape returned by the APOD Basic feed, for the fields the tab reads. */
interface ApodBasicEntry {
  date?: string;
  title?: string;
  permalink?: string;
  media_type?: string;
  /** HTML: links inside, then extra sections such as "Tomorrow's picture" */
  explanation?: string;
  /** HTML, starting with a bold label such as "Image Credit & Copyright:" */
  credit?: string;
  alt?: string;
  /** The page's featured image, or a generic thumbnail when it has none */
  hdurl?: string;
  /** The day's page as plain HTML: the only place the media itself is named */
  basic_html?: string;
}

/**
 * Documented in NASA's "APOD Feed And API User Guide"
 * (https://api.nasa.gov/assets/files/apod/APOD-APIs-and-RSS-info.pdf).
 */
const APOD_ENDPOINT = "https://science.nasa.gov/wp-json/wp/v2/apod-basic";

/**
 * How long a fetch is given before the tab falls back to its error state. The
 * NASA site is occasionally slow to answer a cold request, hence the margin.
 */
const TIMEOUT_MS = 15_000;

/**
 * Extensions NASA serves as a plain file, which a `<video>` element can play
 * on its own. Anything else (a YouTube or Vimeo URL) is an embedded player,
 * only linkable.
 */
const PLAYABLE_VIDEO_EXTENSIONS = [".mp4", ".webm", ".ogv"];

/**
 * What `hdurl` holds when the page has no featured image of its own, which is
 * the case on every video day and on old archive days.
 */
const GENERIC_THUMBNAIL = "/images/misc/news-thumbnail.png";

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (entity, code) => {
    const lower = code.toLowerCase();
    if (lower.startsWith("#x"))
      return String.fromCodePoint(Number.parseInt(lower.slice(2), 16));
    if (lower.startsWith("#"))
      return String.fromCodePoint(Number.parseInt(lower.slice(1), 10));
    return NAMED_ENTITIES[lower] ?? entity;
  });
}

/** Plain text out of an HTML fragment, on one line. */
function toText(html: string): string {
  return decodeEntities(html.replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;:)])/g, "$1")
    .replace(/\(\s+/g, "(")
    .trim();
}

/**
 * The explanation proper: its first paragraph, without the "Explanation:"
 * label. What follows the first line break are the page's side notes
 * ("Tomorrow's picture", related links), not part of the text.
 */
function toExplanation(html: string | undefined): string {
  if (html === undefined) return "";
  const [paragraph] = html.split(/<br\s*\/?>/i);
  return toText(paragraph).replace(/^Explanation:\s*/i, "");
}

/**
 * The credited people, without the bold label in front of them ("Image Credit
 * & Copyright:", "Video Credit:", "Credit:"…).
 */
function toCredit(html: string | undefined): string | null {
  if (html === undefined) return null;
  const withoutLabel = html.replace(/^\s*<b>[\s\S]*?<\/b>/i, "");
  const text = toText(withoutLabel);
  return text === "" ? null : text;
}

/** A trimmed, non-empty string, or `null`. */
function toOptional(value: string | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed === undefined || trimmed === "" ? null : trimmed;
}

/**
 * NASA's description of the picture. Archive days carry a stock text
 * ("See Explanation. Clicking on the picture will download…") that describes
 * nothing, and is dropped in favour of the tab's own.
 */
function toAlt(value: string | undefined): string | null {
  const alt = toOptional(value);
  return alt === null || /^see explanation/i.test(alt) ? null : alt;
}

/** First `attribute` value of the first `tag` in `html`. */
function findAttribute(
  html: string,
  tag: string,
  attribute: string,
): string | null {
  const element = html.match(new RegExp(`<${tag}\\b[^>]*>`, "i"))?.[0];
  if (element === undefined) return null;
  const value = element.match(
    new RegExp(`\\b${attribute}\\s*=\\s*["']([^"']*)["']`, "i"),
  )?.[1];
  return value === undefined ? null : absolute(decodeEntities(value));
}

/** Protocol-relative URLs (`//www.youtube.com/...`) made absolute. */
function absolute(url: string): string {
  return url.startsWith("//") ? `https:${url}` : url;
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

/** The video ID of a YouTube embed, watch or short link. */
function youTubeId(url: string): string | null {
  return (
    url.match(
      /(?:youtube(?:-nocookie)?\.com\/(?:embed\/|watch\?v=)|youtu\.be\/)([\w-]{6,})/i,
    )?.[1] ?? null
  );
}

/** The media the day's page shows, read from its HTML. */
function findMedia(html: string): {
  mediaType: ApodMediaType | null;
  imageUrl: string | null;
  videoUrl: string | null;
  linkUrl: string | null;
} {
  const videoFile =
    findAttribute(html, "source", "src") ?? findAttribute(html, "video", "src");
  if (isVideoFile(videoFile)) {
    return {
      mediaType: "video",
      imageUrl: findAttribute(html, "video", "poster"),
      videoUrl: videoFile,
      linkUrl: videoFile,
    };
  }

  const embed = findAttribute(html, "iframe", "src");
  if (embed !== null) {
    const id = youTubeId(embed);
    if (id !== null) {
      // YouTube publishes a still for every video at a fixed address.
      return {
        mediaType: "video",
        imageUrl: `https://img.youtube.com/vi/${id}/hqdefault.jpg`,
        videoUrl: null,
        linkUrl: `https://www.youtube.com/watch?v=${id}`,
      };
    }
    const isPlayer = /vimeo\.com/i.test(embed);
    return {
      mediaType: isPlayer ? "video" : "other",
      imageUrl: null,
      videoUrl: null,
      linkUrl: embed,
    };
  }

  const image = findAttribute(html, "img", "src");
  if (image !== null) {
    // The picture is wrapped in a link to its full size version.
    const wrapper = html.match(/<a\b[^>]*>\s*<img\b/i)?.[0] ?? "";
    const link = findAttribute(wrapper, "a", "href");
    const wrapsImage =
      link !== null && /\.(jpe?g|png|gif|webp|tiff?)(\?|$)/i.test(link);
    return {
      mediaType: "image",
      imageUrl: image,
      videoUrl: null,
      linkUrl: wrapsImage ? link : image,
    };
  }

  return { mediaType: null, imageUrl: null, videoUrl: null, linkUrl: null };
}

function toMediaType(value: string | undefined): ApodMediaType {
  if (value === "image") return "image";
  if (value === "video") return "video";
  return "other";
}

function toPicture(entry: ApodBasicEntry): ApodPicture | null {
  const date = entry.date;
  const pageUrl = toOptional(entry.permalink);
  if (date === undefined || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  if (pageUrl === null) return null;

  const media = findMedia(entry.basic_html ?? "");
  const mediaType = media.mediaType ?? toMediaType(entry.media_type);

  const featured = toOptional(entry.hdurl);
  const featuredImage =
    featured !== null && !featured.includes(GENERIC_THUMBNAIL)
      ? featured
      : null;

  const imageUrl =
    media.imageUrl ?? (mediaType === "image" ? featuredImage : null);
  const hdImageUrl =
    mediaType === "image" &&
    media.linkUrl !== null &&
    media.linkUrl !== imageUrl
      ? media.linkUrl
      : null;

  return {
    date,
    title: toText(entry.title ?? ""),
    explanation: toExplanation(entry.explanation),
    credit: toCredit(entry.credit),
    alt: toAlt(entry.alt),
    mediaType,
    imageUrl,
    videoUrl: media.videoUrl,
    hdImageUrl,
    sourceUrl: media.linkUrl ?? imageUrl ?? pageUrl,
    pageUrl,
  };
}

/** The feed's date code for a `YYYY-MM-DD` date: `YYMMDD`. */
function toDateCode(date: string): string {
  return date.slice(2).replaceAll("-", "");
}

/**
 * Fetch the picture of a given day (`YYYY-MM-DD`), or without one the latest
 * published picture.
 */
export async function getApod(date?: string): Promise<ApodResult> {
  const url =
    date === undefined
      ? `${APOD_ENDPOINT}?per_page=1`
      : `${APOD_ENDPOINT}/${toDateCode(date)}`;

  let response: Response;
  try {
    response = await fetch(url, {
      method: "GET",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    return { status: "unavailable" };
  }

  // A day without a picture answers 404, which is just as unavailable.
  if (!response.ok) return { status: "unavailable" };

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    return { status: "unavailable" };
  }

  // The list answers an array, the single day route a bare entry.
  const entry = (Array.isArray(payload) ? payload[0] : payload) as
    | ApodBasicEntry
    | undefined;
  const picture =
    entry !== undefined && entry !== null ? toPicture(entry) : null;

  return picture === null
    ? { status: "unavailable" }
    : { status: "ok", picture };
}

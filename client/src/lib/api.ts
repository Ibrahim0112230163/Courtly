export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export async function api<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...options,
    credentials: "include",
    cache: "no-store",
    headers: { "Content-Type": "application/json", ...options.headers },
  });
  if (response.status === 204) return undefined as T;
  const result = await response
    .json()
    .catch(() => ({ message: "The server is unavailable. Please try again." }));
  if (!response.ok)
    throw new ApiError(response.status, result.message || "Request failed.");
  return result as T;
}
export const money = (cents: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: cents % 100 ? 2 : 0,
  }).format(cents / 100);
export const hourLabel = (hour: number) =>
  `${hour % 12 || 12}:00 ${hour >= 12 ? "PM" : "AM"}`;
export const tomorrow = () =>
  new Date(Date.now() + 86400000 + 6 * 3600000).toISOString().slice(0, 10);
export const dateLabel = (date: string) =>
  new Date(date.slice(0, 10) + "T12:00:00Z").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  });
export function safeNext(value: string | null, fallback: string) {
  if (
    !value ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\") ||
    /[\u0000-\u001f\u007f]/.test(value)
  )
    return fallback;
  return value;
}

// Seed photographs are bundled so the demo does not depend on an image CDN.
// Custom owner URLs still work for additional courts.
export function courtImage(url: string) {
  const photos: Record<string, string> = {
    "photo-1554068865-24cecd4e34b8": "tennis",
    "photo-1546519638-68e109498ffc": "basketball",
    "photo-1622279457486-62dcc4a431d6": "racket",
    "photo-1526232761682-d26e03ac148e": "football",
    "photo-1595435934249-5df7ed86e1c0": "open-court",
    "photo-1459865264687-595d652de67e": "stadium",
  };
  const match = Object.keys(photos).find((id) => url.includes(id));
  return match ? `/images/${photos[match]}.jpg` : url;
}

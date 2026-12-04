// Supports common NestJS response formats: an array, { data: [] },
// { items: [] }, { books: [] }, or a paginated { data: { items: [] } }.
export function extractList(payload, resourceName) {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== "object") return [];

  const candidates = [
    payload[resourceName],
    payload.items,
    payload.results,
    payload.data,
    payload.data?.[resourceName],
    payload.data?.items,
    payload.data?.results,
  ];

  return candidates.find(Array.isArray) || [];
}

export function extractOne(payload, resourceName) {
  if (!payload || typeof payload !== "object") return payload;
  if (payload[resourceName] && !Array.isArray(payload[resourceName])) return payload[resourceName];
  if (payload.data && !Array.isArray(payload.data)) {
    return payload.data[resourceName] || payload.data;
  }
  return payload;
}

export function getGenreName(book) {
  if (typeof book?.genre === "string") return book.genre;
  return book?.genre?.name || book?.genreName || book?.genre?.title || "Uncategorized";
}

export function getAvailableCopies(book) {
  return book?.availableCopies ?? book?.copiesAvailable ?? null;
}
// Small pure helpers for list pages: filtering by status and paging. No React, so node:test runs them.

/** Keeps the items with this status. An empty status keeps everything. */
export function filterByStatus(items, status) {
  const list = Array.isArray(items) ? items : [];
  if (!status) return list;
  return list.filter((i) => i?.status === status);
}

/**
 * One page of a list. The page number is clamped, so a filter that shrinks the list never leaves
 * the reader on a page that does not exist.
 * @returns {{items: Array, page: number, totalPages: number, total: number}}
 */
export function paginate(items, page, pageSize) {
  const list = Array.isArray(items) ? items : [];
  const size = Math.max(1, Math.floor(pageSize) || 1);
  const totalPages = Math.max(1, Math.ceil(list.length / size));
  const current = Math.min(Math.max(1, Math.floor(page) || 1), totalPages);
  const start = (current - 1) * size;
  return { items: list.slice(start, start + size), page: current, totalPages, total: list.length };
}

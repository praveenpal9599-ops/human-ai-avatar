export function getPagination(
  page: number,
  limit: number,
) {
  const safePage = Math.max(page || 1, 1);
  const safeLimit = Math.min(Math.max(limit || 20, 1), 100);

  return {
    skip: (safePage - 1) * safeLimit,
    take: safeLimit,
    page: safePage,
    limit: safeLimit,
  };
}
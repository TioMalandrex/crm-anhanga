// Helper to fetch all records via pagination (SDK max 5000 per request)
export async function fetchAll(entity, sort = "-created_date", pageSize = 2000) {
  let skip = 0;
  let all = [];
  while (true) {
    const batch = await entity.list(sort, pageSize, skip);
    all = [...all, ...batch];
    if (!batch || batch.length < pageSize) break;
    skip += pageSize;
  }
  return all;
}

export async function fetchAllFiltered(entity, query, sort = "-created_date", pageSize = 2000) {
  let skip = 0;
  let all = [];
  while (true) {
    const batch = await entity.filter(query, sort, pageSize, skip);
    all = [...all, ...batch];
    if (!batch || batch.length < pageSize) break;
    skip += pageSize;
  }
  return all;
}
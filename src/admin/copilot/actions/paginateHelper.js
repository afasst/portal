const PAGE_SIZE = 1000;

export async function fetchAll(supabase, table, columns, filters, search, order) {
  let allData = [];
  let totalCount = 0;

  let countQuery = supabase.from(table).select('*', { count: 'exact', head: true });

  if (filters) {
    for (const key in filters) {
      if (filters[key]) countQuery = countQuery.eq(key, filters[key]);
    }
  }
  if (search) {
    const orParts = [];
    for (const col in search) {
      if (search[col]) {
        orParts.push(`${col}.ilike.%${search[col]}%`);
      }
    }
    if (orParts.length > 0) {
      countQuery.or(orParts.join(','));
    }
  }

  const countResult = await countQuery;
  if (countResult.error) return { data: [], total: 0, error: countResult.error.message };
  totalCount = countResult.count || 0;

  if (totalCount === 0) return { data: [], total: 0, error: null };

  for (let start = 0; start < totalCount; start += PAGE_SIZE) {
    const end = start + PAGE_SIZE - 1;
    let query = supabase.from(table).select(columns || '*');
    if (filters) {
      for (const key in filters) {
        if (filters[key]) query = query.eq(key, filters[key]);
      }
    }
    if (search) {
      const orParts = [];
      for (const col in search) {
        if (search[col]) {
          orParts.push(`${col}.ilike.%${search[col]}%`);
        }
      }
      if (orParts.length > 0) {
        query = query.or(orParts.join(','));
      }
    }
    if (order) {
      query = query.order(order.column, { ascending: order.ascending !== false });
    }
    query = query.range(start, end);

    const result = await query;
    if (result.error) return { data: allData, total: totalCount, error: result.error.message };
    if (result.data) allData = allData.concat(result.data);
  }

  return { data: allData, total: totalCount, error: null };
}
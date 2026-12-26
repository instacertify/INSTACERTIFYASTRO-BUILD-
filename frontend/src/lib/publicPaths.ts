/** The CMS still stores the original spelling; public pages use the corrected address. */
export function publicQualityPaths(value: string): string {
  return value.includes('services/qualitiy')
    ? value.replace(/services\/qualitiy(?![\w-])/g, 'services/quality')
    : value;
}

export function withPublicPaths<T>(data: T): T {
  if (typeof data === 'string') return publicQualityPaths(data) as T;
  if (Array.isArray(data)) {
    let changed = false;
    const next = data.map((item) => {
      const value = withPublicPaths(item);
      if (value !== item) changed = true;
      return value;
    });
    return (changed ? next : data) as T;
  }
  if (data && typeof data === 'object') {
    let changed = false;
    const entries = Object.entries(data).map(([key, item]) => {
      const value = withPublicPaths(item);
      const nextKey = publicQualityPaths(key);
      if (value !== item || nextKey !== key) changed = true;
      return [nextKey, value];
    });
    return (changed ? Object.fromEntries(entries) : data) as T;
  }
  return data;
}

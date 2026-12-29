// TanStack's default decoder converts numeric IDs and flags like submit=1.
export function parseSearch(query: string) {
  const search: Record<string, string | string[]> = Object.create(null);
  for (const [key, value] of new URLSearchParams(query)) {
    const previous = search[key];
    if (previous === undefined) search[key] = value;
    else if (Array.isArray(previous)) previous.push(value);
    else search[key] = [previous, value];
  }
  return search;
}

export function stringifySearch(search: Record<string, unknown>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(search)) {
    if (Array.isArray(value)) {
      for (const entry of value) params.append(key, String(entry));
    } else if (value !== undefined) params.set(key, String(value));
  }
  return params.size ? "?" + params : "";
}

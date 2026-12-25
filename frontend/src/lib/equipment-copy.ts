/** Fill {name} in catalogue wording with the current category or instrument name. */
export function withName(text: string | undefined, fallback: string, name: string): string {
  return (text || fallback).replaceAll('{name}', name);
}

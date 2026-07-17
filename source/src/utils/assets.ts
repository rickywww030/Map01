export function assetUrl(filename: string): string {
  return `${import.meta.env.BASE_URL}assets/${filename}`;
}

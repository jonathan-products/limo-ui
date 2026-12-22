export function imageSource(src: string | undefined) {
  if (!src?.trim()) return undefined
  try {
    const protocol = new URL(src, "https://limo.invalid").protocol
    return protocol === "https:" || protocol === "http:" || protocol === "blob:" ? src : undefined
  } catch {
    return undefined
  }
}

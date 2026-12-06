export function mediaSrc(id: string): string {
  return id.startsWith("/") ? id : `/api/media/${id}`;
}

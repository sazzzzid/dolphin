/** "Maya" from "Maya Rao". */
export function getFirstName(name: string | undefined): string | null {
  return name?.trim().split(/\s+/)[0] || null;
}

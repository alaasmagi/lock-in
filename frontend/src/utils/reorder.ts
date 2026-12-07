/** The order after moving one id onto another's position; unchanged when either id is missing or they are the same. */
export function moveId(ids: string[], movedId: string, targetId: string): string[] {
  const from = ids.indexOf(movedId)
  const to = ids.indexOf(targetId)
  if (from < 0 || to < 0 || from === to) return ids
  const next = ids.filter((id) => id !== movedId)
  next.splice(to, 0, movedId)
  return next
}

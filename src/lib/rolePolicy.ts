export function canRevokeAdmin(isTargetAdmin: boolean, adminCount: number) {
  return !isTargetAdmin || adminCount > 1;
}

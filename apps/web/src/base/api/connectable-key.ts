export function connectableKey(workspaceId: string) {
  return ['channels', workspaceId, 'providers'] as const;
}

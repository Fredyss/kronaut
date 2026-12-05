export type ToolCall = { readonly name: string; readonly index: number };

const MCP_PREFIX = /^mcp__.+?__/;

function toolName(node: Record<string, unknown>): string | null {
  if (node.type === 'tool_use' && typeof node.name === 'string') return node.name;
  if (node.type === 'mcp_tool_call' && typeof node.tool === 'string') return node.tool;
  return null;
}

function collect(node: unknown, out: string[]): void {
  if (Array.isArray(node)) {
    for (const child of node) collect(child, out);
    return;
  }
  if (node === null || typeof node !== 'object') return;
  const record = node as Record<string, unknown>;
  const name = toolName(record);
  if (name !== null) out.push(name.replace(MCP_PREFIX, ''));
  for (const value of Object.values(record)) collect(value, out);
}

function parseLine(line: string): unknown {
  try {
    return JSON.parse(line);
  } catch {
    return null;
  }
}

export function toolCalls(jsonl: string): ToolCall[] {
  const names: string[] = [];
  for (const line of jsonl.split('\n')) {
    if (line.trim() !== '') collect(parseLine(line), names);
  }
  return names.map((name, index) => ({ name, index }));
}

import { encodePublicId } from '@kronaut/core';
import { expect } from 'vitest';
import { provisionTestWorkspace, requestAs } from '../../base/http/testing.ts';
import type { PostDto } from '../../flow/posts/read/dto.ts';
import {
  type Auth,
  app,
  BASE,
  db,
  draft,
  insertAccount,
  ownerAuth,
  ownerId,
  workspaceId,
} from '../../flow/posts/testing.ts';

export interface ToolResult {
  readonly isError?: boolean;
  readonly structuredContent: Record<string, unknown>;
  readonly content: readonly { readonly text: string }[];
}

interface ToolError {
  readonly code?: string;
  readonly details?: unknown;
}

let serial = 0;

export function mcpUrl(ws: string = workspaceId): string {
  return `${BASE}/v1/workspaces/${encodePublicId('workspace', ws)}/mcp`;
}

export function headersFor(auth: Auth): Record<string, string> {
  const credential =
    'bearer' in auth ? { authorization: `Bearer ${auth.bearer}` } : { cookie: auth.cookie };
  return {
    ...credential,
    accept: 'application/json, text/event-stream',
    'content-type': 'application/json',
    'mcp-protocol-version': '2025-06-18',
  };
}

export async function rpc(
  auth: Auth,
  method: string,
  params: object,
  extra: Record<string, string> = {},
): Promise<Response> {
  serial += 1;
  return await app.request(mcpUrl(), {
    method: 'POST',
    headers: { ...headersFor(auth), ...extra },
    body: JSON.stringify({ jsonrpc: '2.0', id: serial, method, params }),
  });
}

export async function listTools(auth: Auth): Promise<string[]> {
  const response = await rpc(auth, 'tools/list', {});
  expect(response.status).toBe(200);
  const body = (await response.json()) as { result: { tools: { name: string }[] } };
  return body.result.tools.map((tool) => tool.name);
}

export async function callTool(auth: Auth, name: string, args: object): Promise<ToolResult> {
  const response = await rpc(auth, 'tools/call', { name, arguments: args });
  expect(response.status).toBe(200);
  const body = (await response.json()) as { result: ToolResult };
  return body.result;
}

function errorOf(result: ToolResult): ToolError | undefined {
  expect(result.isError).toBe(true);
  const body = JSON.parse(result.content[0]?.text ?? '{}') as { error?: ToolError };
  return body.error;
}

export function codeOf(result: ToolResult): string | undefined {
  return errorOf(result)?.code;
}

export function detailsOf(result: ToolResult): unknown {
  return errorOf(result)?.details;
}

export async function foreignPost(): Promise<{
  readonly workspaceId: string;
  readonly post: PostDto;
}> {
  const otherWorkspace = await provisionTestWorkspace(db, ownerId, 'ws-mcp-other');
  const otherAccount = await insertAccount('Other', otherWorkspace);
  const response = await requestAs(app, ownerAuth, {
    method: 'POST',
    url: `${BASE}/v1/workspaces/${encodePublicId('workspace', otherWorkspace)}/posts`,
    body: draft(otherAccount),
  });
  expect(response.status).toBe(201);
  return { workspaceId: otherWorkspace, post: (await response.json()) as PostDto };
}

import { defineRoute } from '@kronaut/contract';
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { pino } from 'pino';
import { describe, expect, it } from 'vitest';
import * as z from 'zod';
import type { RouteReply } from '../../base/http/request.ts';
import { TOOL_DEFINITIONS } from './catalog.ts';
import { asIs } from './present.ts';
import { routeResult } from './route-results.ts';
import { MCP_OUTPUT_LIMIT_BYTES, mcpServer } from './server.ts';
import { buildTool, type Invoke, type Tool, type ToolArgs, type ToolDefinition } from './tool.ts';

const metricsRoute = defineRoute({
  id: 'analytics.post_metrics',
  method: 'GET',
  path: '/v1/workspaces/:workspaceId/posts/:postId/metrics',
  auth: ['session', 'grant'],
  action: 'analytics:read',
  params: z.object({ workspaceId: z.string(), postId: z.string() }),
  response: z.object({ destinations: z.array(z.object({ destinationId: z.string() })) }),
  summary: 'Metrics',
});

const definition = TOOL_DEFINITIONS.find((tool) => tool.name === 'get_post_metrics');
if (definition === undefined) throw new Error('get_post_metrics is missing');
const metricsTool = buildTool(definition, new Map([[metricsRoute.id, metricsRoute]]));

interface Called {
  readonly isError?: boolean;
  readonly content: readonly { readonly text: string }[];
  readonly structuredContent?: unknown;
}

interface ToolError {
  readonly error: { readonly code: string; readonly details?: unknown };
}

function errorOf(result: Called): ToolError['error'] {
  expect(result.isError).toBe(true);
  expect(result.structuredContent).toBeUndefined();
  return (JSON.parse(result.content[0]?.text ?? '{}') as ToolError).error;
}

const filteredRoute = defineRoute({
  id: 'fixture.filtered',
  method: 'GET',
  path: '/v1/workspaces/:workspaceId/filtered',
  auth: ['session', 'grant'],
  action: 'analytics:read',
  params: z.object({ workspaceId: z.string() }),
  query: z.object({ from: z.string().optional() }),
  response: z.object({ items: z.array(z.string()) }),
  summary: 'Filtered',
});

const filteredDefinition: ToolDefinition = {
  name: 'list_filtered',
  description: 'Filtered.',
  route: filteredRoute.id,
  keyed: 'none',
  readOnly: true,
  present: asIs,
  output: routeResult,
};

function filteredTool(): Tool {
  return buildTool(filteredDefinition, new Map([[filteredRoute.id, filteredRoute]]));
}

const METRICS_ARGS = { postId: 'post_x' };

async function callWith(
  tool: Tool,
  args: object,
  reply: Invoke,
  timeoutMs?: number,
): Promise<Called> {
  const server = mcpServer({
    tools: [tool],
    allows: (scope) => scope === 'analytics:read',
    invoke: () => reply,
    grantId: null,
    requestId: 'test-request',
    logger: pino({ level: 'silent' }),
    ...(timeoutMs === undefined ? {} : { timeoutMs }),
  });
  const transport = new WebStandardStreamableHTTPServerTransport({ enableJsonResponse: true });
  await server.connect(transport);
  const request = new Request('http://mcp.invalid/', {
    method: 'POST',
    headers: {
      accept: 'application/json, text/event-stream',
      'content-type': 'application/json',
      'mcp-protocol-version': '2025-06-18',
    },
  });
  const message = {
    jsonrpc: '2.0',
    id: 1,
    method: 'tools/call',
    params: { name: tool.name, arguments: args },
  };
  const response = await transport.handleRequest(request, { parsedBody: message });
  await server.close();
  return ((await response.json()) as { result: Called }).result;
}

describe('mcp tool calls', () => {
  it('passes a result under the output cap', async () => {
    const result = await callWith(metricsTool, METRICS_ARGS, async () => ({
      status: 200,
      body: { destinations: [] },
      replayed: false,
    }));
    expect(result.isError).toBeUndefined();
    expect(result.structuredContent).toEqual({ destinations: [] });
  });

  it('builds the result from the output schema', async () => {
    const body = { destinations: [{ destinationId: 'd', extra: true }], more: 1 };
    const result = await callWith(metricsTool, METRICS_ARGS, async () => ({
      status: 200,
      body,
      replayed: false,
    }));
    expect(result.structuredContent).toEqual({ destinations: [{ destinationId: 'd' }] });
  });

  it('refuses a result over the output cap', async () => {
    const body = { destinations: [{ destinationId: 'x'.repeat(MCP_OUTPUT_LIMIT_BYTES) }] };
    const result = await callWith(metricsTool, METRICS_ARGS, async () => ({
      status: 200,
      body,
      replayed: false,
    }));
    expect(errorOf(result).code).toBe('payload_too_large');
  });

  it('answers unavailable when the route does not finish in time', async () => {
    const result = await callWith(
      metricsTool,
      METRICS_ARGS,
      () => new Promise<RouteReply>(() => {}),
      20,
    );
    expect(errorOf(result).code).toBe('unavailable');
  });

  it('passes a rate-limited route on with when to retry', async () => {
    const body = { error: { code: 'rate_limited', message: 'Slow down.', requestId: 'r' } };
    const result = await callWith(metricsTool, METRICS_ARGS, async () => ({
      status: 429,
      body,
      replayed: false,
      retryAfterSeconds: 7,
    }));
    expect(errorOf(result)).toMatchObject({
      code: 'rate_limited',
      details: { retryAfterSeconds: 7 },
    });
  });
});

describe('mcp tool query', () => {
  const ok: RouteReply = { status: 200, body: { items: [] }, replayed: false };

  it('refuses a query of the wrong shape without calling the route', async () => {
    const cases: readonly [Tool, object, readonly { path: string; code?: string }[]][] = [
      [
        filteredTool(),
        { query: { nope: 'x' } },
        [{ path: 'arguments.query', code: 'unrecognized_keys' }],
      ],
      [filteredTool(), { query: { from: 1 } }, [{ path: 'arguments.query.from' }]],
      [filteredTool(), { query: { from: true } }, [{ path: 'arguments.query.from' }]],
      [filteredTool(), { query: { from: null } }, [{ path: 'arguments.query.from' }]],
      [filteredTool(), { query: null }, [{ path: 'arguments.query' }]],
      [
        metricsTool,
        { ...METRICS_ARGS, query: {} },
        [{ path: 'arguments', code: 'unrecognized_keys' }],
      ],
    ];
    for (const [tool, args, expected] of cases) {
      const seen: ToolArgs[] = [];
      const result = await callWith(tool, args, async (_routeId, given) => {
        seen.push(given);
        return ok;
      });
      const error = errorOf(result);
      expect(error.code).toBe('invalid_request');
      expect(error.details).toEqual(expected.map((detail) => expect.objectContaining(detail)));
      expect(seen).toEqual([]);
    }
  });

  it('passes the query to the route, and none when it is left out', async () => {
    const seen: ToolArgs[] = [];
    const invoke: Invoke = async (_routeId, given) => {
      seen.push(given);
      return ok;
    };
    const query = { from: '2026-01-01T00:00:00Z' };
    const passed = await callWith(filteredTool(), { query }, invoke);
    const omitted = await callWith(filteredTool(), {}, invoke);
    expect(passed.structuredContent).toEqual({ items: [] });
    expect(omitted.structuredContent).toEqual({ items: [] });
    expect(seen.map((args) => args.query)).toEqual([query, undefined]);
  });
});

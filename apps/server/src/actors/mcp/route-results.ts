import * as z from 'zod';
import { UntrustedText } from './untrusted.ts';

export type ResultSchema = z.ZodObject;
export type ResultOf = (response: z.ZodType) => ResultSchema;

function listElement(response: z.ZodType, name: string): z.ZodObject {
  if (response instanceof z.ZodObject) {
    const list: unknown = response.shape[name];
    if (list instanceof z.ZodArray && list.element instanceof z.ZodObject) return list.element;
  }
  throw new Error(`mcp: the route does not answer a list of objects as ${name}`);
}

function itemsElement(response: z.ZodType): z.ZodObject {
  return listElement(response, 'items');
}

const Text = z.string();

const Option = z.object({ value: Text, label: UntrustedText });
const Signature = z.object({ id: Text, name: UntrustedText, text: UntrustedText });

export function channelsResult(response: z.ZodType): ResultSchema {
  const channel = itemsElement(response).extend({
    handle: UntrustedText.nullable(),
    displayName: UntrustedText,
    signature: Signature.nullable(),
    settingOptions: z.record(Text, z.array(Option)),
  });
  return z.object({ items: z.array(channel) });
}

export function postListResult(response: z.ZodType): ResultSchema {
  const post = itemsElement(response);
  const tags: unknown = post.shape.tags;
  if (!(tags instanceof z.ZodArray && tags.element instanceof z.ZodObject)) {
    throw new Error('mcp: the route does not answer posts with tags');
  }
  const item = post.extend({
    title: UntrustedText.nullable(),
    excerpt: UntrustedText,
    tags: z.array(tags.element.extend({ name: UntrustedText })),
  });
  return routeResult(response).extend({ items: z.array(item) });
}

export function mediaListResult(response: z.ZodType): ResultSchema {
  const item = itemsElement(response).extend({ altText: UntrustedText.nullable() });
  return routeResult(response).extend({ items: z.array(item) });
}

export function summaryResult(response: z.ZodType): ResultSchema {
  const post = listElement(response, 'topPosts').extend({ excerpt: UntrustedText.nullable() });
  return routeResult(response).extend({ topPosts: z.array(post) });
}

export function routeResult(response: z.ZodType): ResultSchema {
  if (response instanceof z.ZodObject) return response;
  throw new Error('mcp: the route does not answer an object');
}

export function fixed(schema: ResultSchema): ResultOf {
  return () => schema;
}

import { z } from 'zod';
import type { RouteDefinition } from './api-router';

type Json = Record<string, unknown>;

/** Builds an OpenAPI 3.1 document. Schemas with `.meta({ id })` become named components. */
export function buildOpenApi(routes: RouteDefinition[], serverUrl: string): Json {
  const components: Json = {};

  const convert = (schema: z.ZodType, io: 'input' | 'output'): Json => {
    const json = JSON.parse(
      JSON.stringify(z.toJSONSchema(schema, { io, unrepresentable: 'any' })).replaceAll(
        '#/$defs/',
        '#/components/schemas/',
      ),
    ) as Json;
    const { $defs, id, ...rest } = json as Json & { $defs?: Json; id?: string };
    delete rest.$schema;
    for (const [name, definition] of Object.entries($defs ?? {})) {
      const body = { ...(definition as Json) };
      delete body.id;
      components[name] = body;
    }
    if (typeof id !== 'string') return rest;
    components[id] = rest;
    return { $ref: `#/components/schemas/${id}` };
  };

  const parameters = (schema: z.ZodType | undefined, location: 'query' | 'path') => {
    if (!schema) return [];
    const json = convert(schema, 'input') as {
      properties?: Record<string, Json>;
      required?: string[];
    };
    return Object.entries(json.properties ?? {}).map(([name, property]) => ({
      name,
      in: location,
      required: location === 'path' || (json.required?.includes(name) ?? false),
      schema: property,
    }));
  };

  const errorRef = convert(errorSchema, 'output');
  const paths: Record<string, Json> = {};
  for (const route of routes) {
    const path = route.path.replace(/:(\w+)/g, '{$1}');
    (paths[path] ??= {})[route.method] = {
      tags: [route.tag],
      summary: route.summary,
      security: route.access === 'public' ? [] : [{ bearer: [] }, { cookie: [] }],
      ...(route.access !== 'public' && { description: `Access: \`${route.access}\`` }),
      parameters: [...parameters(route.params, 'path'), ...parameters(route.query, 'query')],
      ...(route.body && {
        requestBody: {
          required: true,
          content: { 'application/json': { schema: convert(route.body, 'input') } },
        },
      }),
      responses: {
        [route.status]: {
          description: 'Success',
          ...(route.response && {
            content: { 'application/json': { schema: convert(route.response, 'output') } },
          }),
        },
        default: {
          description: 'Error',
          content: { 'application/json': { schema: errorRef } },
        },
      },
    };
  }

  return {
    openapi: '3.1.0',
    info: { title: 'Swasthik API', version: '1.0.0' },
    servers: [{ url: serverUrl }],
    paths,
    components: {
      schemas: components,
      securitySchemes: {
        bearer: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
        cookie: { type: 'apiKey', in: 'cookie', name: 'swasthik_access' },
      },
    },
  };
}

const errorSchema = z
  .object({
    error: z.object({
      code: z.string(),
      message: z.string(),
      details: z.array(z.object({ path: z.string(), message: z.string() })).optional(),
      requestId: z.string(),
    }),
  })
  .meta({ id: 'ApiError' });

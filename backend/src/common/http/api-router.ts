import { Router, type RequestHandler } from 'express';
import type { z } from 'zod';
import { AppError } from '../errors/app-error';
import { parseRequest } from '../middleware/validate';
import type { Access, AuthFor, RequestContext, Schema } from './types';

type Method = 'get' | 'post' | 'put' | 'patch' | 'delete';

export interface RouteDefinition {
  method: Method;
  path: string;
  tag: string;
  summary: string;
  access: Access;
  body?: Schema;
  query?: Schema;
  params?: Schema;
  response?: Schema;
  status: number;
}

interface RouteOptions<
  B extends Schema,
  Q extends Schema,
  P extends Schema,
  R extends Schema,
  A extends Access,
> {
  summary: string;
  access: A;
  body?: B;
  query?: Q;
  params?: P;
  /** Omit for 204 No Content. */
  response?: R;
  status?: number;
  before?: RequestHandler[];
  handler: (
    ctx: RequestContext<z.output<B>, z.output<Q>, z.output<P>, AuthFor<A>>,
  ) => Promise<z.input<R> | void> | z.input<R> | void;
}

/**
 * Declares a route once: validation, access control and the OpenAPI entry all come from the same
 * definition, so the documentation cannot drift from the behaviour.
 */
export class ApiRouter {
  readonly router = Router();
  readonly definitions: RouteDefinition[] = [];

  constructor(private readonly tag: string) {}

  get = this.method('get');
  post = this.method('post');
  put = this.method('put');
  patch = this.method('patch');
  delete = this.method('delete');

  private method(method: Method) {
    return <
      A extends Access,
      B extends Schema = Schema,
      Q extends Schema = Schema,
      P extends Schema = Schema,
      R extends Schema = Schema,
    >(
      path: string,
      options: RouteOptions<B, Q, P, R, A>,
    ): void => {
      const { access, body, query, params, response, handler, summary, before = [] } = options;
      const status = options.status ?? (response ? 200 : 204);
      this.definitions.push({
        method,
        path,
        tag: this.tag,
        summary,
        access,
        status,
        ...(body && { body }),
        ...(query && { query }),
        ...(params && { params }),
        ...(response && { response }),
      });

      this.router[method](path, authorize(access), ...before, async (req, res) => {
        const result = await handler({
          body: (body ? parseRequest(body, req, 'body') : undefined) as z.output<B>,
          query: (query ? parseRequest(query, req, 'query') : undefined) as z.output<Q>,
          params: (params ? parseRequest(params, req, 'params') : undefined) as z.output<P>,
          auth: req.auth as AuthFor<A>,
          meta: {
            ip: req.ip ?? '',
            requestId: req.id as string,
            userAgent: req.get('user-agent')?.slice(0, 512),
          },
          req,
          res,
        });
        if (response) res.status(status).json(result);
        else res.status(status).end();
      });
    };
  }
}

function authorize(access: Access): RequestHandler {
  return (req, _res, next) => {
    if (access === 'public' || access === 'optional') return next();
    // An expired or invalid credential is reported as such; see authenticate().
    if (!req.auth) throw req.authError ?? AppError.unauthorized();
    if (access !== 'user' && !req.auth.permissions.has(access)) throw AppError.forbidden();
    next();
  };
}

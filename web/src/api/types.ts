import type { components, paths } from './schema';

export type Schemas = components['schemas'];

export type Method = 'get' | 'post' | 'put' | 'patch' | 'delete';

/** Paths that support a method; the generator marks unsupported ones as `never`. */
export type PathFor<M extends Method> = {
  [P in keyof paths]: [Exclude<paths[P][M], undefined>] extends [never] ? never : P;
}[keyof paths];

type Operation<P extends keyof paths, M extends Method> = Exclude<paths[P][M], undefined>;
type Json<T> = T extends { content: { 'application/json': infer B } } ? B : undefined;

export type BodyOf<P extends keyof paths, M extends Method> =
  Operation<P, M> extends { requestBody?: infer R } ? Json<Exclude<R, undefined>> : undefined;

export type QueryOf<P extends keyof paths, M extends Method> =
  Operation<P, M> extends { parameters: { query?: infer Q } } ? Q : undefined;

type SuccessOf<R> = {
  [S in keyof R]: S extends 200 | 201 ? Json<R[S]> : never;
}[keyof R];

export type ResponseOf<P extends keyof paths, M extends Method> =
  Operation<P, M> extends { responses: infer R } ? SuccessOf<R> : never;

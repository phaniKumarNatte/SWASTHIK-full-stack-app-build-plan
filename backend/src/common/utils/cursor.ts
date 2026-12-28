import { AppError } from '../errors/app-error';

export type CursorValue = [sortValue: string | number, id: number];

export function encodeCursor(value: CursorValue): string {
  return Buffer.from(JSON.stringify(value)).toString('base64url');
}

export function decodeCursor(cursor: string | undefined): CursorValue | undefined {
  if (!cursor) return undefined;
  try {
    const parsed: unknown = JSON.parse(Buffer.from(cursor, 'base64url').toString());
    if (
      Array.isArray(parsed) &&
      parsed.length === 2 &&
      ['string', 'number'].includes(typeof parsed[0]) &&
      Number.isSafeInteger(parsed[1])
    ) {
      return parsed as CursorValue;
    }
  } catch {
    // Falls through to the client error below.
  }
  throw AppError.badRequest('Invalid page cursor');
}

/** Cursor for lists ordered newest first by numeric ID. */
export function decodeIdCursor(cursor: string | undefined): number | undefined {
  return decodeCursor(cursor)?.[1];
}

/** Splits `limit + 1` rows into a page and the cursor for the next one. */
export function toPage<T>(rows: T[], limit: number, cursorOf: (row: T) => CursorValue) {
  const items = rows.slice(0, limit);
  const last = items.at(-1);
  return { items, nextCursor: rows.length > limit && last ? encodeCursor(cursorOf(last)) : null };
}

export const byId = (row: { id: number }): CursorValue => [0, row.id];

import type { z } from 'zod';
import { pageQuery } from '../../common/http/schemas';
import { originQuery } from '../businesses/business.validation';

export const savedQuery = pageQuery.extend(originQuery.shape);
export type SavedQuery = z.output<typeof savedQuery>;

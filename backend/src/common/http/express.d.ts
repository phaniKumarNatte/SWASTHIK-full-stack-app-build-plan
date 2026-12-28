import type { AppError } from '../errors/app-error';
import type { AuthContext } from './types';

declare global {
  namespace Express {
    interface Request {
      auth?: AuthContext;
      authError?: AppError;
    }
  }
}

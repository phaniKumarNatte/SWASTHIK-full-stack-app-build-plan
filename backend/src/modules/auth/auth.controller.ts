import type { GuestRequest, UserRequest } from '../../common/http/types';
import type { IdParams } from '../../common/http/schemas';
import { type AuthCookies, clientType, REFRESH_COOKIE } from './auth.cookies';
import type { AuthService } from './auth.service';
import type {
  ForgotPasswordBody,
  GoogleBody,
  LoginBody,
  RefreshBody,
  RegisterBody,
  ResetPasswordBody,
  VerifyConfirmBody,
  VerifyRequestBody,
} from './auth.validation';

export class AuthController {
  constructor(
    private readonly service: AuthService,
    private readonly cookies: AuthCookies,
  ) {}

  register = async ({ body, meta, req, res }: GuestRequest<RegisterBody>) =>
    this.cookies.respond(req, res, await this.service.register(body, clientType(req), meta));

  login = async ({ body, meta, req, res }: GuestRequest<LoginBody>) =>
    this.cookies.respond(req, res, await this.service.login(body, clientType(req), meta));

  google = async ({ body, meta, req, res }: GuestRequest<GoogleBody>) =>
    this.cookies.respond(req, res, await this.service.loginWithGoogle(body, clientType(req), meta));

  refresh = async ({ body, req, res }: GuestRequest<RefreshBody>) => {
    const cookies = req.cookies as Record<string, string | undefined>;
    const token = clientType(req) === 'web' ? cookies[REFRESH_COOKIE] : body?.refreshToken;
    try {
      return this.cookies.respond(req, res, await this.service.refresh(token));
    } catch (err) {
      this.cookies.clear(res);
      throw err;
    }
  };

  logout = async ({ auth, res }: UserRequest) => {
    await this.service.logout(auth);
    this.cookies.clear(res);
  };

  sessions = ({ auth }: UserRequest) => this.service.listSessions(auth);

  revokeSession = ({ auth, params }: UserRequest<unknown, unknown, IdParams>) =>
    this.service.revokeSession(auth, params.id);

  forgotPassword = ({ body }: GuestRequest<ForgotPasswordBody>) =>
    this.service.forgotPassword(body.identifier);

  resetPassword = ({ body }: GuestRequest<ResetPasswordBody>) =>
    this.service.resetPassword(body.token, body.password);

  requestVerification = ({ auth, body }: UserRequest<VerifyRequestBody>) =>
    this.service.requestVerification(auth, body.channel);

  confirmVerification = ({ body }: GuestRequest<VerifyConfirmBody>) =>
    this.service.confirmVerification(body.token);
}

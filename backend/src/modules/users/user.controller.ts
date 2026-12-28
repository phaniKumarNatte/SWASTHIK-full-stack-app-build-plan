import type { IdParams } from '../../common/http/schemas';
import type { UserRequest } from '../../common/http/types';
import type { AuthCookies } from '../auth/auth.cookies';
import type { UserService } from './user.service';
import type {
  ChangePasswordBody,
  DeleteAccountBody,
  DeviceBody,
  SaveLocationBody,
  UpdateContactBody,
  UpdatePreferencesBody,
  UpdateProfileBody,
} from './user.validation';

export class UserController {
  constructor(
    private readonly service: UserService,
    private readonly cookies: AuthCookies,
  ) {}

  me = ({ auth }: UserRequest) => this.service.me(auth);
  updateProfile = ({ auth, body }: UserRequest<UpdateProfileBody>) =>
    this.service.updateProfile(auth, body);
  updateContact = ({ auth, body }: UserRequest<UpdateContactBody>) =>
    this.service.updateContact(auth, body);
  changePassword = ({ auth, body }: UserRequest<ChangePasswordBody>) =>
    this.service.changePassword(auth, body);
  deleteAccount = async ({ auth, body, res }: UserRequest<DeleteAccountBody>) => {
    await this.service.deleteAccount(auth, body);
    this.cookies.clear(res);
  };
  preferences = ({ auth }: UserRequest) => this.service.preferences(auth);
  updatePreferences = ({ auth, body }: UserRequest<UpdatePreferencesBody>) =>
    this.service.updatePreferences(auth, body);
  locations = ({ auth }: UserRequest) => this.service.locations(auth);
  createLocation = ({ auth, body }: UserRequest<SaveLocationBody>) =>
    this.service.saveLocation(auth, body);
  updateLocation = ({ auth, body, params }: UserRequest<SaveLocationBody, unknown, IdParams>) =>
    this.service.saveLocation(auth, body, params.id);
  deleteLocation = ({ auth, params }: UserRequest<unknown, unknown, IdParams>) =>
    this.service.deleteLocation(auth, params.id);
  registerDevice = ({ auth, body }: UserRequest<DeviceBody>) =>
    this.service.registerDevice(auth, body);
  referral = ({ auth }: UserRequest) => this.service.referral(auth);
}

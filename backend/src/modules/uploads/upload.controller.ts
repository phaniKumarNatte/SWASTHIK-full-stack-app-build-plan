import type { UserRequest } from '../../common/http/types';
import type { UploadService } from './upload.service';
import type { CreateUploadBody } from './upload.validation';

export class UploadController {
  constructor(private readonly service: UploadService) {}

  create = ({ auth, body }: UserRequest<CreateUploadBody>) => this.service.create(auth, body);
}

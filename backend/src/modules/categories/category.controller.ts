import type { UserRequest } from '../../common/http/types';
import type { CategoryService } from './category.service';
import type { CreateCategoryBody, SlugParams, UpdateCategoryBody } from './category.validation';

export class CategoryController {
  constructor(private readonly service: CategoryService) {}

  list = () => this.service.list();
  listAll = () => this.service.listAll();
  create = ({ auth, meta, body }: UserRequest<CreateCategoryBody>) =>
    this.service.create({ auth, meta }, body);
  update = ({ auth, meta, body, params }: UserRequest<UpdateCategoryBody, unknown, SlugParams>) =>
    this.service.update({ auth, meta }, params.slug, body);
  remove = ({ auth, meta, params }: UserRequest<unknown, unknown, SlugParams>) =>
    this.service.remove({ auth, meta }, params.slug);
}

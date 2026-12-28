import type { CreationAttributes } from 'sequelize';
import { Business, Category, Offer } from '../../database/models';

export class CategoryRepository {
  list(includeInactive: boolean) {
    return Category.findAll({
      where: includeInactive ? {} : { isActive: true },
      include: [{ association: 'parent' }],
      order: [
        ['sortOrder', 'ASC'],
        ['name', 'ASC'],
      ],
    });
  }

  findBySlug(slug: string) {
    return Category.findOne({ where: { slug } });
  }

  create(values: CreationAttributes<Category>) {
    return Category.create(values);
  }

  async isInUse(id: number) {
    const [children, businesses, offers] = await Promise.all([
      Category.count({ where: { parentId: id } }),
      Business.count({ where: { categoryId: id } }),
      Offer.count({ where: { categoryId: id } }),
    ]);
    return children + businesses + offers > 0;
  }
}

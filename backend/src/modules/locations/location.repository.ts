import { Area } from '../../database/models';

export class LocationRepository {
  listAreas() {
    return Area.findAll({
      where: { isActive: true },
      order: [
        ['sortOrder', 'ASC'],
        ['name', 'ASC'],
      ],
    });
  }

  findArea(slug: string) {
    return Area.findOne({ where: { slug, isActive: true } });
  }
}

import { type CreationAttributes, Op } from 'sequelize';
import { Banner } from '../../database/models';

const LINKS = [{ association: 'offer' as const }, { association: 'category' as const }];

export class BannerRepository {
  /** Banners that may be shown now or later; the service checks dates against the clock. */
  listActive() {
    return Banner.findAll({
      where: { isActive: true, endsAt: { [Op.or]: [null, { [Op.gt]: new Date() }] } },
      include: LINKS,
      order: [
        ['sortOrder', 'ASC'],
        ['id', 'DESC'],
      ],
      limit: 20,
    });
  }

  listAll() {
    return Banner.findAll({
      include: LINKS,
      order: [
        ['sortOrder', 'ASC'],
        ['id', 'DESC'],
      ],
    });
  }

  findByPublicId(publicId: string) {
    return Banner.findOne({ where: { publicId }, include: LINKS });
  }

  create(values: CreationAttributes<Banner>) {
    return Banner.create(values);
  }
}

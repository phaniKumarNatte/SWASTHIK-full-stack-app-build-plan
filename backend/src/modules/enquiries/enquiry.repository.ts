import { type CreationAttributes, Op } from 'sequelize';
import type { PageQuery } from '../../common/http/schemas';
import { decodeIdCursor } from '../../common/utils/cursor';
import { Enquiry } from '../../database/models';

const DETAILS = [
  { association: 'business' as const, paranoid: false },
  { association: 'offer' as const, paranoid: false },
  { association: 'user' as const },
];

export class EnquiryRepository {
  list(where: { userId: number } | { businessId: number }, { cursor, limit }: PageQuery) {
    const before = decodeIdCursor(cursor);
    return Enquiry.findAll({
      where: { ...where, ...(before && { id: { [Op.lt]: before } }) },
      include: DETAILS,
      order: [['id', 'DESC']],
      limit: limit + 1,
    });
  }

  async create(values: CreationAttributes<Enquiry>) {
    const { publicId } = await Enquiry.create(values);
    return this.find(publicId);
  }

  find(publicId: string) {
    return Enquiry.findOne({ where: { publicId }, include: DETAILS, rejectOnEmpty: false });
  }
}

import { type CreationAttributes, Op, QueryTypes, type Sequelize } from 'sequelize';
import type { PageQuery } from '../../common/http/schemas';
import { decodeCursor, decodeIdCursor } from '../../common/utils/cursor';
import { HealthcareEvent } from '../../database/models';
import { nearbyReplacements, nearbySql } from '../../database/spatial';
import type { RankedId } from '../businesses/business.repository';
import type { HealthcareQuery } from './healthcare.validation';

const WITH_AREA = [{ association: 'area' as const }];

export class HealthcareRepository {
  constructor(private readonly sequelize: Sequelize) {}

  /** Published events that have not finished, soonest first. */
  search(query: HealthcareQuery): Promise<RankedId[]> {
    const origin =
      query.latitude !== undefined && query.longitude !== undefined
        ? { latitude: query.latitude, longitude: query.longitude }
        : undefined;
    const cursor = decodeCursor(query.cursor);
    const having = [
      ...(origin ? ['distance <= :radiusM'] : []),
      ...(cursor
        ? ['(sortValue > :cursorValue OR (sortValue = :cursorValue AND id > :cursorId))']
        : []),
    ];
    return this.sequelize.query<RankedId>(
      `SELECT id, UNIX_TIMESTAMP(starts_at) AS sortValue,
              ${origin ? nearbySql.distance('location') : 'NULL'} AS distance
       FROM healthcare_events
       WHERE status = 'published' AND ends_at > UTC_TIMESTAMP(3) AND deleted_at IS NULL
         ${origin ? `AND ${nearbySql.withinBox('location')}` : ''}
       ${having.length ? `HAVING ${having.join(' AND ')}` : ''}
       ORDER BY sortValue, id LIMIT :limit`,
      {
        type: QueryTypes.SELECT,
        replacements: {
          ...(origin && nearbyReplacements(origin, query.radiusKm * 1000)),
          cursorValue: cursor?.[0] ?? null,
          cursorId: cursor?.[1] ?? null,
          limit: query.limit + 1,
        },
      },
    );
  }

  async findManyById(ids: number[]) {
    if (ids.length === 0) return [];
    const rows = await HealthcareEvent.findAll({ where: { id: ids }, include: WITH_AREA });
    const byId = new Map(rows.map((row) => [row.id, row]));
    return ids.flatMap((id) => byId.get(id) ?? []);
  }

  findByPublicId(publicId: string) {
    return HealthcareEvent.findOne({ where: { publicId }, include: WITH_AREA });
  }

  listAll({ cursor, limit }: PageQuery) {
    const before = decodeIdCursor(cursor);
    return HealthcareEvent.findAll({
      where: before ? { id: { [Op.lt]: before } } : {},
      include: WITH_AREA,
      order: [['id', 'DESC']],
      limit: limit + 1,
    });
  }

  create(values: CreationAttributes<HealthcareEvent>) {
    return HealthcareEvent.create(values);
  }
}

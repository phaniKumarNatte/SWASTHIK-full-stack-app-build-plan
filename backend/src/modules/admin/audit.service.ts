import type { Transaction } from 'sequelize';
import type { AuthContext, RequestMeta } from '../../common/http/types';
import { AuditLog } from '../../database/models';

export interface Actor {
  auth: AuthContext;
  meta: RequestMeta;
}

export class AuditService {
  async record(
    { auth, meta }: Actor,
    action: string,
    entity: { type: string; id: string | null },
    metadata?: Record<string, unknown>,
    tx?: Transaction,
  ) {
    await AuditLog.create(
      {
        actorId: auth.userId,
        action,
        entityType: entity.type,
        entityId: entity.id,
        metadata: metadata ?? null,
        ipAddress: meta.ip,
        requestId: meta.requestId,
      },
      { transaction: tx ?? null },
    );
  }
}

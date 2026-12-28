import { AppError } from '../../common/errors/app-error';
import type { PageQuery } from '../../common/http/schemas';
import type { AuthContext } from '../../common/http/types';
import { byId, toPage } from '../../common/utils/cursor';
import type { Enquiry } from '../../database/models';
import type { JobQueue } from '../../queues/jobs';
import type { BusinessRepository } from '../businesses/business.repository';
import type { BusinessService } from '../businesses/business.service';
import type { OfferRepository } from '../offers/offer.repository';
import type { EnquiryRepository } from './enquiry.repository';
import type { CreateEnquiryBody } from './enquiry.validation';

interface Dependencies {
  repository: EnquiryRepository;
  businesses: BusinessService;
  businessRepository: BusinessRepository;
  offers: OfferRepository;
  jobs: JobQueue;
}

export class EnquiryService {
  constructor(private readonly deps: Dependencies) {}

  async create(auth: AuthContext, body: CreateEnquiryBody) {
    const business = await this.deps.businesses.requireApproved(body.businessId);
    const offer = body.offerId ? await this.deps.offers.findByPublicId(body.offerId) : null;
    if (body.offerId && offer?.businessId !== business.id) {
      throw AppError.badRequest('That offer belongs to another business');
    }
    const enquiry = await this.deps.repository.create({
      userId: auth.userId,
      businessId: business.id,
      offerId: offer?.id ?? null,
      message: body.message,
    });
    if (!enquiry) throw AppError.notFound('Enquiry not found');
    await this.deps.jobs.add('notify', {
      dedupeKey: `enquiry-${enquiry.publicId}`,
      type: 'account',
      title: `New enquiry for ${business.name}`.slice(0, 150),
      body: body.message.slice(0, 200),
      audience: {
        kind: 'users',
        userIds: await this.deps.businessRepository.ownerIds(business.id),
      },
    });
    return toDto(enquiry);
  }

  async listMine(auth: AuthContext, query: PageQuery) {
    return this.page({ userId: auth.userId }, query);
  }

  async listForBusiness(businessId: string, query: PageQuery, auth: AuthContext) {
    const business = await this.deps.businesses.requireOwned(businessId, auth);
    return this.page({ businessId: business.id }, query);
  }

  async reply(id: string, reply: string, auth: AuthContext) {
    const enquiry = await this.deps.repository.find(id);
    if (!enquiry?.business) throw AppError.notFound('Enquiry not found');
    await this.deps.businesses.requireOwned(enquiry.business.publicId, auth);
    if (enquiry.status !== 'open') throw AppError.conflict('You have already replied');
    await enquiry.update({ reply, repliedAt: new Date(), status: 'replied' });
    await this.deps.jobs.add('notify', {
      dedupeKey: `enquiry-reply-${id}`,
      type: 'account',
      title: `${enquiry.business.name} replied`.slice(0, 150),
      body: reply.slice(0, 200),
      data: { screen: 'enquiries', id },
      audience: { kind: 'users', userIds: [enquiry.userId] },
    });
    return toDto(enquiry);
  }

  private async page(where: Parameters<EnquiryRepository['list']>[0], query: PageQuery) {
    const page = toPage(await this.deps.repository.list(where, query), query.limit, byId);
    return { ...page, items: page.items.map(toDto) };
  }
}

const toDto = (row: Enquiry) => ({
  id: row.publicId,
  businessId: row.business!.publicId,
  businessName: row.business!.name,
  customerName: row.user!.fullName,
  offerTitle: row.offer?.title ?? null,
  message: row.message,
  reply: row.reply,
  status: row.status,
  createdAt: row.createdAt.toISOString(),
  repliedAt: row.repliedAt?.toISOString() ?? null,
});

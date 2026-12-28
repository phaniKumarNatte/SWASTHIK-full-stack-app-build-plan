import { z } from 'zod';
import { pageOf, pageQuery, timestamp } from '../../common/http/schemas';

export const enquiryDto = z
  .object({
    id: z.string(),
    businessId: z.string(),
    businessName: z.string(),
    customerName: z.string(),
    offerTitle: z.string().nullable(),
    message: z.string(),
    reply: z.string().nullable(),
    status: z.enum(['open', 'replied', 'closed']),
    createdAt: timestamp,
    repliedAt: timestamp.nullable(),
  })
  .meta({ id: 'Enquiry' });

export const enquiryPage = pageOf(enquiryDto, 'EnquiryPage');
export const enquiryQuery = pageQuery;

const message = z.string().trim().min(2, 'Write a message').max(1000);

export const createEnquiryBody = z.object({
  businessId: z.uuid(),
  offerId: z.uuid().nullable().default(null),
  message,
});
export type CreateEnquiryBody = z.output<typeof createEnquiryBody>;

export const replyBody = z.object({ reply: message });
export type ReplyBody = z.output<typeof replyBody>;

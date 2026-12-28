import { ApiRouter } from '../../common/http/api-router';
import { idParams } from '../../common/http/schemas';
import type { RateLimiter } from '../../common/middleware/rate-limit';
import type { EnquiryController } from './enquiry.controller';
import * as v from './enquiry.validation';

export function enquiryRoutes(c: EnquiryController, limiter: RateLimiter): ApiRouter {
  const api = new ApiRouter('Enquiries');
  api.post('/enquiries', {
    summary: 'Ask a business a question',
    access: 'user',
    body: v.createEnquiryBody,
    response: v.enquiryDto,
    status: 201,
    before: [limiter({ name: 'enquiries', windowMs: 60 * 60_000, max: 20 })],
    handler: c.create,
  });
  api.get('/enquiries', {
    summary: 'My enquiries',
    access: 'user',
    query: v.enquiryQuery,
    response: v.enquiryPage,
    handler: c.listMine,
  });
  api.get('/business/businesses/:id/enquiries', {
    summary: 'Enquiries sent to my business',
    access: 'business.operate',
    params: idParams,
    query: v.enquiryQuery,
    response: v.enquiryPage,
    handler: c.listForBusiness,
  });
  api.post('/business/enquiries/:id/reply', {
    summary: 'Reply to an enquiry',
    access: 'business.operate',
    params: idParams,
    body: v.replyBody,
    response: v.enquiryDto,
    handler: c.reply,
  });
  return api;
}

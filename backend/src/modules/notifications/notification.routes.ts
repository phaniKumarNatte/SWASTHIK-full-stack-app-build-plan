import { ApiRouter } from '../../common/http/api-router';
import { idParams, pageQuery } from '../../common/http/schemas';
import type { NotificationController } from './notification.controller';
import * as v from './notification.validation';

export function notificationRoutes(c: NotificationController): ApiRouter {
  const api = new ApiRouter('Notifications');
  const access = 'user' as const;
  api.get('/notifications', {
    summary: 'My notifications',
    access,
    query: pageQuery,
    response: v.notificationPage,
    handler: c.list,
  });
  api.get('/notifications/unread-count', {
    summary: 'Number of unread notifications',
    access,
    response: v.unreadDto,
    handler: c.unread,
  });
  api.post('/notifications/read-all', {
    summary: 'Mark everything as read',
    access,
    handler: c.readAll,
  });
  api.post('/notifications/:id/read', {
    summary: 'Mark one notification as read',
    access,
    params: idParams,
    handler: c.read,
  });
  api.post('/admin/notifications', {
    summary: 'Send an announcement',
    access: 'notifications.send',
    body: v.broadcastBody,
    status: 202,
    handler: c.broadcast,
  });
  return api;
}

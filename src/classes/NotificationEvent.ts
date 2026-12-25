import { Notification } from '@/classes/Notification';

export class NotificationEvent {
  uuid: string;
  notifications: Notification[];

  /**
   * @param service service sent as AMQP message property (app_id), used when a notification doesn't specify its own
   */
  constructor(uuid: string, notifications: any[], service?: string) {
    this.uuid = uuid;
    this.notifications = notifications.map((n) => Notification.initFromEventOrFail(n, service));
  }

  /**
   * Builds the event from a message consumed from the notifications queue
   * @param service AMQP app_id property, default service of the notifications
   */
  public static initFromMessageOrFail(data: unknown, service?: string) {
    const { uuid, notifications } = (data ?? {}) as any;
    if (!Array.isArray(notifications)) throw new Error('notifications must be an array');
    return new NotificationEvent(uuid, notifications, service);
  }
}

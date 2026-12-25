import type { ConsumeMessage } from 'amqplib';
import { NotificationEvent } from '@/classes/NotificationEvent';
import { notify } from '@/services/notify';
import { ack, nack } from '@/utils/mq';

export async function consumeNotificationEvent(msg: ConsumeMessage) {
  let notificationEvent: NotificationEvent;

  try {
    notificationEvent = NotificationEvent.initFromMessageOrFail(
      JSON.parse(msg.content.toString()),
      msg.properties.appId,
    );
  } catch {
    return nack(msg, false, false); // malformed
  }

  try {
    await notify(notificationEvent);
    ack(msg);
  } catch (e) {
    console.error(`Error processing event ${notificationEvent.uuid}`, e);
    return nack(msg, false, true); // retry
  }
}

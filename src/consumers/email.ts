import type { ConsumeMessage } from 'amqplib';
import { EmailData } from '@/classes/EmailData';
import { ChannelEnum } from '@/enums/ChannelEnum';
import { handleEmail } from '@/services/emailHandler';
import { publish } from '@/services/publisher';
import { ack, getChannelDelayQueueName, nack } from '@/utils/mq';

export async function consumeEmailEvent(msg: ConsumeMessage) {
  let emailData: EmailData;

  try {
    emailData = EmailData.initFromMessageOrFail(JSON.parse(msg.content.toString()));
  } catch {
    return nack(msg, false, false); // malformed
  }

  try {
    const result = await handleEmail(emailData);
    if (result === 'dead') return nack(msg);
    if (result !== 'ack') {
      await publish({
        ...emailData,
        routingKey: getChannelDelayQueueName(ChannelEnum.EMAIL, result.retry),
      });
    }
    ack(msg);
  } catch (e) {
    // transient failure (db/broker down): requeue, bounded by the queue x-delivery-limit
    console.error('Email consumer failed, requeueing', e);
    nack(msg, false, true);
  }
}

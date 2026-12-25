import {
  type Channel,
  type ChannelModel,
  type ConfirmChannel,
  type ConsumeMessage,
  connect,
  type Options,
} from 'amqplib';
import { RETRY_DELAYS_SEC } from '@/classes/NotificationLog';
import { consumeEmailEvent } from '@/consumers/email';
import { consumeNotificationEvent } from '@/consumers/notification';
import { ChannelEnum } from '@/enums/ChannelEnum';
import { RoutingKeyMap } from '@/enums/RoutingKeyEnum';
import { getConfig } from '@/utils/config';

export const NOTIFY_MQ_QUEUE = 'nmq';
export const NOTIFY_MQ_DLQ = 'nmq_dlq';

export const EXCHANGE = 'nmq';
export const EMAIL_QUEUE = RoutingKeyMap.get(ChannelEnum.EMAIL);
export const EMAIL_DLQ = 'nmq_email.dlq';

export let channel: ConfirmChannel;

const PREFETCH = 10;

//build queues for emails delayed retries
const EMAIL_DELAY_QUEUES = RETRY_DELAYS_SEC.filter((s) => s > 0).map((seconds) => ({
  name: getChannelDelayQueueName(ChannelEnum.EMAIL, seconds),
  args: {
    'x-queue-type': 'quorum',
    'x-message-ttl': seconds * 1000, //the message stays in the queue without consumers, at the end of the TTL is sent back to the EMAIL_QUEUE for another attempt, if it fails again it is pushed to the next delay/deadletter queue
    'x-dead-letter-exchange': '',
    'x-dead-letter-routing-key': EMAIL_QUEUE,
  },
}));

export const AMQP_TOPOLOGY = {
  exchanges: [
    { name: EXCHANGE, type: 'direct', options: { durable: true } },
    { name: EXCHANGE, type: 'direct', options: { durable: true } },
  ],
  queues: [
    {
      name: NOTIFY_MQ_QUEUE,
      args: {
        'x-queue-type': 'quorum',
        'x-dead-letter-exchange': '',
        'x-dead-letter-routing-key': NOTIFY_MQ_DLQ,
      },
    },
    { name: NOTIFY_MQ_DLQ, args: { 'x-queue-type': 'quorum' } },
    {
      name: EMAIL_QUEUE,
      args: {
        'x-queue-type': 'quorum',
        'x-dead-letter-exchange': '',
        'x-dead-letter-routing-key': EMAIL_DLQ,
        'x-delivery-limit': 4,
      },
    },
    { name: EMAIL_DLQ, args: { 'x-queue-type': 'quorum' } },
    ...EMAIL_DELAY_QUEUES,
  ],
  bindings: [
    { exchange: EXCHANGE, queue: NOTIFY_MQ_QUEUE, routingKey: NOTIFY_MQ_QUEUE },
    { exchange: EXCHANGE, queue: EMAIL_QUEUE, routingKey: EMAIL_QUEUE },
    ...EMAIL_DELAY_QUEUES.map((q) => ({ exchange: EXCHANGE, queue: q.name, routingKey: q.name })),
  ],
  consumers: [
    { queue: NOTIFY_MQ_QUEUE, execute: consumeNotificationEvent },
    { queue: EMAIL_QUEUE, execute: consumeEmailEvent },
  ],
};

export async function initAMQP() {
  const connection = await connect(getConnectionOptions());
  // confirm channel: publish() resolves only once the broker has taken the message
  channel = await connection.createConfirmChannel();

  //idempotent topology creation
  await assertAMQPTopology(channel);

  await channel.prefetch(PREFETCH);

  //register consumers
  await registerConsumers(channel);

  channel.publish(EXCHANGE, 'pincopallo', Buffer.from('Lorem ispum'))

  //register connection events-listeners
  // no auto-reconnect: exit and let the container restart the service
  connection.on('error', (e) => console.error(e));
  connection.on('close', () => process.exit(1));

  //handle shutdown
  process.once('SIGTERM', () => shutAMQP(channel, connection));
  process.once('SIGINT', () => shutAMQP(channel, connection));
}

export function getChannelDelayQueueName(channel: ChannelEnum, delay: number) {
  if (delay < 1) {
    return `${RoutingKeyMap.get(channel)}`;
  }

  return `${RoutingKeyMap.get(channel)}.delay.${String(delay).padStart(6, '0')}`;
}

export function ack(msg: ConsumeMessage) {
  channel.ack(msg);
}

export function nack(msg: ConsumeMessage, allUpTo: boolean = false, requeue: boolean = false) {
  channel.nack(msg, allUpTo, requeue);
}

async function assertAMQPTopology(channel: Channel) {
  for (const exchange of AMQP_TOPOLOGY.exchanges) {
    await channel.assertExchange(exchange.name, exchange.type, exchange.options);
  }

  for (const queue of AMQP_TOPOLOGY.queues) {
    await channel.assertQueue(queue.name, { durable: true, arguments: queue.args });
  }

  for (const binding of AMQP_TOPOLOGY.bindings) {
    await channel.bindQueue(binding.queue, binding.exchange, binding.routingKey);
  }
}

async function registerConsumers(channel: Channel) {
  for (const consumer of AMQP_TOPOLOGY.consumers) {
    // msg is null when the broker cancels the consumer (e.g. queue deleted)
    await channel.consume(consumer.queue, (msg) => msg && consumer.execute(msg));
  }
}

async function shutAMQP(channel: Channel, connection: ChannelModel) {
  connection.removeAllListeners('close'); // a graceful close is not a crash
  await channel.close();
  await connection.close();
  process.exit(0);
}

function getConnectionOptions() {
  const config = getConfig<({ url?: string } & Options.Connect) | undefined>('amqp.connection');

  if (!config) {
    console.warn('AMQP configuration not found! Falling back to amqp://guest:guest@localhost:5672');
    return 'amqp://guest:guest@localhost:5672';
  }

  if (config.url) {
    return config.url;
  }

  return config;
}

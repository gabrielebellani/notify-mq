import {describe, it} from "node:test";
import assert from "node:assert";
import {AMQP_TOPOLOGY, EMAIL_QUEUE, getChannelDelayQueueName} from "@/utils/mq";
import {RETRY_DELAYS_SEC} from "@/classes/NotificationLog";
import {ChannelEnum} from "@/enums/ChannelEnum";

describe('AMQP topology', () => {
    const queueNames = AMQP_TOPOLOGY.queues.map(q => q.name)

    it('should bind only declared queues', () => {
        for (const b of AMQP_TOPOLOGY.bindings) {
            assert.ok(queueNames.includes(b.queue), b.queue)
            assert.equal(b.exchange, AMQP_TOPOLOGY.exchange.name)
        }
    })

    it('should dead-letter every delay queue back to the email queue', () => {
        const delayQueues = AMQP_TOPOLOGY.queues.filter(q => q.name.includes('.delay.')) as {args: Record<string, unknown>}[]
        assert.ok(delayQueues.length > 0)
        for (const q of delayQueues) {
            assert.equal(q.args['x-dead-letter-exchange'], '')
            assert.equal(q.args['x-dead-letter-routing-key'], EMAIL_QUEUE)
            assert.ok(Number(q.args['x-message-ttl']) > 0)
        }
    })

    it('should route every retry delay to a bound delay queue with that TTL', () => {
        for (const seconds of RETRY_DELAYS_SEC.filter(s => s > 0)) {
            const key = getChannelDelayQueueName(ChannelEnum.EMAIL, seconds)
            const binding = AMQP_TOPOLOGY.bindings.find(b => b.routingKey === key)
            assert.ok(binding, key)
            const queue = AMQP_TOPOLOGY.queues.find(q => q.name === binding.queue) as {args: Record<string, unknown>}
            assert.equal(queue.args['x-message-ttl'], seconds * 1000)
        }
    })

    it('should dead-letter declared targets only', () => {
        for (const q of AMQP_TOPOLOGY.queues) {
            const target = q.args['x-dead-letter-routing-key']
            if (target) assert.ok(queueNames.includes(target), target)
        }
    })
})

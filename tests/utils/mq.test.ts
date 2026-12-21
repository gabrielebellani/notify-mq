import {describe, it} from "node:test";
import assert from "node:assert";
import {AMQP_TOPOLOGY, EMAIL_QUEUE} from "@/utils/mq";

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

    it('should dead-letter declared targets only', () => {
        for (const q of AMQP_TOPOLOGY.queues) {
            const target = q.args['x-dead-letter-routing-key']
            if (target) assert.ok(queueNames.includes(target), target)
        }
    })
})

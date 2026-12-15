import {describe, it, mock, beforeEach} from "node:test";
import assert from "node:assert";
import type {IOutgoingMessage} from "@/interfaces/IOutgoingMessage";

const IN_APP_UUID = '0193a0c0-0000-7000-8000-000000000001'

const publish = mock.fn((_: IOutgoingMessage) => {})
mock.module('@/services/publisher', {namedExports: {publish}})
mock.module('@/services/history', {
    namedExports: {storeBulk: async (data: any[]) => data.map(() => ({uuid: IN_APP_UUID}))}
})
const {notify} = await import('@/services/notify')
const {NotificationEvent} = await import('@/classes/NotificationEvent')

const email = {recipients: {to: 'user@test.it'}}

describe('notify', () => {
    beforeEach(() => publish.mock.resetCalls())

    it('should publish one email message on the email routing key, linked to the stored in-app', async () => {
        await notify(new NotificationEvent('e1', [
            {type: 'welcome', target_id: 'u1', channels: ['in_app', 'email'], email, payload: {a: 1}},
        ]))

        assert.equal(publish.mock.callCount(), 1)
        const msg = publish.mock.calls[0].arguments[0] as any
        assert.equal(msg.routingKey, 'email')
        assert.equal(msg.meta.in_app_id, IN_APP_UUID)
        assert.deepStrictEqual(msg.params, {a: 1})
        assert.equal('routingKey' in JSON.parse(JSON.stringify(msg)), false, 'routing key must not end up in the body')
    })

    it('should not publish notifications without the email channel', async () => {
        await notify(new NotificationEvent('e2', [{type: 'welcome', target_id: 'u1', channels: ['in_app']}]))
        assert.equal(publish.mock.callCount(), 0)
    })
})

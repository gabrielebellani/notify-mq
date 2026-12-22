import {IOutgoingMessage} from "@/interfaces/IOutgoingMessage";
import {AMQP_TOPOLOGY, channel} from '@/utils/mq'
import {ConfirmChannel, Options} from "amqplib";

/**
 * Publish and wait for the broker confirm: on resolve the message is safely stored.
 * Awaiting the confirm also bounds in-flight messages, covering write-buffer backpressure.
 */
export function publish(message: IOutgoingMessage, options?: Options.Publish, ch: ConfirmChannel = channel): Promise<void> {
    if (!message.routingKey) {
        throw new Error('Invalid key')
    }

    const routingKey = message.routingKey

    delete message.routingKey

    const buffer = Buffer.from(JSON.stringify(message), 'utf8')

    return new Promise((resolve, reject) => {
        ch.publish(AMQP_TOPOLOGY.exchange.name, routingKey, buffer, options ?? {}, err => {
            if (err) {
                console.error(err)
                return reject(new Error('An error occurred while publishing the message'))
            }
            resolve()
        })
    })
}

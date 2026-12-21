import {IOutgoingMessage} from "@/interfaces/IOutgoingMessage";
import {AMQP_TOPOLOGY, channel} from '@/utils/mq'
import {Channel} from "amqplib";

export function publish(message: IOutgoingMessage, options?: any, ch?: Channel) {
    if (!message.routingKey) {
        throw new Error('Invalid key')
    }

    if (!ch) {
        ch = channel
    }

    try {
        const buffer = Buffer.from(JSON.stringify(message), 'utf8')
        ch.publish(AMQP_TOPOLOGY.exchange.name, message.routingKey, buffer, options)
    } catch (e) {
        console.error(e)
        throw new Error('An error occurred while publishing the message')
    }
}
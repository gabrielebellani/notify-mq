import {IOutgoingMessage} from "@/interfaces/IOutgoingMessage";
import {AMQP_TOPOLOGY, channel} from '@/utils/mq'
import {Channel} from "amqplib";

export function publish(message: IOutgoingMessage, options?: any, ch?: Channel) {
    console.log(message.routingKey)
    if (!message.routingKey) {
        throw new Error('Invalid key')
    }

    if (!ch) {
        ch = channel
    }

    try {
        const buffer = Buffer.from(JSON.stringify(message), 'utf8')
        const published = ch.publish(AMQP_TOPOLOGY.exchange.name, message.routingKey, buffer, options)
        if (!published) {
            throw new Error()
        }

    } catch (e) {
        console.error(e)
        throw new Error('An error occurred while publishing the message')
    }


}
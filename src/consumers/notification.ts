import {ConsumeMessage} from "amqplib";
import {ack, nack} from "@/utils/mq";
import {NotificationEvent} from "@/classes/NotificationEvent";
import {notify} from "@/services/notify";

export async function consumeNotificationEvent(msg: ConsumeMessage) {
    let notificationEvent: NotificationEvent

    try {
        notificationEvent = NotificationEvent.initFromMessageOrFail(JSON.parse(msg.content.toString()))
    } catch {
        return nack(msg, false, false) // malformed
    }

    try{
        await notify(notificationEvent)
        ack(msg)
    }catch (e) {
        console.error(`Error processing event ${notificationEvent.uuid}`, e)
        return nack(msg, false, true) // retry
    }
}
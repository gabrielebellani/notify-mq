import {storeBulk} from "@/services/history";
import {ChannelEnum} from "@/enums/ChannelEnum";
import {NotificationEvent} from "@/classes/NotificationEvent";
import {Notification} from "@/classes/Notification";
import {publish} from "@/services/publisher";

/**
 * Called by the consumer of the external queue that carries events sent from the actual notification producer.
 */
export async function notify(event: NotificationEvent) {
    /** currently just a draft structure of the function */
    const notifications = event.notifications

    //bulk store in app notifications, emails link to them through the generated uuid
    const inApp = notifications.filter(n => n.channels.includes(ChannelEnum.IN_APP))
    const stored = await storeBulk(inApp)
    inApp.forEach((n, idx) => {
        n.uuid = stored[idx].uuid
    })

    await queueEmails(event.uuid, notifications)

    //...same flow for other channels
}

/**
 * Queue notifications that require email channel to email MQ queue
 * @param eventUuid
 * @param notifications
 */
async function queueEmails(eventUuid: string, notifications: Notification[]) {
    for (const n of notifications.filter(n => n.channels.includes(ChannelEnum.EMAIL))) {
        const emailData = n.toEmailData()
        if (!emailData) {
            //todo log issues with data format
            console.warn('Issue with data format')
            continue
        }
        await publish(emailData)
    }
}

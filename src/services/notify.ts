import {storeBulk} from "@/services/history";
import {ChannelEnum} from "@/enums/ChannelEnum";
import {NotificationEvent} from "@/classes/NotificationEvent";
import {Notification} from "@/classes/Notification";
import {publish} from "@/services/publisher";

/**
 * Called by the consumer of the external queue that carries event sent from the actual notification producer
 */
export async function notify(event: NotificationEvent) {
    /** currently just a draft structure of the function */
    const notifications = event.notifications

    //validate incoming event

    //log reception/rejection of the event

    //call channel flows

    //bulk store in app notifications, emails link to them through the generated uuid
    const inApp = notifications.filter(n => n.channels.includes(ChannelEnum.IN_APP))
    const stored = await storeBulk(inApp)
    inApp.map((n, idx) => n.uuid = stored[idx].uuid)

    //queue email notifications
    queueEmails(notifications)

    //...same flow for other channels

}

function queueEmails(notifications: Notification[]) {
    //queue notifications that require email channel to email MQ queue
    notifications
        .filter(n => n.channels.includes(ChannelEnum.EMAIL))
        .forEach(n => {
            const emailData = n.toEmailData()
            if (emailData) {
                publish(emailData)
            } else {
                //todo log issues with data format
            }
        })
}
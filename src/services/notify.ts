import {storeBulk} from "@/services/history";
import {ChannelEnum} from "@/enums/ChannelEnum";
import {v7 as uuidv7} from 'uuid';
import {NotificationEvent} from "@/classes/NotificationEvent";
import {Notification} from "@/classes/Notification";

/**
 * Called by the consumer of the external queue that carries event sent from the actual notification producer
 */
export async function notify(event: NotificationEvent) {
    /** currently just a draft structure of the function */
    const notifications = event.notifications

    //validate incoming event

    //log reception/rejection of the event

    //call channel flows

    //bulk store in app notifications
    await storeBulk(
        notifications.filter(
            (n, idx) => {
                if (n.channels.includes(ChannelEnum.IN_APP)) {
                    notifications[idx].uuid = uuidv7()
                    return true
                }
                return false
            }
        )
    )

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
                // return queue()
            } else {
                //todo log rejected queue
            }
        })
}
import {Notification} from "@/classes/Notification";

export class NotificationEvent {
    uuid: string
    notifications: Notification[]

    /**
     * @param service service sent as AMQP message property (app_id), used when a notification doesn't specify its own
     */
    constructor(uuid: string, notifications: any[], service?: string) {
        this.uuid = uuid;
        this.notifications = notifications.map(n => Notification.initFromEventOrFail(n, service));
    }
}

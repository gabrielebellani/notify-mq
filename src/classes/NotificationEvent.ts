import {Notification} from "@/classes/Notification";

export class NotificationEvent {
    uuid: string
    notifications: Notification[]

    constructor(uuid: string, notifications: any[]) {
        this.uuid = uuid;
        this.notifications = notifications.map(n => Notification.initFromEventOrFail(n));
    }
}
import {handleEmail} from "@/services/emailHandler";
import {publish} from "@/services/publisher";
import {EmailData} from "@/classes/EmailData";
import {EMAIL_DLQ, getChannelDelayQueueName} from "@/utils/mq";
import {ChannelEnum} from "@/enums/ChannelEnum";
import {RETRY_DELAYS_SEC} from "@/classes/NotificationLog";

export async function consumeEmailEvent(data: any) {

    const message = data.msg as EmailData

    const result = await handleEmail(message)
    if(result === 'ack'){
        return;
    }
    if(result === 'dead'){
        publish({...message, routingKey: EMAIL_DLQ})
        return;
    }

    publish({...message, routingKey: getChannelDelayQueueName(ChannelEnum.EMAIL, RETRY_DELAYS_SEC[result.log.attempt])})
}
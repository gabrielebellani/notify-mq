import {ChannelEnum} from "@/enums/ChannelEnum";
import {ack, getChannelDelayQueueName, nack} from "@/utils/mq";
import {EmailData} from "@/classes/EmailData";
import {handleEmail} from "@/services/emailHandler";
import {publish} from "@/services/publisher";
import {ConsumeMessage} from "amqplib";

export async function consumeEmailEvent(msg: ConsumeMessage) {

    let emailData: EmailData

    try {
        emailData = EmailData.initFromMessageOrFail(JSON.parse(msg.content.toString()))
    } catch {
        return nack(msg, false, false) // malformed
    }

    try {
        const result = await handleEmail(emailData)
        if (result === 'dead') return nack(msg)
        if (result !== 'ack') {
            await publish({...emailData, routingKey: getChannelDelayQueueName(ChannelEnum.EMAIL, result.retry)})
        }
        ack(msg)
    } catch {
        nack(msg, false, true)
    }

}
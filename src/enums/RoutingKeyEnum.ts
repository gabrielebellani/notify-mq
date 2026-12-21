import {ChannelEnum} from "@/enums/ChannelEnum";
import {EMAIL_QUEUE} from "@/utils/mq";

class StringMap<K> extends Map<K, string> {
    override get(key: K): string {
        return super.get(key) ?? ''
    }
}

export const RoutingKeyMap = new StringMap<ChannelEnum>([
    [ChannelEnum.EMAIL, EMAIL_QUEUE],
    [ChannelEnum.PUSH, 'nmq_push'],
])

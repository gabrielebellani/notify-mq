import {ChannelEnum} from "@/enums/ChannelEnum";

class StringMap<K> extends Map<K, string> {
    override get(key: K): string {
        return super.get(key) ?? ''
    }
}

export const RoutingKeyMap = new StringMap<ChannelEnum>([
    [ChannelEnum.EMAIL, 'nmq_email'],
    [ChannelEnum.PUSH, 'nmq_push'],
])

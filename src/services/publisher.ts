import {IOutgoingMessage} from "@/interfaces/IOutgoingMessage";

export function publish(message: IOutgoingMessage){
    //TODO: implement
    console.log(message.routingKey)
    if(!message.routingKey){
        throw new Error('Invalid key')
    }
    throw new Error('Not connected')
}
import nodemailer, {type Transporter} from "nodemailer";
import {getConfig} from "@/utils/config";
import {render} from "@/templating/compiler";
import type {EmailData} from "@/classes/EmailData";

let transporter: Transporter | undefined

export async function send(data: EmailData) {
    const html = await render(data.type, data.params ?? {}, data.meta?.locale, data.meta?.extension)

    return getTransporter().sendMail({
        from: data.from,
        to: data.recipients.to,
        cc: data.recipients.cc,
        subject: data.subject,
        html,
    })
}

function getTransporter() {
    if (transporter) return transporter

    const config = getConfig('smtp') as {
        host: string,
        port: number,
        username?: string,
        password?: string,
        'use-ssl'?: boolean
    } | undefined

    if (!config) throw new Error('Missing smtp configuration')

    transporter = nodemailer.createTransport({
        host: config.host,
        port: Number(config.port),
        secure: Boolean(config['use-ssl']),
        auth: config.username ? {user: config.username, pass: config.password} : undefined,
    })
    return transporter
}

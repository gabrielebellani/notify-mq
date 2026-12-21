import nodemailer, {SentMessageInfo, type Transporter} from "nodemailer";
import {getConfig} from "@/utils/config";
import {EmailData, getDefaultSender} from "@/classes/EmailData";
import {loadTemplate} from "@/templating/loader";
import {ChannelEnum} from "@/enums/ChannelEnum";
import {logFailedAttempt, logSent} from "@/services/logger";
import type {NotificationLog} from "@/classes/NotificationLog";
import {SMTPConfig} from "@/types/SMTPConfig";
import {publish} from "@/utils/mq";

let transporter: Transporter | undefined

export async function send(data: EmailData, log: NotificationLog) {
    let info: SentMessageInfo
    try {
        const emailTemplate = await loadTemplate(data.type, data.service, ChannelEnum.EMAIL, data.meta?.locale, data.meta?.extension)
        emailTemplate.render(data.params)

        info = await getTransporter().sendMail({
            from: data.from ?? getDefaultSender(data.service),
            to: data.recipients.to,
            cc: data.recipients.cc,
            subject: data.subject || emailTemplate.getEmailSubject(),
            html: emailTemplate.html(),
        })
    } catch (e) {
        await logFailedAttempt(log, e as Error)
        throw e
    }

    await logSent(log)
    return info
}

function getTransporter() {
    if (transporter) return transporter

    const config = getConfig<SMTPConfig | undefined>('smtp')

    if (!config) throw new Error('Missing smtp configuration')

    transporter = nodemailer.createTransport({
        host: config.host,
        port: Number(config.port),
        secure: Boolean(config['use-ssl']),
        auth: config.username ? {user: config.username, pass: config.password} : undefined,
    })
    return transporter
}

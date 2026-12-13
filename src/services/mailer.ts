import nodemailer, {type Transporter} from "nodemailer";
import {getConfig} from "@/utils/config";
import {EmailData} from "@/classes/EmailData";
import {loadTemplate} from "@/templating/loader";
import {ChannelEnum} from "@/enums/ChannelEnum";
import {createLog, logFailedAttempt, logSent} from "@/services/logger";

let transporter: Transporter | undefined

export async function send(data: EmailData) {
    const emailTemplate = await loadTemplate(data.type, data.service, ChannelEnum.EMAIL, data.meta?.locale, data.meta?.extension)
    emailTemplate.render(data.params)

    const log = await createLog(ChannelEnum.EMAIL, data.service, data.type, data.params, data.meta, data.meta?.in_app_id ?? null)

    try {
        const info = await getTransporter().sendMail({
            from: data.from,
            to: data.recipients.to,
            cc: data.recipients.cc,
            subject: data.subject || emailTemplate.getEmailSubject(),
            html: emailTemplate.html(),
        })
        await logSent(log)
        return info
    } catch (e) {
        // the caller (email queue consumer) decides whether to retry, based on log.hasReachedMaxAttempts()
        await logFailedAttempt(log, e as Error)
        throw e
    }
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

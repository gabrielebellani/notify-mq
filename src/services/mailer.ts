import nodemailer, { type SentMessageInfo, type Transporter } from 'nodemailer';
import { type EmailData, getDefaultSender } from '@/classes/EmailData';
import type { NotificationLog } from '@/classes/NotificationLog';
import { ChannelEnum } from '@/enums/ChannelEnum';
import { logFailedAttempt, logSent } from '@/services/logger';
import { loadTemplate, type TemplateExtension } from '@/templating/loader';
import type { SMTPConfig } from '@/types/SMTPConfig';
import { getConfig } from '@/utils/config';

let transporter: Transporter | undefined;

export async function send(data: EmailData, log: NotificationLog) {
  let info: SentMessageInfo;
  try {
    const emailTemplate = await loadTemplate(
      data.type,
      data.service,
      ChannelEnum.EMAIL,
      data.meta?.locale,
      data.meta?.extension,
    );
    emailTemplate.render(data.params);

    info = await getTransporter().sendMail({
      from: data.from ?? getDefaultSender(data.service),
      to: data.recipients.to,
      cc: data.recipients.cc,
      subject: data.subject || emailTemplate.getEmailSubject(),
      ...(isHtml(data.meta?.extension)
        ? { html: emailTemplate.html() }
        : { text: emailTemplate.html() }),
    });
  } catch (e) {
    await logFailedAttempt(log, e as Error);
    throw e;
  }

  await logSent(log);
  return info;
}

function isHtml(ext?: TemplateExtension) {
  return !ext || ext === 'hbs' || ext === 'html';
}

function getTransporter() {
  if (transporter) return transporter;

  const config = getConfig<SMTPConfig | undefined>('smtp');

  if (!config) throw new Error('Missing smtp configuration');

  transporter = nodemailer.createTransport({
    host: config.host,
    port: Number(config.port),
    secure: Boolean(config['use-ssl']),
    auth: config.username ? { user: config.username, pass: config.password } : undefined,
  });
  return transporter;
}

import type { ChannelEnum } from '@/enums/ChannelEnum';
import { loadTemplate, type TemplateExtension } from '@/templating/loader';

export async function render(
  type: string,
  service: string,
  channel: ChannelEnum,
  bag: object,
  locale?: string | null,
  ext?: TemplateExtension,
) {
  return (await loadTemplate(type, service, channel, locale, ext)).render(bag);
}

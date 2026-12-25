import assert from 'node:assert';
import * as fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { ChannelEnum } from '@/enums/ChannelEnum';
import { loadTemplate, loadTemplateFile } from '@/templating/loader';

describe('loadTemplate', () => {
  it('should fail if the template is not found', async () => {
    await assert.rejects(
      loadTemplateFile('test', 'svc', './private/doesntexist', ChannelEnum.EMAIL, null),
    );
  });

  it('should return the template content', async () => {
    /* mock */
    const actualContent = 'Hello {{ world }}!';
    fs.writeFileSync('./private/test.hbs', actualContent);

    await loadTemplateFile('test', 'svc', './private/test', ChannelEnum.EMAIL, null);

    /* de-mock */
    fs.rmSync('./private/test.hbs');
  });

  it('should fail if the localized template is not found and the base one does not exist ', async () => {
    await assert.rejects(
      loadTemplateFile('test', 'svc', './private/test', ChannelEnum.EMAIL, 'fr'),
    );
  });

  it('should return the localized template if it is found ', async () => {
    /* mock */
    const actualContent = 'Hola {{ world }}!';
    fs.writeFileSync('./private/test.es.hbs', actualContent);

    const content = (
      await loadTemplateFile('test', 'svc', './private/test', ChannelEnum.EMAIL, 'es')
    )
      .render({})
      .html();
    assert.equal(actualContent.replace('{{ world }}', ''), content);

    /* de-mock */
    fs.rmSync('./private/test.es.hbs');
  });

  it('should return the base template if the localized one does not exist ', async () => {
    /* mock */
    const actualContent = 'Hello {{ world }}!';
    fs.writeFileSync('./private/test.hbs', actualContent);

    const content = (
      await loadTemplateFile('test', 'svc', './private/test', ChannelEnum.EMAIL, 'es')
    )
      .render({})
      .html();
    assert.equal(actualContent.replace('{{ world }}', ''), content);

    /* de-mock */
    fs.rmSync('./private/test.hbs');
  });

  it('should prefer the locale+channel template over the locale one', async () => {
    fs.writeFileSync('./private/test.es.hbs', 'locale');
    fs.writeFileSync('./private/test.es.email.hbs', 'locale+channel');
    try {
      const t = await loadTemplateFile('test', 'svc', './private/test', ChannelEnum.EMAIL, 'es');
      assert.equal(t.render({}).html(), 'locale+channel');
    } finally {
      fs.rmSync('./private/test.es.hbs');
      fs.rmSync('./private/test.es.email.hbs');
    }
  });

  it('should fail on an empty template', async () => {
    fs.writeFileSync('./private/test.hbs', '');
    try {
      await assert.rejects(
        loadTemplateFile('test', 'svc', './private/test', ChannelEnum.EMAIL, null),
        /between 1 byte and 3MB/,
      );
    } finally {
      fs.rmSync('./private/test.hbs');
    }
  });

  it('should ignore a locale that could escape the templates dir', async () => {
    await assert.rejects(
      loadTemplateFile('test', 'svc', './private/test', ChannelEnum.EMAIL, '../../etc/passwd'),
      /Template not found/,
    );
  });

  it('should use the service directory from config, falling back to templates.dir', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nmq-svc-'));
    fs.writeFileSync(`${dir}/hi.hbs`, 'service');
    global.config = {
      ...global.config,
      templates: { dir: './private' },
      services: { svc: { templates: dir } },
    };
    try {
      assert.equal(
        (await loadTemplate('hi', 'svc', ChannelEnum.EMAIL)).render({}).html(),
        'service',
      );
      await assert.rejects(loadTemplate('hi', 'other', ChannelEnum.EMAIL), /Template not found/);
    } finally {
      fs.rmSync(dir, { recursive: true });
    }
  });

  it('should reject a type that is not dot-separated words', async () => {
    await assert.rejects(
      loadTemplate('../etc/passwd', 'svc', ChannelEnum.EMAIL, null),
      /Invalid template type/,
    );
    await assert.rejects(
      loadTemplate('/etc/passwd', 'svc', ChannelEnum.EMAIL, null),
      /Invalid template type/,
    );
  });
});

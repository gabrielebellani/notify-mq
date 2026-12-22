import assert from 'node:assert';
import { describe, it } from 'node:test';
import { Template } from '@/classes/Template';
import { ChannelEnum } from '@/enums/ChannelEnum';
import { extractParts } from '@/templating/extractors';

describe('extractParts links', () => {
  it('should read html links from url_* elements and keep them in the body', () => {
    const html =
      '<p>Hi</p><a id="url_browser" href="https://app.test/n/1">Open</a><span id="url_app">myapp://n/1</span>';
    const { links, body } = extractParts(html, 'html');
    assert.deepStrictEqual(links, { browser: 'https://app.test/n/1', app: 'myapp://n/1' });
    assert.match(body, /id="url_browser"/);
  });

  it('should read markdown reference definitions and keep them in the body', () => {
    const { links, body, subject } = extractParts(
      '# Hi\n[Open][url_browser]\n\n[url_browser]: https://app.test/n/1\n[url_app]: myapp://n/1',
      'md',
    );
    assert.equal(subject, 'Hi');
    assert.deepStrictEqual(links, { browser: 'https://app.test/n/1', app: 'myapp://n/1' });
    assert.match(body, /\[url_browser]: https/);
  });

  it('should read txt link lines and remove them from the body', () => {
    const { links, body, subject } = extractParts(
      '[Subject]: Hi\n[url_app]: myapp://n/1\nBody text\n[url_browser]: /n/1',
      'txt',
    );
    assert.equal(subject, 'Hi');
    assert.deepStrictEqual(links, { app: 'myapp://n/1', browser: '/n/1' });
    assert.equal(body, 'Body text\n');
  });

  it('should return no links when the template has none', () => {
    assert.deepStrictEqual(extractParts('plain', 'txt').links, {});
  });
});

describe('Template.getLinks', () => {
  it('should drop links made unsafe by the rendered params', () => {
    const template = new Template(
      't',
      'svc',
      null,
      ChannelEnum.PUSH,
      'txt',
      't.txt',
      '[url_browser]: {{ link }}\n[url_app]: myapp://n/1\nHi',
    );
    assert.deepStrictEqual(template.render({ link: 'javascript:alert(1)' }).getLinks(), {
      app: 'myapp://n/1',
    });
  });
});

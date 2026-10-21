import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from 'cheerio';
import { sourceHtml, integratedHtml, designSources } from '../scripts/design-pages.js';

for (const page of Object.keys(designSources)) {
  test(`${page}: original styles and SVG artwork are reused exactly`, () => {
    const source = load(sourceHtml(page)),
      app = load(integratedHtml(page));
    const styles = source('style')
      .toArray()
      .map((el) => source(el).text());
    const integratedStyles = app('style')
      .toArray()
      .map((el) => app(el).text());
    for (const style of styles)
      assert.ok(integratedStyles.includes(style), 'Original CSS was altered');
    const rendered = app('svg')
      .toArray()
      .map((el) => app.html(el));
    for (const el of source('svg').toArray())
      assert.ok(rendered.includes(source.html(el)), 'Original SVG missing');
    assert.equal(app('body').attr('class'), source('body').attr('class'));
    assert.equal(app('body').attr('style'), source('body').attr('style'));
    assert.equal(app('body').attr('data-page'), page);
  });
}

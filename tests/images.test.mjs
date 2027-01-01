import test from 'node:test';
import assert from 'node:assert/strict';
import { responsiveImage, wikimediaVariant, isWikimediaThumb, socialImageFallback } from '../src/lib/images.mjs';

const hero = 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/89/Airliners_Adelaide_2024_%2801%29.jpg/500px-Airliners_Adelaide_2024_%2801%29.jpg';

test('hero srcset offers only allowed Wikimedia widths 500/960/1280', () => {
  const { src, srcSet } = responsiveImage(hero, [500, 960, 1280], 960);
  assert.match(src, /\/960px-/);
  assert.match(srcSet, /\/500px-[^ ]+ 500w/);
  assert.match(srcSet, /\/960px-[^ ]+ 960w/);
  assert.match(srcSet, /\/1280px-[^ ]+ 1280w/);
  assert.doesNotMatch(srcSet, /\/(640|800|1024)px-/);
});

test('thumb.wikimedia.org inline images also upgrade', () => {
  const inline = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7a/Aircraft.jpg/500px-Aircraft.jpg';
  assert.equal(isWikimediaThumb(inline), true);
  assert.match(wikimediaVariant(inline, 1280), /\/1280px-/);
});

test('cards stay efficient with 500/960 only', () => {
  const { src, srcSet } = responsiveImage(hero, [500, 960], 500);
  assert.match(src, /\/500px-/);
  assert.doesNotMatch(srcSet, /1280w/);
});

test('local supplied and non-Wikimedia images pass through unchanged', () => {
  assert.deepEqual(responsiveImage('/images/articles/example.svg'), {
    src: '/images/articles/example.svg',
    srcSet: undefined
  });
  assert.deepEqual(responsiveImage('https://example.com/hero.jpg'), {
    src: 'https://example.com/hero.jpg',
    srcSet: undefined
  });
  assert.deepEqual(responsiveImage(undefined), { src: undefined, srcSet: undefined });
});

test('literal commas are encoded so srcset cannot split inside a URL', () => {
  const comma = 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f2/Aer_Lingus,_EI-LRC.jpg/500px-Aer_Lingus,_EI-LRC.jpg';
  const { srcSet } = responsiveImage(comma, [500, 960], 500);
  assert.doesNotMatch(srcSet, /Aer_Lingus,/);
  assert.match(srcSet, /Aer_Lingus%2C/);
});

test('broken card images fall back to the own-domain social image', () => {
  const handler = socialImageFallback('indigo-kannur-dubai');
  assert.match(handler, /this\.onerror=null/);
  assert.match(handler, /removeAttribute\('srcset'\)/);
  assert.match(handler, /\/social\/indigo-kannur-dubai\.jpg/);
});

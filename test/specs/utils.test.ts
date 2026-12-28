import { User } from '@frenfit-types';
import { decodeUser } from '@sdk/friend';
import { upgradeToHttps } from '@support/utils';

describe('upgradeToHttps', () => {
  test('upgrades an http:// URL to https://', () => {
    expect(upgradeToHttps('http://i.imgur.com/n07MmDc.jpg')).toEqual('https://i.imgur.com/n07MmDc.jpg');
  });

  test('upgrades an uppercase HTTP:// scheme', () => {
    expect(upgradeToHttps('HTTP://example.com/preview.jpg')).toEqual('https://example.com/preview.jpg');
  });

  test('leaves an https:// URL untouched', () => {
    expect(upgradeToHttps('https://example.com/preview.jpg')).toEqual('https://example.com/preview.jpg');
  });

  test.each(['data:image/jpeg;base64,/9j/4AAQ', '/images/preview.jpg', '//example.com/preview.jpg', ''])(
    'leaves non-http URLs untouched: %s',
    url => {
      expect(upgradeToHttps(url)).toEqual(url);
    },
  );
});

describe('decodeUser', () => {
  const user = (overrides: Partial<User>): User =>
    Object.assign(
      {
        fullName: 'Test User',
        id: 1,
        username: 'testuser',
      },
      overrides,
    );

  test('upgrades an http:// avatarUrl to https://', () => {
    expect(decodeUser(user({ avatarUrl: 'http://i.imgur.com/n07MmDc.jpg' })).avatarUrl).toEqual(
      'https://i.imgur.com/n07MmDc.jpg',
    );
  });

  test('leaves an https:// avatarUrl untouched', () => {
    expect(decodeUser(user({ avatarUrl: 'https://example.com/avatar.jpg' })).avatarUrl).toEqual(
      'https://example.com/avatar.jpg',
    );
  });

  test('leaves an absent avatarUrl absent', () => {
    expect(decodeUser(user({})).avatarUrl).toBeUndefined();
  });
});

import { User } from '@frenfit-types';
import { decodeUser } from '@sdk/friend';
import configuration, { configure } from '@sdk/support/configuration';
import { upgradeToHttps } from '@support/utils';

const defaults = { ...configuration };

afterEach(() => {
  configure(defaults);
});

const user = (overrides: Partial<User>): User =>
  Object.assign(
    {
      fullName: 'Test User',
      id: 1,
      username: 'testuser',
    },
    overrides,
  );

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

describe('upgradeToHttps gating', () => {
  test('does not upgrade when the SDK talks over http://', () => {
    configure({ frenfitAddress: 'http://localhost:8081/frenfit' });

    expect(upgradeToHttps('http://i.imgur.com/n07MmDc.jpg')).toEqual('http://i.imgur.com/n07MmDc.jpg');
    expect(decodeUser(user({ avatarUrl: 'http://i.imgur.com/n07MmDc.jpg' })).avatarUrl).toEqual(
      'http://i.imgur.com/n07MmDc.jpg',
    );
  });

  test('upgrades when the SDK talks over https://', () => {
    configure({ frenfitAddress: 'https://frenfit.local.gkops.net/frenfit' });

    expect(upgradeToHttps('http://i.imgur.com/n07MmDc.jpg')).toEqual('https://i.imgur.com/n07MmDc.jpg');
  });
});

describe('decodeUser', () => {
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

  test('decodes html entities in fullName', () => {
    expect(decodeUser(user({ fullName: 'ॐM&agrave;ximo&Omega;, bello' })).fullName).toEqual('ॐMàximoΩ, bello');
  });

  test('decodes numeric html entities in fullName', () => {
    expect(decodeUser(user({ fullName: 'Jos&#233; &#x1F525;' })).fullName).toEqual('José 🔥');
  });
});

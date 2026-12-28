import { EntryLink, LinkType } from '@frenfit-types';
import { decodeLink } from '@sdk/feed';

const link = (overrides: Partial<EntryLink>): EntryLink =>
  Object.assign(
    {
      address: 'https://example.com/article',
      class: 'it.senape.ff.dto.EntryLinkDto',
      entryId: 1,
      id: 1,
      thumbnail: '',
      type: LinkType.Url,
    },
    overrides,
  );

describe('decodeLink', () => {
  test('clears the thumbnail when it merely repeats the link address', () => {
    const decoded = decodeLink(link({ address: 'https://krillion.io/', thumbnail: 'https://krillion.io/' }));
    expect(decoded.thumbnail).toEqual('');
  });

  test('clears the thumbnail when it is an embed page, not an image', () => {
    const decoded = decodeLink(
      link({
        address: 'https://www.youtube.com/watch?v=SHUvSffmLIQ',
        thumbnail: 'https://www.youtube.com/embed/SHUvSffmLIQ',
        type: LinkType.Video,
      }),
    );
    expect(decoded.thumbnail).toEqual('');
  });

  test('keeps an image thumbnail for a video link', () => {
    const decoded = decodeLink(
      link({
        address: 'https://www.youtube.com/watch?v=SHUvSffmLIQ',
        thumbnail: 'https://i.ytimg.com/vi/SHUvSffmLIQ/hqdefault.jpg',
        type: LinkType.Video,
      }),
    );
    expect(decoded.thumbnail).toEqual('https://i.ytimg.com/vi/SHUvSffmLIQ/hqdefault.jpg');
  });

  test('keeps the thumbnail variant of an image link', () => {
    const decoded = decodeLink(
      link({
        address: 'https://i.imgur.com/qfUhh5n.jpeg',
        thumbnail: 'http://i.imgur.com/qfUhh5nt.jpeg',
        type: LinkType.Image,
      }),
    );
    expect(decoded.thumbnail).toEqual('http://i.imgur.com/qfUhh5nt.jpeg');
  });

  test('keeps an image thumbnail with a query string', () => {
    const decoded = decodeLink(link({ thumbnail: 'https://i.imgur.com/zsO5M9B.jpg?1' }));
    expect(decoded.thumbnail).toEqual('https://i.imgur.com/zsO5M9B.jpg?1');
  });

  test('clears an empty thumbnail', () => {
    expect(decodeLink(link({})).thumbnail).toEqual('');
  });
});

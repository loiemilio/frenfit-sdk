import { EntryLink, LinkType, Message } from '@frenfit-types';
import { decodeEntry, decodeLink } from '@sdk/feed';
import configuration, { configure } from '@sdk/support/configuration';

const defaults = { ...configuration };

afterEach(() => {
  configure(defaults);
});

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

const message = (overrides: Partial<Message>): Message =>
  Object.assign(
    {
      bookmarked: false,
      class: 'it.senape.ff.dto.MessageDto',
      comments: [],
      commentsClosed: false,
      dateCreated: '2026-12-28T00:00:00Z',
      dislikers: [],
      dislikes: 0,
      id: 1,
      imported: false,
      lastUpdated: '2026-12-28T00:00:00Z',
      likers: [],
      likes: 0,
      links: [],
      myPreference: 0,
      providers: [],
      sender: { fullName: 'Test User', id: 1, username: 'testuser' },
      text: 'hello',
      totalComments: 0,
      visibility: 'public',
      isHidden: false,
    } as Message,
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

  test('keeps the thumbnail variant of an image link, upgraded to https://', () => {
    const decoded = decodeLink(
      link({
        address: 'https://i.imgur.com/qfUhh5n.jpeg',
        thumbnail: 'http://i.imgur.com/qfUhh5nt.jpeg',
        type: LinkType.Image,
      }),
    );
    expect(decoded.thumbnail).toEqual('https://i.imgur.com/qfUhh5nt.jpeg');
  });

  test('keeps an image thumbnail with a query string', () => {
    const decoded = decodeLink(link({ thumbnail: 'https://i.imgur.com/zsO5M9B.jpg?1' }));
    expect(decoded.thumbnail).toEqual('https://i.imgur.com/zsO5M9B.jpg?1');
  });

  test('clears an empty thumbnail', () => {
    expect(decodeLink(link({})).thumbnail).toEqual('');
  });

  test.each([
    { label: 'a malformed URL', thumbnail: 'not a url' },
    { label: 'a URL with spaces in the scheme', thumbnail: 'ht tp://example.com/preview.jpg' },
    { label: 'a relative path', thumbnail: '/images/preview.jpg' },
    { label: 'a protocol-relative URL', thumbnail: '//example.com/preview.jpg' },
    { label: 'a non-HTTP(S) scheme', thumbnail: 'ftp://example.com/preview.jpg' },
    { label: 'a local file', thumbnail: 'file:///tmp/preview.jpg' },
    { label: 'a data URI', thumbnail: 'data:image/jpeg;base64,/9j/4AAQ' },
  ])('clears a thumbnail that is $label', ({ thumbnail }) => {
    expect(decodeLink(link({ thumbnail })).thumbnail).toEqual('');
  });

  test.each([
    'https://example.com/article.html',
    'https://example.com/preview.pdf',
    'https://example.com/clip.mp4',
    'https://example.com/data.json',
    'https://example.com/feed.xml',
    'https://example.com/',
  ])('clears a non-image thumbnail: %s', thumbnail => {
    expect(decodeLink(link({ thumbnail })).thumbnail).toEqual('');
  });

  test.each([
    'https://example.com/preview.jpgx',
    'https://example.com/preview.jpeg2',
    'https://example.com/preview.png/',
    'https://example.com/preview.jpg.',
    'https://example.com.jpg/article',
  ])('clears a thumbnail with a lookalike extension: %s', thumbnail => {
    expect(decodeLink(link({ thumbnail })).thumbnail).toEqual('');
  });

  test('clears a thumbnail when the image extension only appears in the query string', () => {
    expect(decodeLink(link({ thumbnail: 'https://example.com/article?file=preview.jpg' })).thumbnail).toEqual('');
  });

  test('clears a thumbnail that repeats the address even when the address is an image', () => {
    const decoded = decodeLink(
      link({
        address: 'https://i.imgur.com/qfUhh5n.jpeg',
        thumbnail: 'https://i.imgur.com/qfUhh5n.jpeg',
        type: LinkType.Image,
      }),
    );
    expect(decoded.thumbnail).toEqual('');
  });

  test.each([
    { label: 'uppercase extension', thumbnail: 'https://example.com/preview.JPG' },
    { label: 'mixed-case extension', thumbnail: 'https://example.com/preview.JpEg' },
    { label: 'fragment after the extension', thumbnail: 'https://example.com/preview.webp#fragment' },
    { label: 'avif', thumbnail: 'https://example.com/preview.avif' },
    { label: 'bmp', thumbnail: 'https://example.com/preview.bmp' },
    { label: 'gif', thumbnail: 'https://example.com/preview.gif' },
    { label: 'svg', thumbnail: 'https://example.com/preview.svg' },
  ])('keeps an image thumbnail ($label)', ({ thumbnail }) => {
    expect(decodeLink(link({ thumbnail })).thumbnail).toEqual(thumbnail);
  });

  test('clears a missing thumbnail instead of throwing', () => {
    expect(decodeLink(link({ thumbnail: undefined as unknown as string })).thumbnail).toEqual('');
    expect(decodeLink(link({ thumbnail: null as unknown as string })).thumbnail).toEqual('');
  });

  test('does not mutate the input link and preserves other fields', () => {
    const input = link({ address: 'https://krillion.io/', thumbnail: 'https://krillion.io/' });
    const decoded = decodeLink(input);
    expect(decoded).not.toBe(input);
    expect(input.thumbnail).toEqual('https://krillion.io/');
    expect({ ...decoded, thumbnail: input.thumbnail }).toEqual(input);
  });

  test('upgrades an http:// image address and thumbnail to https://', () => {
    const decoded = decodeLink(
      link({
        address: 'http://i.imgur.com/qfUhh5n.jpeg',
        thumbnail: 'http://i.imgur.com/qfUhh5nt.jpeg',
        type: LinkType.Image,
      }),
    );
    expect(decoded.address).toEqual('https://i.imgur.com/qfUhh5n.jpeg');
    expect(decoded.thumbnail).toEqual('https://i.imgur.com/qfUhh5nt.jpeg');
  });

  test('upgrades an http:// thumbnail kept for a video link', () => {
    const decoded = decodeLink(
      link({
        address: 'https://www.youtube.com/watch?v=SHUvSffmLIQ',
        thumbnail: 'http://i.ytimg.com/vi/SHUvSffmLIQ/hqdefault.jpg',
        type: LinkType.Video,
      }),
    );
    expect(decoded.thumbnail).toEqual('https://i.ytimg.com/vi/SHUvSffmLIQ/hqdefault.jpg');
  });

  test('clears a thumbnail that only differs from the address by scheme', () => {
    const decoded = decodeLink(
      link({
        address: 'http://i.imgur.com/qfUhh5n.jpeg',
        thumbnail: 'https://i.imgur.com/qfUhh5n.jpeg',
        type: LinkType.Image,
      }),
    );
    expect(decoded.thumbnail).toEqual('');
  });

  test('does not upgrade image URLs when the SDK talks over http://', () => {
    configure({ frenfitAddress: 'http://localhost:8081/frenfit' });

    const decoded = decodeLink(
      link({
        address: 'http://i.imgur.com/qfUhh5n.jpeg',
        thumbnail: 'http://i.imgur.com/qfUhh5nt.jpeg',
        type: LinkType.Image,
      }),
    );
    expect(decoded.address).toEqual('http://i.imgur.com/qfUhh5n.jpeg');
    expect(decoded.thumbnail).toEqual('http://i.imgur.com/qfUhh5nt.jpeg');
  });

  test('leaves non-image link addresses as the server sent them', () => {
    expect(decodeLink(link({ address: 'http://example.com/article', thumbnail: '' })).address).toEqual(
      'http://example.com/article',
    );
    expect(
      decodeLink(
        link({
          address: 'http://www.youtube.com/watch?v=SHUvSffmLIQ',
          thumbnail: 'http://www.youtube.com/embed/SHUvSffmLIQ',
          type: LinkType.Video,
        }),
      ).address,
    ).toEqual('http://www.youtube.com/watch?v=SHUvSffmLIQ');
  });
});

describe('decodeEntry', () => {
  test('clears non-image thumbnails and keeps image ones across a mixed entry', () => {
    const decoded = decodeEntry(
      message({
        links: [
          link({ id: 1, address: 'https://krillion.io/', thumbnail: 'https://krillion.io/' }),
          link({
            id: 2,
            address: 'https://www.youtube.com/watch?v=SHUvSffmLIQ',
            thumbnail: 'https://www.youtube.com/embed/SHUvSffmLIQ',
            type: LinkType.Video,
          }),
          link({
            id: 3,
            address: 'https://www.youtube.com/watch?v=SHUvSffmLIQ',
            thumbnail: 'https://i.ytimg.com/vi/SHUvSffmLIQ/hqdefault.jpg',
            type: LinkType.Video,
          }),
          link({
            id: 4,
            address: 'https://i.imgur.com/qfUhh5n.jpeg',
            thumbnail: 'http://i.imgur.com/qfUhh5nt.jpeg',
            type: LinkType.Image,
          }),
        ],
      }),
    );

    expect(decoded.links.map(({ id, thumbnail }) => ({ id, thumbnail }))).toEqual([
      { id: 1, thumbnail: '' },
      { id: 2, thumbnail: '' },
      { id: 3, thumbnail: 'https://i.ytimg.com/vi/SHUvSffmLIQ/hqdefault.jpg' },
      { id: 4, thumbnail: 'https://i.imgur.com/qfUhh5nt.jpeg' },
    ]);
  });

  test('does not mutate the original entry or its links', () => {
    const entry = message({
      links: [link({ address: 'https://krillion.io/', thumbnail: 'https://krillion.io/' })],
    });
    decodeEntry(entry);
    expect(entry.links[0].thumbnail).toEqual('https://krillion.io/');
  });

  test('tolerates an entry without links', () => {
    expect(decodeEntry(message({ links: undefined as unknown as Message['links'] })).links).toEqual([]);
  });

  test('tolerates an entry without comments', () => {
    expect(decodeEntry(message({ comments: undefined as unknown as Message['comments'] })).comments).toEqual([]);
  });
});

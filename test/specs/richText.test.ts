import type { Comment, Message } from '@frenfit-types';
import { decodeComment } from '@sdk/comment';
import { decodeEntry } from '@sdk/feed';
import configuration, { configure } from '@sdk/support/configuration';
import { parseRichText } from '@sdk/support/richText';

const defaults = { ...configuration };

afterEach(() => {
  configure(defaults);
});

const comment = (overrides: Partial<Comment>): Comment =>
  Object.assign(
    {
      blocked: false,
      class: 'it.senape.ff.dto.CommentDto',
      dateCreated: '2026-12-28T00:00:00Z',
      deleted: false,
      dislikers: [],
      dislikes: 0,
      entryId: 1,
      id: 1,
      likers: [],
      likes: 0,
      myPreference: 0,
      sender: { fullName: 'Test User', id: 1, username: 'testuser' },
      text: 'hello',
    } as Comment,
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

describe('parseRichText', () => {
  test('keeps plain text as a single segment', () => {
    expect(parseRichText('just words')).toEqual([{ text: 'just words' }]);
  });

  test('marks bold and italic markup', () => {
    expect(parseRichText('a <b>bold</b> and <i>italic</i> tail')).toEqual([
      { text: 'a ' },
      { text: 'bold', bold: true },
      { text: ' and ' },
      { text: 'italic', italic: true },
      { text: ' tail' },
    ]);
  });

  test('linkifies anchor tags, ignoring extra attributes', () => {
    expect(parseRichText('see <a href="https://krillion.io/" target="_blank">krillion</a> now')).toEqual([
      { text: 'see ' },
      { text: 'krillion', href: 'https://krillion.io/' },
      { text: ' now' },
    ]);
  });

  test('linkifies bare URLs and keeps trailing punctuation as plain text', () => {
    expect(parseRichText('fan-fiction https://www.deviantart.com/phill-art/gallery/44588634.')).toEqual([
      { text: 'fan-fiction ' },
      {
        text: 'https://www.deviantart.com/phill-art/gallery/44588634',
        href: 'https://www.deviantart.com/phill-art/gallery/44588634',
      },
      { text: '.' },
    ]);
  });

  test('linkifies www. and bare domains, adding an https scheme', () => {
    expect(parseRichText('go to www.example.com/a, or wafflegame.net/numberwaffle')).toEqual([
      { text: 'go to ' },
      { text: 'www.example.com/a', href: 'https://www.example.com/a' },
      { text: ', or ' },
      { text: 'wafflegame.net/numberwaffle', href: 'https://wafflegame.net/numberwaffle' },
    ]);
  });

  test('does not linkify email addresses', () => {
    expect(parseRichText('mail me at loi.emilio@gmail.com please')).toEqual([
      { text: 'mail me at loi.emilio@gmail.com please' },
    ]);
  });

  test('does not double-linkify URLs inside anchors', () => {
    expect(parseRichText('<a href="https://krillion.io/">https://krillion.io/</a>')).toEqual([
      { text: 'https://krillion.io/', href: 'https://krillion.io/' },
    ]);
  });

  test('turns line breaks and paragraphs into newlines', () => {
    expect(parseRichText('one<br>two<p>three</p>four')).toEqual([{ text: 'one\ntwothree\n\nfour' }]);
  });

  test('resolves relative hrefs against the early adopters base', () => {
    expect(parseRichText('<a href="fabz">Fabs</a>')).toEqual([
      { text: 'Fabs', href: 'https://www.frenf.it/earlyadopters/fabz' },
    ]);
  });
});

describe('structured text on decoded entries and comments', () => {
  test('decodeComment identifies links in comment text', () => {
    const decoded = decodeComment(
      comment({ text: 'Altra fan-fiction https://www.deviantart.com/phill-art/gallery/44588634' }),
    );

    expect(decoded.text).toEqual('Altra fan-fiction https://www.deviantart.com/phill-art/gallery/44588634');
    expect(decoded.segments).toEqual([
      { text: 'Altra fan-fiction ' },
      {
        text: 'https://www.deviantart.com/phill-art/gallery/44588634',
        href: 'https://www.deviantart.com/phill-art/gallery/44588634',
      },
    ]);
  });

  test('decodeEntry structures both the post text and its comments', () => {
    const decoded = decodeEntry(
      message({
        text: 'Play <a href="https://krillion.io/">Krillion</a> now',
        comments: [comment({ text: 'literally uplayable: https://imgur.com/a/fBbjoJd' })],
      }),
    );

    expect(decoded.segments).toEqual([
      { text: 'Play ' },
      { text: 'Krillion', href: 'https://krillion.io/' },
      { text: ' now' },
    ]);
    expect(decoded.comments[0].segments).toEqual([
      { text: 'literally uplayable: ' },
      { text: 'https://imgur.com/a/fBbjoJd', href: 'https://imgur.com/a/fBbjoJd' },
    ]);
  });
});

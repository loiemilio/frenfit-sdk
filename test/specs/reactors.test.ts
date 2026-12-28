import fetchMock from 'fetch-mock';

import { setAuthCookies } from '@sdk/auth';
import { retrieveReactors } from '@sdk/feed';
import endpoints from '@sdk/feed/endpoints';
import { parseReactors } from '@sdk/support/reactions';
import { randomString } from '@test/support/utils';

describe('reactors', () => {
  afterEach(() => {
    fetchMock.restore();
  });

  beforeEach(() => {
    setAuthCookies(randomString(), randomString());
  });

  it('parses a likers fragment into usernames and display names', () => {
    const html =
      '<a href="//www.frenf.it/earlyadopters/lamucci">LaMucci, Criceto di Satana, ugello intasato</a>, ' +
      '<a href="//www.frenf.it/earlyadopters/Neurotico">Neurotico</a>, ' +
      '<a href="//www.frenf.it/earlyadopters/peleno">peleno il cianciatore</a>';

    expect(parseReactors(html)).toEqual([
      { username: 'lamucci', displayName: 'LaMucci, Criceto di Satana, ugello intasato' },
      { username: 'Neurotico', displayName: 'Neurotico' },
      { username: 'peleno', displayName: 'peleno il cianciatore' },
    ]);
  });

  it('parses an empty fragment into no reactors', () => {
    expect(parseReactors('')).toEqual([]);
  });

  it('can retrieve the likers of an entry', async () => {
    const id = Math.ceil(Math.random() * 1000);

    fetchMock.post(
      endpoints.retrieveLikers.toString(),
      '<a href="//www.frenf.it/earlyadopters/fabz">Fabs</a>, <a href="//www.frenf.it/earlyadopters/loiemilio">loi</a>',
      {
        headers: {
          'X-Requested-With': 'XMLHttpRequest',
        },
      },
    );

    const reactors = await retrieveReactors(id, 'like', 'entry');
    expect(reactors).toEqual([
      { username: 'fabz', displayName: 'Fabs' },
      { username: 'loiemilio', displayName: 'loi' },
    ]);

    const body = fetchMock.calls()[0][1].body as URLSearchParams;
    expect(body.get('id')).toEqual(String(id));
    expect(body.get('retrieve')).toEqual('like');
    expect(body.get('type')).toEqual('entry');
  });

  it('can retrieve the dislikers of a comment', async () => {
    const id = Math.ceil(Math.random() * 1000);

    fetchMock.post(endpoints.retrieveLikers.toString(), '', {
      headers: {
        'X-Requested-With': 'XMLHttpRequest',
      },
    });

    const reactors = await retrieveReactors(id, 'dislike', 'comment');
    expect(reactors).toEqual([]);

    const body = fetchMock.calls()[0][1].body as URLSearchParams;
    expect(body.get('retrieve')).toEqual('dislike');
    expect(body.get('type')).toEqual('comment');
  });
});

import { decodeHTML } from 'entities';

import type { User } from '@frenfit-types';
import { ffetch } from '@support/client';
import { UnexpectedResponseException } from '@support/exceptions';
import { upgradeToHttps } from '@support/utils';

import endpoints from './endpoints';
import { FollowersResponse, HovercardResponse, ProfileResponse } from './types';
import { decodeUser } from './utils';
import feedEndpoints from '../feed/endpoints';

export * from './actions';
export default './endpoints';
export * from './utils';

export const getFriend = async (id: number) => {
  const response = await ffetch(endpoints.hovercard(id));
  const content = (await response.json()) as HovercardResponse;

  return {
    id,
    following: content.action === 'unfollow',
    fullName: decodeHTML(content.name),
    username: content.username,
    avatarUrl: upgradeToHttps(content.image),
  } as User;
};

export const getHovercard = async (id: number): Promise<HovercardResponse> => {
  const response = await ffetch(endpoints.hovercard(id));

  const hovercard = (await response.json()) as HovercardResponse;

  return Object.assign(hovercard, {
    bio: decodeHTML(hovercard.bio),
    image: upgradeToHttps(hovercard.image),
    name: decodeHTML(hovercard.name),
  });
};

const stripTags = (html: string) => decodeHTML(html.replace(/<[^>]*>/g, '')).trim();

export const getProfile = async (username: string): Promise<ProfileResponse> => {
  const response = await ffetch(endpoints.profile(username));
  const page = await response.text();

  const header = /<div class="media span9">(?<media>[\s\S]*?)<div class="span3">(?<stats>[\s\S]*?)<\/div>/.exec(
    page,
  )?.groups;
  if (!header) {
    throw new UnexpectedResponseException(response, {
      reason: `Page does not contain a user profile for ${username}`,
    });
  }

  const heading = /<h4 class="media-heading">(?<name>[\s\S]*?)<\/h4>(?<bio>[\s\S]*?)<br>/.exec(header.media)?.groups;
  const count = (label: string) => parseInt(new RegExp(`${label}:\\s*(\\d+)`).exec(header.stats)?.[1] ?? '0', 10);
  const id = /data-uid="(\d+)"/.exec(page)?.[1] ?? /var\s+userId\s*=\s*(\d+)/.exec(page)?.[1];
  const followButton = /class="btn[^"]*\s(un)?follow\s/.exec(page);
  const blockButton = /onclick="(un)?block\('\d+'\)"/.exec(page);

  return {
    id: id ? parseInt(id, 10) : undefined,
    username,
    fullName: stripTags(heading?.name ?? ''),
    avatarUrl: upgradeToHttps(/<img class="img64[^"]*" src="([^"]*)"/.exec(header.media)?.[1] ?? ''),
    bio: stripTags(heading?.bio ?? ''),
    locked: !!heading?.name.includes('private.png'),
    rssUrl: header.media.includes('alt="rss"') ? endpoints.rss(username).href : undefined,
    messages: count('Messages'),
    followers: count('Followers'),
    following: count('Following'),
    comments: count('Comments'),
    followed: followButton ? !!followButton[1] : undefined,
    blocked: blockButton ? !!blockButton[1] : undefined,
  };
};

export const listFollowers = async () => {
  const response = await ffetch(endpoints.followers);
  const content = (await response.json()) as FollowersResponse;

  return content.usersList.map(decodeUser);
};

export const listFollowing = async () => {
  const response = await ffetch(endpoints.following);
  const content = (await response.json()) as FollowersResponse;

  return content.usersList.map(decodeUser);
};

export const listFollowerRequests = async () => {
  const response = await ffetch(endpoints.followerRequests);
  const content = await response.text();

  const [newPart, ignoredPart] = content.split('id="ignoredRequests"');
  const pattern = /class="[^"]*card[^"]*"\s+id="(\d+)"/gm;
  const newMatches = [...newPart.matchAll(pattern)];
  const ignoredMatches = [...ignoredPart.matchAll(pattern)];

  const users = await Promise.all([...newMatches, ...ignoredMatches].map(([, id]) => getFriend(parseInt(id, 10))));

  return {
    newRequests: users.slice(0, newMatches.length).map(decodeUser),
    ignoredRequests: users.slice(newMatches.length).map(decodeUser),
  };
};

export const listFollowingRequests = async () => {
  const response = await ffetch(endpoints.followingRequests);
  const content = (await response.json()) as FollowersResponse;

  return content.usersList.map(decodeUser);
};

export const listBlocked = async (includeBlockedBy = false) => {
  if (includeBlockedBy) {
    const emptyRoomResponse = await ffetch(feedEndpoints.emptyRoom);
    const pageContent = await emptyRoomResponse.text();

    const pattern = /var\s+blockedIdList\s*=\s*(?<ids>\[[\d,\s]+\]);/gm;
    const match = pattern.exec(pageContent);
    if (!match?.groups?.ids) {
      throw new UnexpectedResponseException(emptyRoomResponse, {
        reason: 'Page does not contain blockedIdList list',
      });
    }

    const ids = JSON.parse(match.groups.ids) as number[];

    return await Promise.all(ids.map(getFriend));
  }
  const response = await ffetch(endpoints.blockedUsers);
  const content = (await response.json()) as FollowersResponse;

  return content.usersList.map(decodeUser);
};

import type { User } from '@frenfit-types';

export type FollowResponse = {
  id: number;
  privateFeed: boolean;
};

export type FollowerRequestActionResponse = {
  id: number;
}[];

export type FollowersResponse = {
  user: User;
  usersList: User[];
};

export type HovercardResponse = {
  action: 'follow' | 'unfollow';
  bio: string;
  image: string;
  name: string;
  username: string;
};

export type ProfileResponse = {
  id?: number;
  username: string;
  fullName: string;
  avatarUrl: string;
  bio: string;
  locked: boolean;
  rssUrl?: string;
  messages: number;
  followers: number;
  following: number;
  comments: number;
  followed?: boolean;
  blocked?: boolean;
};

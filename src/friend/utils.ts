import { decodeHTML } from 'entities';

import type { User } from '@frenfit-types';
import { upgradeToHttps } from '@support/utils';

export const decodeUser = (user: User): User =>
  Object.assign({}, user, {
    avatarUrl: user.avatarUrl ? upgradeToHttps(user.avatarUrl) : user.avatarUrl,
    fullName: decodeHTML(user.fullName),
  });

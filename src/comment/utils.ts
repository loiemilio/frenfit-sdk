import { decodeHTML } from 'entities';

import type { Comment } from '@frenfit-types';
import { decodeUser } from '@sdk/friend';
import { parseRichText } from '@support/richText';

export const decodeComment = (comment: Comment): Comment => {
  const text = decodeHTML(comment.text);

  return Object.assign({}, comment, {
    dislikers: (comment.dislikers || []).map(decodeUser),
    likers: (comment.likers || []).map(decodeUser),
    origin: comment.origin ? decodeHTML(comment.origin) : undefined,
    sender: decodeUser(comment.sender),
    text,
    segments: parseRichText(text),
  });
};

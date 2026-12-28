import { decodeHTML } from 'entities';

import { LinkType } from '@frenfit-types';
import type { EntryLink, Message, Recipient } from '@frenfit-types';
import { decodeComment } from '@sdk/comment';
import { decodeUser } from '@sdk/friend';
import { parseRichText } from '@support/richText';
import { upgradeToHttps } from '@support/utils';

const IMAGE_EXTENSIONS = ['.avif', '.bmp', '.gif', '.jpeg', '.jpg', '.png', '.svg', '.webp'];

// A thumbnail only counts as a preview image when it points at an image
// file. The server repeats the link address as `thumbnail` when there is
// no preview (plain Url links), and embed URLs (e.g. youtube.com/embed/…)
// are pages, not images, so both are cleared here.
const isImageUrl = (url: string): boolean => {
  try {
    const { pathname, protocol } = new URL(url);
    return (
      (protocol === 'http:' || protocol === 'https:') &&
      IMAGE_EXTENSIONS.some(extension => pathname.toLowerCase().endsWith(extension))
    );
  } catch {
    return false;
  }
};

export const decodeLink = (link: EntryLink): EntryLink => {
  // Only Image links load as subresources; other addresses are navigations.
  const address = link.type === LinkType.Image ? upgradeToHttps(link.address) : link.address;
  const thumbnail = link.thumbnail ? upgradeToHttps(link.thumbnail) : link.thumbnail;

  return Object.assign({}, link, {
    address,
    thumbnail: thumbnail && thumbnail !== address && isImageUrl(thumbnail) ? thumbnail : '',
  });
};

export const decodeEntry = (entry: Message): Message => {
  const text = decodeHTML(entry.text);

  return Object.assign({}, entry, {
    comments: (entry.comments || []).map(decodeComment),
    dislikers: (entry.dislikers || []).map(decodeUser),
    firstComment: entry.firstComment ? decodeComment(entry.firstComment) : undefined,
    lastComment: entry.lastComment ? decodeComment(entry.lastComment) : undefined,
    likers: (entry.likers || []).map(decodeUser),
    links: (entry.links || []).map(decodeLink),
    origin: entry.origin ? decodeHTML(entry.origin) : undefined,
    providers: entry.providers.map(decodeRecipient),
    sender: decodeUser(entry.sender),
    text,
    segments: parseRichText(text),
  });
};

export const decodeRecipient = (recipient: Recipient) =>
  Object.assign({}, recipient, {
    fullName: decodeHTML(recipient.fullName),
  });

import configuration from '@support/configuration';

export type RichTextSegment = {
  text: string;
  bold?: boolean;
  italic?: boolean;
  href?: string;
};

// Bare URLs in plain text: scheme, www., or a domain with a path (so a lone
// "wafflegame.net/numberwaffle" counts, an email or "e.g." does not)
const URL_PATTERN =
  /((?:https?:\/\/|www\.)[^\s<]+|(?<![\w@.])\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}(?:\/[^\s<]*)?)/gi;
const TAG = /<(\/?)([a-z][a-z0-9]*)\b([^>]*)>/gi;

const attribute = (attrs: string, name: string): string | undefined =>
  new RegExp(`${name}\\s*=\\s*["']([^"']*)["']`, 'i').exec(attrs)?.[1];

// Absolute URLs are kept as sent; fragments stay as-is; relative hrefs
// resolve against the early adopters base, as the server sends them
const resolveHref = (href: string): string => {
  if (/^(?:[a-z][a-z0-9+.-]*:|\/)/i.test(href) && !href.startsWith('//')) {
    return href;
  }
  try {
    return new URL(href, `${configuration.frenfitAddress}/${configuration.earlyAdoptersPath}`).href;
  } catch {
    return href;
  }
};

const isSameStyle = (a: RichTextSegment, b: RichTextSegment): boolean =>
  Boolean(a.bold) === Boolean(b.bold) && Boolean(a.italic) === Boolean(b.italic) && a.href === b.href;

// Turns entity-decoded post/comment HTML into structured segments, so
// consumers render and linkify without parsing HTML themselves
export const parseRichText = (decodedText: string): RichTextSegment[] => {
  const segments: RichTextSegment[] = [];
  const stack: { tag: string; style: Omit<RichTextSegment, 'text'> }[] = [];
  const current = (): Omit<RichTextSegment, 'text'> => stack[stack.length - 1]?.style ?? {};

  const push = (text: string) => {
    if (!text) return;
    const segment: RichTextSegment = { ...current(), text };
    const last = segments[segments.length - 1];
    if (last && isSameStyle(last, segment)) {
      last.text += text;
    } else {
      segments.push(segment);
    }
  };

  // Linkify bare URLs in plain text, but not inside an existing anchor
  const pushText = (text: string) => {
    if (!text || current().href) {
      push(text);
      return;
    }
    let last = 0;
    for (const match of text.matchAll(URL_PATTERN)) {
      push(text.slice(last, match.index));
      // A domain-like token directly followed by @ is an email, not a link
      if (text[match.index + match[0].length] === '@') {
        push(match[0]);
        last = match.index + match[0].length;
        continue;
      }
      let url = match[0];
      let trailing = '';
      const punctuation = /[.,;:!?)\]}"']+$/.exec(url);
      if (punctuation) {
        trailing = punctuation[0];
        url = url.slice(0, -punctuation[0].length);
      }
      segments.push({
        ...current(),
        href: /^https?:\/\//i.test(url) ? url : `https://${url}`,
        text: url,
      });
      push(trailing);
      last = match.index + match[0].length;
    }
    push(text.slice(last));
  };

  let last = 0;
  for (const match of decodedText.matchAll(TAG)) {
    pushText(decodedText.slice(last, match.index));
    last = match.index + match[0].length;

    const [, closing, rawTag, attrs] = match;
    const tag = rawTag.toLowerCase();

    if (tag === 'br') {
      push('\n');
    } else if (closing) {
      const index = stack.map(entry => entry.tag).lastIndexOf(tag);
      if (index !== -1) stack.length = index;
      if (tag === 'p' || tag === 'div') push('\n\n');
    } else if (tag === 'b' || tag === 'strong') {
      stack.push({ tag, style: { ...current(), bold: true } });
    } else if (tag === 'i' || tag === 'em') {
      stack.push({ tag, style: { ...current(), italic: true } });
    } else if (tag === 'a') {
      const href = attribute(attrs, 'href');
      if (href) stack.push({ tag, style: { ...current(), href: resolveHref(href) } });
    } else if (tag === 'img') {
      const alt = attribute(attrs, 'alt');
      if (alt) push(alt);
    }
  }
  pushText(decodedText.slice(last));

  return segments;
};

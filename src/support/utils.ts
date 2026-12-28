// The server returns http:// URLs for images (imgur, gravatar, pinimg, …).
// On an HTTPS page those load as mixed content, so rewrite them to https://
// where possible; other schemes and relative URLs are left untouched.
export const upgradeToHttps = (url: string): string => url.replace(/^http:\/\//i, 'https://');

export const awaiter = <T>(
  promise: () => Promise<T>,
  {
    successCallback,
    failureCallback,
  }: {
    successCallback?: (result: T) => unknown | undefined | null;
    failureCallback?: (e: Error) => unknown | undefined | null;
  } = {},
) => {
  promise().then(successCallback).catch(failureCallback);
};

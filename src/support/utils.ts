import configuration from '@support/configuration';

// The server returns http:// URLs for images (imgur, gravatar, pinimg, …).
// Those only load as mixed content when the client is talking to the SDK
// over HTTPS, so rewrite them to https:// in that case only; other schemes
// and relative URLs are left untouched.
export const upgradeToHttps = (url: string): string =>
  /^https:\/\//i.test(configuration.frenfitAddress) ? url.replace(/^http:\/\//i, 'https://') : url;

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

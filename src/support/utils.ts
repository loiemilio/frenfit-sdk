import configuration from '@support/configuration';

// Mixed content only matters when the SDK itself talks over HTTPS.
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

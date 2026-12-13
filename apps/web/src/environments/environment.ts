/**
 * Settings for the deployed app. The development build swaps this file for
 * environment.development.ts (see fileReplacements in project.json).
 * None of these values are secrets: the browser sees them anyway.
 */
export const environment = {
  /** The API and its short links live on their own host, behind Cloudflare. */
  apiBaseUrl: 'https://lnk.jamey.co',
};

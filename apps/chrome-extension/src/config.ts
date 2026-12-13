/**
 * Where the extension sends links. Keep this in step with host_permissions and connect-src in manifest.json:
 * Chrome only lets the popup call an origin the manifest names.
 */
export const config = {
  apiBaseUrl: 'https://lnk.jamey.co',
} as const;

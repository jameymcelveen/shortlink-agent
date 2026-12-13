/**
 * The few Chrome extension APIs the popup uses, typed by hand so the extension needs no extra package.
 * See https://developer.chrome.com/docs/extensions/reference/api/tabs#method-query
 */
declare namespace chrome.tabs {
  interface Tab {
    url?: string;
  }

  function query(queryInfo: {
    active: boolean;
    currentWindow: boolean;
  }): Promise<Tab[]>;
}

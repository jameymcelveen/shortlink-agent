import { config } from './config.js';
import {
  type PopupDeps,
  type PopupState,
  copyAgain,
  decidePending,
  shortenActiveTab,
} from './popup-state.js';
import { render } from './popup-view.js';
import { followColorScheme } from './theme.js';

/**
 * The popup does the whole job while it is open. Chrome lets an extension page call any origin listed in
 * host_permissions without CORS, so the API does not need the extension's origin in ShortLinks:WebOrigins.
 */
const deps: PopupDeps = {
  api: {
    baseUrl: config.apiBaseUrl,
    fetch: (input, init) => fetch(input, init),
  },
  activeTabUrl: async () =>
    (await chrome.tabs.query({ active: true, currentWindow: true }))[0]?.url,
  copy: (text) => navigator.clipboard.writeText(text),
};

followColorScheme(document.body, window);

const root = document.getElementById('app');
let state: PopupState = {
  kind: 'working',
  message: 'The agent is reading this page...',
};

function show(next: PopupState): void {
  state = next;
  if (root) {
    render(root, state, {
      approve: () => void settle(true),
      reject: () => void settle(false),
      copy: () => {
        if (state.kind === 'live') {
          void copyAgain(deps, state).then(show);
        }
      },
    });
  }
}

async function settle(approve: boolean): Promise<void> {
  if (state.kind !== 'pending') {
    return;
  }
  const link = state.link;
  show({ kind: 'working', message: approve ? 'Approving...' : 'Rejecting...' });
  show(await decidePending(deps, link, approve));
}

show(state);
void shortenActiveTab(deps).then(show);

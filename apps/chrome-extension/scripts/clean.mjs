// Empties the output folder so a file removed from src/ never lingers in the unpacked extension.
import { rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

rmSync(
  fileURLToPath(
    new URL('../../../dist/apps/chrome-extension', import.meta.url),
  ),
  {
    recursive: true,
    force: true,
  },
);

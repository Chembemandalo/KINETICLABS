import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';
import { execSync } from 'child_process';
import fs from 'fs';

try {
  const stdout = execSync('git diff HEAD~1 -- src/components/TrackingContent.tsx');
  fs.writeFileSync('git_revert_log.txt', 'DIFF:\n' + stdout.toString());
} catch (e) {
  fs.writeFileSync('git_revert_log.txt', 'ERROR: ' + e.message + '\n' + e.stack);
}

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});

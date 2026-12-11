import { spawnSync } from 'node:child_process';
import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, type Plugin } from 'vite';

function rebuildJavaOnChange(): Plugin {
  return {
    name: 'algolab-java-watch',
    apply: 'serve',
    handleHotUpdate({ file }) {
      if (file.endsWith('.java')) return [];
    },
    configureServer(server) {
      let debounce: ReturnType<typeof setTimeout> | undefined;
      const tooling = fileURLToPath(new URL('./tools/java/', import.meta.url));
      server.watcher.add(tooling);
      server.watcher.on('all', (event, path) => {
        if (
          !['add', 'change', 'unlink'].includes(event) ||
          (!path.endsWith('.java') && !path.startsWith(tooling))
        )
          return;
        clearTimeout(debounce);
        debounce = setTimeout(() => {
          const build = spawnSync(process.execPath, [`${tooling}build.mjs`], { stdio: 'inherit' });
          if (build.status === 0) {
            server.environments.client.moduleGraph.invalidateAll();
            server.ws.send({ type: 'full-reload', path: '*' });
          } else {
            const message = 'Java browser build failed. See the development server output.';
            server.ws.send({ type: 'error', err: { message, stack: '' } });
          }
        }, 100);
      });
      server.httpServer?.once('close', () => clearTimeout(debounce));
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), rebuildJavaOnChange()],
  server: { watch: { ignored: ['**/.build/**'] } },
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
});

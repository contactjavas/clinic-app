import { defineConfig, loadEnv, type Plugin } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import solid from '@solidjs/vite-plugin';

function patchSolidSubFetch(code: string): string | null {
  if (!code.includes('window.fetch = () => new MockPromise()')) return null;
  return code
    .replace(
      'window.fetch = () => new MockPromise();',
      'try { window.fetch = () => new MockPromise(); } catch {}'
    )
    .replace(
      'window.fetch = ogFetch;',
      'try { window.fetch = ogFetch; } catch {}'
    );
}

function safeSolidSubFetchPlugin(): Plugin {
  return {
    name: 'safe-solid-subfetch',
    enforce: 'pre',
    transform(code, id) {
      if (!id.includes('solid-js')) return null;
      const patched = patchSolidSubFetch(code);
      return patched ? { code: patched, map: null } : null;
    },
  };
}

export default defineConfig(({ command, mode }) => {
  if (command === 'serve' && mode === 'development') {
    const env = loadEnv(mode, process.cwd(), '');
    if (
      process.env.DEV_SKIP_AUTH_PASSCODE === undefined &&
      env.DEV_SKIP_AUTH_PASSCODE !== undefined
    ) {
      process.env.DEV_SKIP_AUTH_PASSCODE = env.DEV_SKIP_AUTH_PASSCODE;
    }
  }

  return {
    plugins: [
      safeSolidSubFetchPlugin(),
      tailwindcss(),
      solid({
      ssr: true,
      performanceTracks: false,
      start: {
        app: './App.tsx',
        document: './Document.tsx',
        clientSetup: './clientSetup.ts',
        nodeServer: true,
        renderMode: 'async',
      },
      serverFunctions: {
        filter: {
          include: '**/*.{ts,tsx,js,jsx}',
          exclude: ['node_modules/**', 'dist/**'],
        },
      },
    }),
  ],
  optimizeDeps: {
    rolldownOptions: {
      plugins: [
        {
          name: 'safe-solid-subfetch-rolldown',
          transform(code, id) {
            if (!id.includes('solid-js')) return null;
            const patched = patchSolidSubFetch(code);
            return patched ? { code: patched, map: null } : null;
          },
        },
      ],
    },
  },
  server: {
    port: 3000,
    host: '0.0.0.0',
    watch: {
      ignored: ['**/.agents/**', '**/README.md', '**/data/**'],
    },
  },
  ssr: {
    noExternal: ['lucide'],
  },
    build: {
      target: 'esnext',
    },
  };
});

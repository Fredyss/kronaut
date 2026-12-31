import { paraglideVitePlugin } from '@inlang/paraglide-js';
import { PARAGLIDE, PARAGLIDE_GROUPS } from '@kronaut/i18n/config';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

const api = process.env.KRONAUT_DEV_API ?? 'http://localhost:3000';

// i18n.ts awaits the English catalog at top level; without a hint the browser finds it only after the shell runs.
function preloadEnglish(): Plugin {
  return {
    name: 'kronaut:preload-en',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(_html, { bundle }) {
        const chunk = Object.values(bundle ?? {}).find(
          (output) => output.type === 'chunk' && output.name === 'en',
        );
        if (chunk === undefined) throw new Error('the English catalog chunk is missing');
        return [
          {
            tag: 'link',
            attrs: { rel: 'modulepreload', crossorigin: true, href: `/${chunk.fileName}` },
            injectTo: 'head',
          },
        ];
      },
    },
  };
}

const ROUTE_CATALOG = /paraglide-(\w+)\/(?:messages\/)?(en|sk|cs|registry)\.js$/;

// Locale modules are named after their file, so route catalogs would collide with the shell's en/sk/cs chunks.
function routeCatalog(id: string | null): string | null {
  const [, group = '', file] = ROUTE_CATALOG.exec(id ?? '') ?? [];
  if (!Object.hasOwn(PARAGLIDE_GROUPS, group)) return null;
  return `messages-${group}-${file === 'registry' ? 'en' : file}`;
}

// sk and cs stay dynamic entries; capturing them in a group leaves a re-export facade behind.
function routeEnglish(id: string): string | null {
  const name = routeCatalog(id);
  return name?.endsWith('-en') === true ? name : null;
}

export default defineConfig({
  plugins: [
    paraglideVitePlugin(PARAGLIDE),
    ...Object.values(PARAGLIDE_GROUPS).map((options) => paraglideVitePlugin(options)),
    react(),
    tailwindcss(),
    preloadEnglish(),
  ],
  build: {
    outDir: 'dist/web',
    sourcemap: false,
    assetsInlineLimit: 0,
    modulePreload: { polyfill: false },
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: routeEnglish },
            // A lazy page that shares router hooks with the shell otherwise splits them into many small chunks, each with its own wrapper.
            { name: 'router', test: /\/node_modules\/@tanstack\/(?:react-router|router-core)\// },
            { name: 'x-count', test: /\/packages\/compose\/src\/(?:count-x|tlds)\.ts/ },
            // Only the lazy pages that write need these, so they stay out of `data`, which is in the first load.
            {
              name: 'write-helpers',
              test: /\/src\/base\/api\/(?:field-errors|idempotency|keyed-write|retry|when-free|write-failure|write-key)\.ts$/,
              includeDependenciesRecursively: false,
            },
            // Split into their own files, these small modules each became a chunk with its own wrapper.
            {
              name: 'data',
              test: /\/src\/(base\/api\/|records\/posts\/(?:destinations|permissions|queries|refusal|reschedule|summary)\.ts|base\/locale\/(?:browser|formats?)\.ts|i18n\/route-messages\.ts|records\/analytics\/roles\.ts|base\/providers\/(?:icon|ui)\.tsx?|base\/ui\/(?:icon|logo)\.tsx|records\/(?:brands|groups)\/search\.ts|records\/channels\/status-label\.ts|content\/saved-texts\/saved-texts\.ts|(?:[^/]+\/)?[^/]+\/queries\.ts)/,
            },
            // Each lazy chunk adds an entry to the shell's preload map. A group takes in its dependencies by default, which here pulled 22 kB of shared code in.
            {
              name: 'standing',
              test: /\/src\/records\/standing-approvals\/(?:covered|notice|revoke-button|standing-row|writes)\.tsx?$/,
              includeDependenciesRecursively: false,
            },
            {
              name: 'consent',
              test: /\/src\/base\/providers\/tiktok\/(?!.*\.test\.)[^/]+\.tsx?$/,
              includeDependenciesRecursively: false,
            },
          ],
        },
        chunkFileNames: (chunk) =>
          `assets/${routeCatalog(chunk.facadeModuleId) ?? '[name]'}-[hash].js`,
      },
    },
  },
  server: {
    proxy: {
      '/v1': { target: api },
      '/oauth': { target: api },
    },
  },
});

import { defineConfig } from 'vite';
import fs from 'fs';
import path from 'path';

const buildTime = new Date().toISOString();

export default defineConfig({
  // Cloudflare serves from the root; GitHub Pages and dev keep /notfortnite/.
  base: process.env.CF_BUILD ? '/' : '/notfortnite/',
  resolve: {
    // keep a single copy of three when importing three/addons
    dedupe: ['three'],
  },
  define: {
    __CF_BUILD__: JSON.stringify(!!process.env.CF_BUILD),
    __BUILD_TIME__: JSON.stringify(buildTime),
  },
  plugins: [
    {
      name: 'stamp-sw',
      writeBundle() {
        const src = fs.readFileSync(path.resolve('public/sw.js'), 'utf8');
        const stamped = src.replace(
          "'notfortnite-v1'",
          `'notfortnite-${buildTime}'`
        );
        fs.writeFileSync(path.resolve('dist/sw.js'), stamped);
      },
    },
  ],
});

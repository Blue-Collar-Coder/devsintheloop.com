import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  site: 'https://devsintheloop.com',
  redirects: {
    '/all': { destination: '/episodes/', status: 301 },
  },
});

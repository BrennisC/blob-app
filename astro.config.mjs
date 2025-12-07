// @ts-check
import { defineConfig } from 'astro/config';
import  tailwind from '@tailwindcss/vite';

import icon from 'astro-icon';

// https://astro.build/config
export default defineConfig({
  vite: {
      plugins: [tailwind()],
  },

  integrations: [icon({
    iconDir: "src/icons",
  })],
});
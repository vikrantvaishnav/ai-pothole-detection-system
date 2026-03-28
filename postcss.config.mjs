import Module from 'node:module'

// Tailwind's cache-loader hook crashes on this Windows/Node combination.
Module.register = undefined

/** @type {import('postcss-load-config').Config} */
const config = {
  plugins: {
    '@tailwindcss/postcss': {},
  },
}

export default config

const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

/**
 * Metro configuration — ZenChess
 * Optimised for minimum bundle size and fast cold-start.
 *
 * @type {import('@react-native/metro-config').MetroConfig}
 */
const defaultConfig = getDefaultConfig(__dirname);

const config = {
  resolver: {
    /**
     * Blocklist — only exclude modules that are 100% unused in this app.
     *
     * ⚠️  Do NOT block react-native/Libraries/Network — that kills fetch().
     * ⚠️  Do NOT block ReactAndroid or ReactCommon — those are native glue.
     *
     * Safe exclusions:
     *   - iOS CLI platform (unused on Android builds)
     *   - Test infrastructure
     *   - Source maps (separate artefact, not needed in bundle)
     */
    blockList: [
      // iOS-only CLI platform module
      /node_modules\/@react-native-community\/cli-platform-ios\/.*/,

      // Dev-only test directories inside node_modules
      /node_modules\/.*\/__tests__\/.*/,
      /node_modules\/.*\/test\/.*/,
      /node_modules\/.*\/tests\/.*/,

      // Source maps — generated separately by Hermes, not bundled
      /.*\.map$/,

      // Storybook / Detox (not present but guard against accidental install)
      /node_modules\/@storybook\/.*/,
      /node_modules\/detox\/.*/,
    ],

    // Only resolve these extensions — drop mjs/cjs fallbacks Metro doesn't need
    sourceExts: ['js', 'jsx', 'ts', 'tsx', 'json'],
  },

  transformer: {
    /**
     * inlineRequires: true
     * Defers module evaluation until first use (tree-shaking effect).
     * React Native CLI enables this in production builds by default since RN 0.72;
     * setting it here makes it explicit and applies to all environments.
     */
    getTransformOptions: async () => ({
      transform: {
        experimentalImportSupport: false,
        inlineRequires: true,
      },
    }),

    // Strip source maps from the bundled output (Hermes generates them separately)
    productionSourcemap: false,
  },

  // Watchman optimisation — defer on Mercurial checkouts
  watcher: {
    watchman: {
      deferStates: ['hg.update'],
    },
    healthCheck: {
      enabled: true,
      threshold: 150,
    },
  },
};

module.exports = mergeConfig(defaultConfig, config);

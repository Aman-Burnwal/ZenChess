const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * @type {import('@react-native/metro-config').MetroConfig}
 */
const defaultConfig = getDefaultConfig(__dirname);

const config = {
  // Exclude unused modules from bundle
  resolver: {
    // Blocklist patterns for modules not used in the app
    blockList: [
      // Exclude iOS-specific modules
      /node_modules\/react-native\/Libraries\/Network\/.*/,
      /node_modules\/react-native\/ReactAndroid\/.*/,
      /node_modules\/react-native\/ReactCommon\/.*/,

      // Exclude unused native modules
      /node_modules\/react-native-iap\/.*/,
      /node_modules\/@react-native-community\/cli-platform-ios\/.*/,
      /node_modules\/@react-native-community\/cli\/.*/,

      // Exclude test files
      /node_modules\/.*\/__tests__\/.*/,
      /node_modules\/.*\/test\/.*/,
      /node_modules\/.*\/tests\/.*/,

      // Exclude source maps
      /.*\.map$/,
    ],

    // Only include necessary source extensions
    sourceExts: ['js', 'jsx', 'json', 'ts', 'tsx', 'cjs'],
  },

  // Optimize transformer
  transformer: {
    // Enable Babel caching
    cache: true,

    // Minify for release builds
    minifierPath: 'metro-react-native-babel-transformer',

    // Disable sourcemaps in production
    productionSourcemap: false,
  },

  // Optimize watcher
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

module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: [
    // Reanimated plugin must be last
    'react-native-reanimated/plugin',
  ],
  // Optimize for bundle size
  compact: true,
  comments: false,
};

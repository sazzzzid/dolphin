const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

config.resolver.assetExts.push('wasm');

// NativeWind uses 14px per rem on phones by default, which makes `h-12` 42px instead of 48.
module.exports = withNativeWind(config, { input: './global.css', inlineRem: 16 });

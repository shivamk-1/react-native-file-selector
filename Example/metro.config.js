/**
 * Metro configuration for React Native
 * https://github.com/facebook/react-native
 *
 * @format
 */

const path = require('path');
const exclusionList = require('metro-config/src/defaults/exclusionList');

module.exports = {
  watchFolders: [path.resolve(__dirname, '..')],
  resolver: {
    blockList: exclusionList([
      /.*\/android\/.*build\/.*/,
      /.*\/android\/\.gradle\/.*/,
      /.*\/ios\/build\/.*/,
    ]),
    extraNodeModules: new Proxy(
      {
        'react-native-file-selector': path.resolve(__dirname, '..'),
      },
      {
        get: (target, name) =>
          name in target
            ? target[name]
            : path.join(__dirname, 'node_modules', name),
      },
    ),
  },
  transformer: {
    getTransformOptions: async () => ({
      transform: {
        experimentalImportSupport: false,
        inlineRequires: true,
      },
    }),
  },
};

// electron-builder upstream has no loong64 support. Select the loong64-aware
// fork automatically when building for that architecture, while keeping the
// official package for all other targets.
const isLoong64 = process.env.LX_BUILD_ARCH === 'loong64' ||
  process.argv.some((arg) => arg === 'arch=loong64' || arg === '--loong64')

module.exports = isLoong64
  ? require('@loongdotjs/electron-builder')
  : require('electron-builder')

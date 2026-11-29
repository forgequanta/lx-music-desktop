// Build a loong64 AppImage from electron-builder's unpacked linux output.
//
// The loong64 electron-builder fork knows about the loong64 AppImage target,
// but the upstream `appimage-tools-runtime` tarball it downloads has no
// `runtime-loong64`. Use the loong64 appimagetool release directly instead.
const fs = require('fs')
const os = require('os')
const path = require('path')
const { execFileSync } = require('child_process')

const root = path.join(__dirname, '..')
const buildDir = path.join(root, 'build')
const { name, version } = require(path.join(root, 'package.json'))
const appDirName = process.argv[2] || fs.readdirSync(buildDir)
  .find((file) => file.startsWith('linux-loong64') &&
    fs.statSync(path.join(buildDir, file)).isDirectory())

if (!appDirName) throw new Error('No unpacked linux-loong64 app dir found in build/')
const appDirSrc = path.isAbsolute(appDirName) ? appDirName : path.join(buildDir, appDirName)

const toolDir = path.join(os.homedir(), '.cache', 'lx-music-loong64')
const tool = path.join(toolDir, 'appimagetool-loongarch64.AppImage')
fs.mkdirSync(toolDir, { recursive: true })
if (!fs.existsSync(tool)) {
  const url = 'https://github.com/loong64/appimagetool/releases/download/continuous/appimagetool-loongarch64.AppImage'
  console.log(`Downloading ${url}`)
  execFileSync('curl', ['-fL', '--retry', '3', '-o', tool, url], { stdio: 'inherit' })
  fs.chmodSync(tool, 0o755)
}

const appDir = path.join(buildDir, `${name}.AppDir`)
fs.rmSync(appDir, { recursive: true, force: true })
const appLib = path.join(appDir, 'usr', 'lib', name)
const binDir = path.join(appDir, 'usr', 'bin')
const iconDir = path.join(appDir, 'usr', 'share', 'icons', 'hicolor', '512x512', 'apps')
const desktopDir = path.join(appDir, 'usr', 'share', 'applications')
fs.mkdirSync(appLib, { recursive: true })
fs.mkdirSync(binDir, { recursive: true })
fs.mkdirSync(iconDir, { recursive: true })
fs.mkdirSync(desktopDir, { recursive: true })

fs.cpSync(appDirSrc, appLib, { recursive: true })
const executable = path.join(appLib, name)
fs.chmodSync(executable, 0o755)
const sandbox = path.join(appLib, 'chrome-sandbox')
if (fs.existsSync(sandbox)) fs.chmodSync(sandbox, 0o4755)

fs.symlinkSync(path.relative(binDir, executable), path.join(binDir, name))
fs.copyFileSync(path.join(root, 'resources', 'icons', '512x512.png'), path.join(iconDir, `${name}.png`))
fs.copyFileSync(path.join(root, 'resources', 'icons', '512x512.png'), path.join(appDir, `${name}.png`))

fs.writeFileSync(path.join(appDir, `${name}.desktop`), [
  '[Desktop Entry]',
  'Type=Application',
  'Name=LX Music',
  'Name[zh_CN]=LX Music',
  'Comment=一个免费的音乐查找助手',
  `Exec=${name} %U`,
  `Icon=${name}`,
  'Terminal=false',
  'Categories=Utility;AudioVideo;Audio;Player;Music;',
  'MimeType=x-scheme-handler/lxmusic;',
  'StartupNotify=false',
  '',
].join('\n'))
fs.copyFileSync(path.join(appDir, `${name}.desktop`), path.join(desktopDir, `${name}.desktop`))

fs.writeFileSync(path.join(appDir, 'AppRun'), [
  '#!/bin/sh',
  'HERE="$(dirname "$(readlink -f "$0")")"',
  `exec "$HERE/usr/lib/${name}/${name}" "$@"`,
  '',
].join('\n'), { mode: 0o755 })

const output = path.join(buildDir, `${name}_${version}_loong64.AppImage`)
fs.rmSync(output, { force: true })
execFileSync(tool, [appDir, output], {
  cwd: buildDir,
  env: { ...process.env, ARCH: 'loongarch64' },
  stdio: 'inherit',
})
console.log(`Created ${output}`)
fs.rmSync(appDir, { recursive: true, force: true })

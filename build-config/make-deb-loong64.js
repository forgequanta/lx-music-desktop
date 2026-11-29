// Build a loong64 .deb from electron-builder's unpacked linux output.
// electron-builder's own deb target requires `fpm`, which is not available on
// all LoongArch distributions, so we assemble the package with dpkg-deb.
const fs = require('fs')
const path = require('path')
const { execFileSync } = require('child_process')

const root = path.join(__dirname, '..')
const buildDir = path.join(root, 'build')
const { name, version } = require(path.join(root, 'package.json'))

const appDirName = process.argv[2] || fs.readdirSync(buildDir)
  .find((file) => file.startsWith('linux-loong64') &&
    fs.statSync(path.join(buildDir, file)).isDirectory())

if (!appDirName) throw new Error('No unpacked linux-loong64 app dir found in build/')
const appDir = path.isAbsolute(appDirName) ? appDirName : path.join(buildDir, appDirName)
const executable = path.join(appDir, name)
if (!fs.existsSync(executable)) throw new Error(`Missing app executable: ${executable}`)

const staging = path.join(buildDir, 'deb-staging')
fs.rmSync(staging, { recursive: true, force: true })
const debianDir = path.join(staging, 'DEBIAN')
const libDir = path.join(staging, 'usr', 'lib', name)
const binDir = path.join(staging, 'usr', 'bin')
const desktopDir = path.join(staging, 'usr', 'share', 'applications')
const iconDir = path.join(staging, 'usr', 'share', 'icons', 'hicolor', '512x512', 'apps')
for (const dir of [debianDir, libDir, binDir, desktopDir, iconDir]) {
  fs.mkdirSync(dir, { recursive: true })
}

fs.cpSync(appDir, libDir, { recursive: true })
fs.chmodSync(path.join(libDir, name), 0o755)
const sandbox = path.join(libDir, 'chrome-sandbox')
if (fs.existsSync(sandbox)) fs.chmodSync(sandbox, 0o4755)

fs.writeFileSync(path.join(debianDir, 'control'), [
  `Package: ${name}`,
  `Version: ${version}`,
  'Section: sound',
  'Priority: optional',
  'Architecture: loong64',
  'Maintainer: lyswhut <lyswhut@qq.com>',
  'Description: a free music search assistant',
  ' LX Music is a free music search assistant.',
  '',
].join('\n'))

fs.writeFileSync(path.join(binDir, name), [
  '#!/bin/sh',
  `exec /usr/lib/${name}/${name} "$@"`,
  '',
].join('\n'), { mode: 0o755 })

fs.writeFileSync(path.join(desktopDir, `${name}.desktop`), [
  '[Desktop Entry]',
  'Type=Application',
  'Name=LX Music',
  'Name[zh_CN]=LX Music',
  'Name[zh_TW]=LX Music',
  'Comment=一个免费的音乐查找助手',
  `Exec=${name} %U`,
  `Icon=${name}`,
  'Terminal=false',
  'Categories=Utility;AudioVideo;Audio;Player;Music;',
  'MimeType=x-scheme-handler/lxmusic;',
  'StartupNotify=false',
  '',
].join('\n'))

fs.copyFileSync(path.join(root, 'resources', 'icons', '512x512.png'), path.join(iconDir, `${name}.png`))

const debName = `${name}_${version}_loong64.deb`
const output = path.join(buildDir, debName)
execFileSync('dpkg-deb', ['--build', '--root-owner-group', staging, output], { stdio: 'inherit' })
console.log(`Created ${output}`)
fs.rmSync(staging, { recursive: true, force: true })

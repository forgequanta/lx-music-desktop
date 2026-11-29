// Install dependencies for a native loong64 build.
//
// The loong64 Electron binary is published by darkyzhou/electron-loong64.
// `@electron-internal/extract-zip` (used by electron's install.js) has no
// loong64 prebuild, so download and extract the archive ourselves.
const fs = require('fs')
const os = require('os')
const path = require('path')
const { execFileSync } = require('child_process')

const root = path.join(__dirname, '..')
const pkg = require(path.join(root, 'package.json'))
const version = pkg.devDependencies.electron.replace(/^[^\d]*/, '')
const arch = 'loong64'
const electronDir = path.join(root, 'node_modules', 'electron')
const distDir = path.join(electronDir, 'dist')
const cacheDir = path.join(os.homedir(), '.cache', 'electron-loong64')
const zipName = `electron-v${version}-linux-${arch}.zip`
const zipPath = path.join(cacheDir, zipName)
const url = `https://github.com/darkyzhou/electron-loong64/releases/download/v${version}/${zipName}`

if (!fs.existsSync(path.join(root, 'node_modules', '.package-lock.json'))) {
  console.log('Installing npm dependencies (scripts skipped, native modules handled below)...')
  execFileSync('npm', ['install', '--ignore-scripts', '--no-audit', '--no-fund'], {
    cwd: root,
    stdio: 'inherit',
  })
}

fs.mkdirSync(cacheDir, { recursive: true })
if (!fs.existsSync(zipPath)) {
  console.log(`Downloading ${url}`)
  execFileSync('curl', ['-fL', '--retry', '3', '-o', zipPath, url], { stdio: 'inherit' })
}

console.log(`Extracting ${zipName} to ${distDir}`)
fs.mkdirSync(distDir, { recursive: true })
execFileSync('unzip', ['-q', '-o', zipPath, '-d', distDir], { stdio: 'inherit' })
fs.writeFileSync(path.join(electronDir, 'path.txt'), 'electron')
fs.chmodSync(path.join(distDir, 'electron'), 0o755)

const sqliteLib = path.join(root, 'build-config', 'lib', 'better_sqlite3_linux-loong64.node')
const sqliteTargetDir = path.join(root, 'node_modules', 'better-sqlite3', 'build', 'Release')
if (fs.existsSync(sqliteLib)) {
  fs.mkdirSync(sqliteTargetDir, { recursive: true })
  fs.copyFileSync(sqliteLib, path.join(sqliteTargetDir, 'better_sqlite3.node'))
  console.log('Installed loong64 better-sqlite3 native binding')
} else {
  console.warn(`Missing ${sqliteLib}; build it from source before packaging`)
}

console.log('LoongArch dependencies are ready. Run `npm run pack:linux:loong64`.')

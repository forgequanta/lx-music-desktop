#!/usr/bin/env bash
# One-shot native LoongArch (loong64) build.
#
# Usage:
#   ./build-loong64.sh               # deps + Electron + compile + tar.xz/deb/AppImage
#   ./build-loong64.sh --skip-install # reuse existing node_modules/Electron
#
# Proxy: this script honors HTTPS_PROXY / HTTP_PROXY / NO_PROXY from the
# environment (both curl and @electron/get read them). It deliberately does
# NOT hardcode the upstream 127.0.0.1:2081 proxy.
set -euo pipefail

cd "$(dirname "$0")"

skip_install=0
if [[ "${1:-}" == "--skip-install" ]]; then
  skip_install=1
elif [[ $# -gt 0 ]]; then
  echo "用法: $0 [--skip-install]" >&2
  exit 2
fi

need() {
  if ! command -v "$1" >/dev/null 2>&1; then
    echo "错误: 缺少必需命令 '$1'" >&2
    exit 1
  fi
}

need node
need npm
need git
need curl
need unzip
need dpkg-deb

echo "架构: $(uname -m)"
echo "Node: $(node --version), npm: $(npm --version)"

if [[ "$skip_install" -eq 1 ]]; then
  echo "==> [跳过] 依赖与 Electron 安装"
else
  echo "==> [1/2] 安装依赖、下载并解压 loong64 Electron、安装原生模块"
  npm run install:loong64
fi

echo "==> [2/2] 编译源码并生成 tar.xz / deb / AppImage"
npm run pack:linux:loong64

echo
echo "==> 校验架构"
file build/linux-loong64-unpacked/lx-music-desktop | grep -q 'LoongArch' || {
  echo "错误: 主程序不是 LoongArch 架构" >&2
  exit 1
}
dpkg-deb -I build/*_loong64.deb | grep -q 'Architecture: loong64' || {
  echo "错误: .deb 架构不是 loong64" >&2
  exit 1
}

echo
echo "==> 完成，产物："
ls -lh build/*-loong64.tar.xz build/*_loong64.deb build/*_loong64.AppImage

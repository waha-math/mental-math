#!/usr/bin/env bash
# موقع الويب (GitHub Pages، فرع gh-pages): التطبيق بلا اختبارات المطابقة، وعامل الخدمة، والمحتوى، وصفحة تحوّل إلى
# التطبيق. يُشغَّل من جذر المستودع: bash web/build.sh <مجلد الناتج>
set -euo pipefail
O=${1:?مجلد الناتج}
rm -rf "$O" && mkdir -p "$O/app"
cp -r app/index.html app/manifest.webmanifest app/icons app/ui app/sw.js "$O/app/"
cp app/*.mjs "$O/app/"
rm -f "$O"/app/test_*.mjs
cp slice-content.json web/index.html "$O/"
touch "$O/.nojekyll"

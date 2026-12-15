#!/usr/bin/env bash
# Публикация статичных кабинетов на GitHub Pages: проверка, сборка в docs/, commit и push в main.
# Использование: ./deploy-github.sh ["сообщение коммита"]
set -euo pipefail
cd "$(dirname "$(readlink -f "$0")")"
npm run check >/dev/null
node scripts/update-lessons.mjs --auto
git add -A
if git diff --cached --quiet; then
  echo "Изменений нет, публиковать нечего."
else
  git commit -q -m "${1:-Обновление кабинетов $(date '+%Y-%m-%d %H:%M')}"
fi
git push -u origin main
echo "Опубликовано: https://rezedaism-creator.github.io/kabinety/ (обновление Pages занимает 1-2 минуты)"

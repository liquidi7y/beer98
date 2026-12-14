# 🍺 Beer Invitation Manager ’98

Windows 98 fallback for Apple Calendar incompatible developers.

## Публикуване
1. Създай repository `beer98` в GitHub.
2. Разархивирай проекта и качи всички файлове, включително `.github`.
3. Settings → Pages → Build and deployment → Source → GitHub Actions.
4. Actions → Deploy Beer98 → Run workflow (branch main), ако не е стартирал успешно автоматично.
5. Адрес: `https://USERNAME.github.io/beer98/`.

## Покани
Отвори `invite.html` на публикувания сайт, въведи дата, час и заведение и копирай генерирания линк. За всяка покана се създава отделен идентификатор.

## Ограничения
Статичен сайт. Потвърждението се пази в браузъра на получателя. Той трябва да го сподели с групата. Няма автоматична синхронизация с Apple Calendar, удостоверяване на самоличност или сървърна база. Уникалният линк не е защита от достъп. Не въвеждай поверителни данни.

## Локален тест
`python3 -m http.server 8000` и отвори `http://localhost:8000/invite.html`.

## Git
```
git init
git add .
git commit -m "Initial Beer98 release"
git branch -M main
git remote add origin https://github.com/USERNAME/beer98.git
git push -u origin main
```

#!/usr/bin/env python3
"""Делает маленькие превью (160 px, WebP) для фото: media/<папка>/x.jpg -> media/<папка>/t/x.webp.
Нужны, чтобы полосы миниатюр (техника, просмотр фото, всплывающее окно объекта на карте)
не качали полноразмерные фото (было ~250 КБ вместо ~5 КБ на каждую).
Запуск после добавления фото: python build-thumbs.py   (нужен Pillow: pip install pillow)
Если превью для фото нет, сайт сам покажет оригинал, поэтому ничего не ломается."""
import os
from PIL import Image, ImageOps

W = 160
M = 640          # среднее превью (всплывающее окно объекта, лента видео, обложка видео): только для media/objects
MID_DIRS = ('media/objects',)
# (папка, какие файлы брать): в корне media только фото .jpg (там же лежат логотип и иконки)
DIRS = [
    ('media', ('.jpg', '.jpeg')),
    ('media/equipment', ('.jpg', '.jpeg', '.png', '.webp')),
    ('media/gallery', ('.jpg', '.jpeg', '.png', '.webp')),
    ('media/news', ('.jpg', '.jpeg', '.png', '.webp')),
    ('media/objects', ('.jpg', '.jpeg', '.png', '.webp')),
]
n = 0
for src_dir, exts in DIRS:
    if not os.path.isdir(src_dir):
        continue
    for f in sorted(os.listdir(src_dir)):
        name, ext = os.path.splitext(f)
        if ext.lower() not in exts:
            continue
        src = os.path.join(src_dir, f)
        out_dir = os.path.join(src_dir, 't')
        out = os.path.join(out_dir, name + '.webp')
        if os.path.exists(out) and os.path.getmtime(out) >= os.path.getmtime(src):
            continue
        os.makedirs(out_dir, exist_ok=True)
        im = ImageOps.exif_transpose(Image.open(src)).convert('RGB')
        h = round(im.height * W / im.width)
        im.resize((W, h), Image.LANCZOS).save(out, 'WEBP', quality=72, method=6)
        n += 1
    if src_dir in MID_DIRS:
        for f in sorted(os.listdir(src_dir)):
            name, ext = os.path.splitext(f)
            if ext.lower() not in exts or ext.lower() == '.webp':   # WebP уже лёгкий: среднее превью не нужно
                continue
            src = os.path.join(src_dir, f)
            out = os.path.join(src_dir, 'm', name + '.webp')
            if os.path.exists(out) and os.path.getmtime(out) >= os.path.getmtime(src):
                continue
            os.makedirs(os.path.dirname(out), exist_ok=True)
            im = ImageOps.exif_transpose(Image.open(src)).convert('RGB')
            if im.width > M:
                im = im.resize((M, round(im.height * M / im.width)), Image.LANCZOS)
            im.save(out, 'WEBP', quality=74, method=6)
            n += 1
print('создано превью:', n)

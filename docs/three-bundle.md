# Сборка js/vendor/three/three-bundle.min.js

Главная страница использует 3D-блок (`js/hero3d.js`) на Three.js. Вместо полного
`three.module.min.js` (656 КБ) в репозитории лежит собственная сборка только тех
классов Three.js, которые реально используются, плюс OrbitControls и окружение
для бликов (PMREMGenerator/RoomEnvironment, только для desktopQuality) — получается
~566 КБ вместо ~688 КБ (полный three.module.min.js + OrbitControls.js), экономия
около 120 КБ на каждой загрузке главной страницы.

## Как пересобрать (например, если в hero3d.js понадобился новый класс THREE.*)

1. Посмотреть, какие классы `THREE.*` сейчас используются в `js/hero3d.js`:
   ```
   grep -o 'THREE\.[A-Za-z0-9_]*' js/hero3d.js | sort -u
   ```
2. В пустой папке:
   ```
   npm init -y
   npm install --no-audit --no-fund three @rollup/plugin-node-resolve rollup @rollup/plugin-terser
   ```
3. Создать `entry.js` с именованным ре-экспортом ровно этих классов из `'three'`
   (не `export * from 'three'` — это сломает tree-shaking) плюс OrbitControls и
   окружение для бликов металла/воды (используется только когда `desktopQuality`
   истинно — экран ≥821px и точный указатель мыши):
   ```js
   export {
     AmbientLight, BoxGeometry, CanvasTexture, CapsuleGeometry, ConeGeometry,
     CylinderGeometry, DirectionalLight, DodecahedronGeometry, DoubleSide, Group,
     Mesh, MeshPhysicalMaterial, MeshStandardMaterial, PCFSoftShadowMap,
     PMREMGenerator, PerspectiveCamera, PlaneGeometry, PointLight, RepeatWrapping,
     SRGBColorSpace, Scene, SphereGeometry, TorusGeometry, WebGLRenderer
   } from 'three';
   export { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
   export { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
   ```
   (список взят из шага 1 — обновить при необходимости)
4. `rollup.config.mjs`:
   ```js
   import { nodeResolve } from '@rollup/plugin-node-resolve';
   import terser from '@rollup/plugin-terser';
   export default {
     input: 'entry.js',
     output: { file: 'three-bundle.min.js', format: 'es' },
     treeshake: { moduleSideEffects: false },
     plugins: [nodeResolve(), terser()],
   };
   ```
5. `npx rollup -c rollup.config.mjs` → получится `three-bundle.min.js`.
6. Скопировать результат в `js/vendor/three/three-bundle.min.js`, заменив старый
   файл. `hero3d.js` импортирует из него и `THREE.*`, и `OrbitControls` —
   в самом `hero3d.js` менять ничего не нужно (используется `import * as THREE`).
7. Прогнать `python3 build-version.py` и проверить сцену в браузере (мышью покрутить
   блок, посмотреть на консоль).

## Версия Three.js

Собрано из npm-пакета `three` (на момент сборки — 0.187.0). При обновлении версии
просто пересобрать по шагам выше тем же способом.

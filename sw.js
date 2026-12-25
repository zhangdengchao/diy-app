/* 离线缓存：安装时缓存全部本地资源，断网也能学（在线视频链接为外部跳转，不走本缓存） */
const CACHE = 'diy-tools-v1';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon.svg',
  './icon-mask.svg',
  './favicon-32.png',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png',
  './assets/style.css',
  './assets/content-tools.js',
  './assets/content-power.js',
  './assets/content-furniture.js',
  './assets/content-diy.js',
  './assets/data-quiz.js',
  './assets/data-refs.js',
  './assets/data-glossary.js',
  './assets/data-keypoints.js',
  './assets/data-plan.js',
  './assets/vendor/three.bundle.min.js',
  './assets/demos/demo-kit.js',
  './assets/demos/demos-3d-a.js',
  './assets/demos/demos-3d-b.js',
  './assets/demos/demos-2d-a.js',
  './assets/demos/demos-2d-b.js',
  './assets/app.js'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  // 只接管同源请求；外部视频平台/字体/链接直接交给网络
  if (url.origin !== location.origin) return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: false }).then(hit => {
      if (hit) {
        // 后台顺手更新（stale-while-revalidate 思路，但不影响离线）
        fetch(e.request).then(res => {
          if (res && res.ok) caches.open(CACHE).then(c => c.put(e.request, res.clone())).catch(() => {});
        }).catch(() => {});
        return hit;
      }
      return fetch(e.request).then(res => {
        if (res && res.ok && url.protocol.startsWith('http')) {
          const cp = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, cp)).catch(() => {});
        }
        return res;
      }).catch(() => caches.match('./index.html'));
    })
  );
});

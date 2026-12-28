// অফলাইনে অ্যাপ চালু রাখার জন্য সার্ভিস ওয়ার্কার
const CACHE = 'coaching-v51';
const SHELL = ['./', 'index.html', 'app.js', 'app2.js', 'app3.js','app4.js','app5.js','app6.js','ids.js','cert.js','fin2.js','datefmt.js','about.js','version.js', 'firebase-config.js', 'manifest.json', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  // Firestore / Auth API সরাসরি নেটওয়ার্কে যাবে (Firestore নিজেই অফলাইন ক্যাশ সামলায়)
  if (/googleapis\.com$/.test(u.hostname) && !/fonts\./.test(u.hostname)) return;
  if (u.hostname.endsWith('bulksmsbd.net')) return;
  // নেটওয়ার্ক আগে (সবসময় সর্বশেষ ফাইল), অফলাইনে ক্যাশ
  e.respondWith(
    fetch(req).then(res => {
      if (res && (res.status === 200 || res.type === 'opaque')) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)) }
      return res;
    }).catch(() => caches.match(req))
  );
});

/* Quantinho — service worker: funciona sem internet. A versão nova só entra quando a pessoa toca em [Atualizar] (kit/dk-sw.js) [KIL 1227].
 * Ao publicar mudança, aumente o v abaixo, VERSION do app.js, os ?v=, o data-v do dk-copia (index.html) e o novidades.json. */
// quantinho-v1.4.19-1  ← 1.4.13 이하의 옛 업데이트 띠가 이 글자를 읽음(지우지 말고 판만 맞춤)
importScripts('/kit/dk-sw.js?v=1800');
dkSW({
  app: 'quantinho', v: '1.4.19',
  // 페이지가 실제로 부르는 주소 그대로(?v 포함). js·css 는 빠짐없이(vendor 는 파일 이름에 판이 있어 쓸 때 담김)
  shell: ['/', '/index.html', '/app.css?v=1.4.19', '/i18n.js?v=1.4.19', '/db.js?v=1.1.5', '/scan.js?v=1.1.5', '/app.js?v=1.4.19', '/kit/duriup-kit.js?v=1800', '/kit/dk-copia.js?v=101',
    '/manifest.json', '/icons/icon-192.png', '/icons/favicon-48.png', '/icons/qr-quantinho.svg', '/privacidade/'],
  old: function (k) { return k.indexOf('quantinho-') === 0; }   // 옛 셸 캐시
});

/* Quantinho — armazenamento no navegador (IndexedDB). Sem conta: tudo fica neste aparelho.
 * Uma loja "kv"; o estado inteiro do app fica na chave "state" e é gravado a cada mudança.
 * Se o IndexedDB não abrir (navegador antigo/modo privado), usa localStorage. (OrcaPix db.js 방식을 줄여 씀) */
(function (root) {
  'use strict';
  var NAME = 'quantinho', VER = 1, LS = 'quantinho_state', dbp = null, useLS = false;
  function open() {
    if (dbp) return dbp;
    dbp = new Promise(function (res, rej) {
      if (!root.indexedDB) return rej(new Error('no idb'));
      var r;
      try { r = indexedDB.open(NAME, VER); } catch (e) { return rej(e); }
      r.onupgradeneeded = function () { var d = r.result; if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv'); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
      r.onblocked = function () { rej(new Error('blocked')); };
    });
    return dbp;
  }
  function tx(mode, fn) {
    return open().then(function (d) {
      return new Promise(function (res, rej) {
        var t = d.transaction('kv', mode), q = fn(t.objectStore('kv')), out;
        if (q) q.onsuccess = function () { out = q.result; };
        t.oncomplete = function () { res(out); };
        t.onerror = t.onabort = function () { rej(t.error); };
      });
    });
  }
  var DB = {
    get: function (k) {
      if (useLS) return Promise.resolve(lsGet(k));
      return tx('readonly', function (s) { return s.get(k); }).catch(function () { useLS = true; return lsGet(k); });
    },
    put: function (k, v) {
      if (useLS) return lsPut(k, v);
      return tx('readwrite', function (s) { return s.put(v, k); }).catch(function () { useLS = true; return lsPut(k, v); });
    },
    del: function (k) {
      try { localStorage.removeItem(LS + ':' + k); } catch (e) {}
      if (useLS) return Promise.resolve();
      return tx('readwrite', function (s) { return s.delete(k); }).catch(function () {});
    },
    mode: function () { return useLS ? 'localStorage' : 'indexedDB'; }
  };
  function lsGet(k) { try { return JSON.parse(localStorage.getItem(LS + ':' + k)); } catch (e) { return null; } }
  function lsPut(k, v) { try { localStorage.setItem(LS + ':' + k, JSON.stringify(v)); return Promise.resolve(); } catch (e) { return Promise.reject(e); } }
  root.DB = DB;
})(typeof self !== 'undefined' ? self : this);

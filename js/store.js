/* ==========================================================================
   STORE — where Edit Mode keeps your content and your photographs.

   · Text content  → localStorage (small JSON; "sk.portfolio.v1").
   · Photographs   → IndexedDB (real binary Blobs, no Base64, no 5 MB limit). The content only holds
                     short references such as "idb:img-lq3k…".
   · Uploads are resized and converted to WebP automatically before they are stored.
   · Publishing: images become real files under assets/uploads/ (see Edit Mode → Save & publish).
   Order of precedence: js/data.js (defaults) ← js/content-override.js (published) ← this browser's draft.
   ========================================================================== */
(function () {
  "use strict";
  var KEY = "sk.portfolio.v1", DB_NAME = "sk-portfolio", STORE = "images", REF = "idb:";
  var DEFAULT_PROJECTS = [], DEFAULT_ALT = {}, urlToKey = {}, keyToUrl = {}, blobs = {}, missing = [], readyP = null;

  /* ---------- IndexedDB ---------- */
  var dbP = null;
  function db() {
    if (dbP) return dbP;
    dbP = new Promise(function (res, rej) {
      if (!window.indexedDB) return rej(new Error("This browser does not provide local image storage (IndexedDB). Private/incognito windows often block it."));
      var r;
      try { r = indexedDB.open(DB_NAME, 1); } catch (e) { return rej(new Error("Local image storage is blocked in this browser window.")); }
      r.onupgradeneeded = function () { r.result.createObjectStore(STORE); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(new Error("Local image storage could not be opened" + (r.error ? ": " + r.error.message : "."))); };
      r.onblocked = function () { rej(new Error("Local image storage is blocked by another open tab of this site. Close other tabs and retry.")); };
    });
    dbP.catch(function () { dbP = null; });
    return dbP;
  }
  function run(mode, fn) {
    return db().then(function (d) {
      return new Promise(function (res, rej) {
        var t = d.transaction(STORE, mode), req = fn(t.objectStore(STORE));
        t.oncomplete = function () { res(req && "result" in req ? req.result : undefined); };
        t.onerror = function () { rej(t.error); };
        t.onabort = function () { rej(t.error || new Error("The storage operation was cancelled.")); };
      });
    });
  }
  function put(key, blob) { return run("readwrite", function (s) { return s.put(blob, key); }); }
  function get(key) { return run("readonly", function (s) { return s.get(key); }); }
  function del(key) { return run("readwrite", function (s) { return s["delete"](key); }); }
  function allKeys() { return run("readonly", function (s) { return s.getAllKeys(); }); }
  function friendly(e) {
    var n = e && (e.name || ""), m = (e && e.message) || String(e);
    if (n === "QuotaExceededError" || /quota/i.test(m)) return "The browser has no storage space left for this image. Free some disk space or remove unused photos, then try again.";
    return m;
  }

  /* ---------- helpers ---------- */
  function newKey() { return "img-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function readJSON(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }
  function walk(v, fn) {            // returns a deep copy with every string passed through fn
    if (typeof v === "string") return fn(v);
    if (Array.isArray(v)) return v.map(function (x) { return walk(x, fn); });
    if (v && typeof v === "object") { var o = {}; Object.keys(v).forEach(function (k) { o[k] = walk(v[k], fn); }); return o; }
    return v;
  }
  function each(v, fn) { walk(v, function (s) { fn(s); return s; }); }
  function dataUrlToBlob(u) {
    var m = /^data:([^;,]+)?(;base64)?,(.*)$/.exec(u); if (!m) throw new Error("Unreadable image data.");
    var bin = m[2] ? atob(m[3]) : decodeURIComponent(m[3]), a = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
    return new Blob([a], { type: m[1] || "application/octet-stream" });
  }
  function register(key, blob) {
    var url = keyToUrl[key] || URL.createObjectURL(blob);
    keyToUrl[key] = url; urlToKey[url] = key; blobs[key] = blob; return url;
  }
  function clonePlain(v) { return JSON.parse(JSON.stringify(v)); }
  function isImgData(s) { return typeof s === "string" && /^data:(image\/|application\/(pdf|vnd\.openxmlformats))/.test(s); }

  /* ---------- startup: migrate old Base64 images, resolve references, apply content ---------- */
  function prepare() {
    if (readyP) return readyP;
    readyP = (function () {
      DEFAULT_ALT = {}; Object.keys(window.PHOTOS || {}).forEach(function (k) { DEFAULT_ALT[k] = (window.PHOTOS[k] || {}).alt || ""; });
      DEFAULT_PROJECTS = clonePlain(window.PROJECTS || []);
      var draft = readJSON(KEY), override = window.CONTENT_OVERRIDE, step = Promise.resolve();
      if (draft) {
        // 1) migration: Base64 images saved by earlier versions move into IndexedDB (nothing is deleted before the copy succeeded)
        var datas = {}; each(draft, function (s) { if (isImgData(s)) datas[s] = true; });
        var list = Object.keys(datas);
        if (list.length) {
          step = Promise.all(list.map(function (u) {
            var key = newKey(), blob;
            try { blob = dataUrlToBlob(u); } catch (e) { return Promise.reject(e); }
            return put(key, blob).then(function () { datas[u] = REF + key; });
          })).then(function () {
            draft = walk(draft, function (s) { return datas[s] && datas[s] !== true ? datas[s] : s; });
            try { localStorage.setItem(KEY, JSON.stringify(draft)); } catch (e) { /* keeps the old (working) draft */ }
          }).catch(function () { /* migration failed: leave the draft untouched, images keep working from their Base64 data */ });
        }
        // 2) resolve idb: references to displayable object URLs
        step = step.then(function () {
          var keys = {}; each(draft, function (s) { if (typeof s === "string" && s.indexOf(REF) === 0) keys[s.slice(REF.length)] = true; });
          return Promise.all(Object.keys(keys).map(function (k) {
            return get(k).then(function (b) { if (b) keys[k] = register(k, b); else { keys[k] = ""; missing.push(k); } }).catch(function () { keys[k] = ""; missing.push(k); });
          })).then(function () { draft = walk(draft, function (s) { return typeof s === "string" && s.indexOf(REF) === 0 ? keys[s.slice(REF.length)] || "" : s; }); });
        });
      }
      return step["catch"](function () {}).then(function () {
        [override, draft].forEach(function (o) {
          if (o && typeof o === "object") (window.EDITABLE || []).forEach(function (k) {
            if (o[k] === undefined) return;
            window[k] = (k === "PHOTOS" || k === "LOGOS") ? Object.assign({}, window[k], o[k]) : o[k];   // new default slots survive older drafts
          });
        });
        // projects saved before "art" / "featured" existed keep their content and simply gain the built-in values
        (window.PROJECTS || []).forEach(function (p) {
          var d = DEFAULT_PROJECTS.filter(function (x) { return x.id === p.id; })[0]; if (!d) return;
          // wording update: only values still equal to the previous built-in text are replaced; anything she edited stays
          if (p.id === "bernays") {
            if (p.organization === "Université de Lille") p.organization = d.organization;
            if (p.role === "Project coordinator · Head of the Sales department") p.role = d.role;
          }
          ["art", "featured"].forEach(function (k) { if (p[k] === undefined && d[k] !== undefined) p[k] = clonePlain(d[k]); });
        });
      });
    })();
    return readyP;
  }

  /* ---------- compress + store an uploaded image ---------- */
  function toBlob(c, type, q) { return new Promise(function (res) { try { c.toBlob(res, type, q); } catch (e) { res(null); } }); }
  function decode(file) {
    if (window.createImageBitmap) return createImageBitmap(file, { imageOrientation: "from-image" }).catch(function () { return viaImg(file); });
    return viaImg(file);
  }
  function viaImg(file) {
    return new Promise(function (res, rej) {
      var u = URL.createObjectURL(file), i = new Image();
      i.onload = function () { URL.revokeObjectURL(u); res(i); };
      i.onerror = function () { URL.revokeObjectURL(u); rej(new Error("This image could not be read. It may be damaged.")); };
      i.src = u;
    });
  }
  function compress(file, o) {
    o = o || {};
    var allowed = ["image/jpeg", "image/png", "image/webp"]; if (o.svg) allowed.push("image/svg+xml");
    if (!file) return Promise.reject(new Error("No file selected."));
    if (allowed.indexOf(file.type) < 0) return Promise.reject(new Error("“" + file.name + "” is not supported (" + (file.type || "unknown type") + "). Please use a JPG, PNG or WebP image" + (o.svg ? " (logos can also be SVG)." : ".")));
    if (file.size > 40 * 1048576) return Promise.reject(new Error("“" + file.name + "” is larger than 40 MB. Please export a smaller version."));
    if (file.type === "image/svg+xml") return file.size > 2 * 1048576 ? Promise.reject(new Error("This SVG is larger than 2 MB.")) : Promise.resolve({ blob: file });
    var max = o.max || 2000, q = o.quality || 0.82;
    return decode(file).then(function (img) {
      var w = img.width, h = img.height, r = Math.min(1, max / Math.max(w, h)), c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(w * r)); c.height = Math.max(1, Math.round(h * r));
      var ctx = c.getContext("2d"); ctx.imageSmoothingQuality = "high"; ctx.drawImage(img, 0, 0, c.width, c.height);
      if (img.close) img.close();
      return toBlob(c, "image/webp", q).then(function (b) {
        if (b && b.type === "image/webp") return b;
        // browser cannot encode WebP (e.g. older Safari): fall back to PNG (logos) or JPEG on white
        if (o.alpha) return toBlob(c, "image/png");
        var c2 = document.createElement("canvas"); c2.width = c.width; c2.height = c.height;
        var x = c2.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c2.width, c2.height); x.drawImage(c, 0, 0);
        return toBlob(c2, "image/jpeg", 0.86);
      }).then(function (b) {
        if (!b) throw new Error("The browser could not convert this image.");
        if (r === 1 && b.size >= file.size && file.type !== "image/png") b = file;        // never make a small original bigger
        return { blob: b, width: c.width, height: c.height };
      });
    });
  }
  function addImage(file, o) {
    return compress(file, o).then(function (res) {
      var key = newKey();
      return put(key, res.blob).then(function () {
        if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
        return { key: key, url: register(key, res.blob), blob: res.blob, width: res.width, height: res.height };
      });
    }).catch(function (e) { throw new Error(friendly(e)); });
  }

  /* ---------- convert between working copy (object URLs) and what is stored / published ---------- */
  function toRefs(obj) { return walk(obj, function (s) { return urlToKey[s] ? REF + urlToKey[s] : s; }); }
  function usedKeys(refs) { var k = {}; each(refs, function (s) { if (typeof s === "string" && s.indexOf(REF) === 0) k[s.slice(REF.length)] = true; }); return k; }
  function gc(refs) {                                // remove stored images that nothing references any more
    var keep = usedKeys(refs);
    return allKeys().then(function (keys) { return Promise.all(keys.filter(function (k) { return !keep[k]; }).map(function (k) { return del(k).then(function () { if (keyToUrl[k]) { URL.revokeObjectURL(keyToUrl[k]); delete urlToKey[keyToUrl[k]]; delete keyToUrl[k]; delete blobs[k]; } }); })); });
  }
  function adopt(obj) {                              // Base64 images (e.g. from an old export) → stored blobs, in place
    var jobs = [];
    (function visit(v) {
      if (Array.isArray(v)) v.forEach(function (x, i) { if (isImgData(x)) jobs.push(conv(function (u) { v[i] = u; }, x)); else visit(x); });
      else if (v && typeof v === "object") Object.keys(v).forEach(function (k) { if (isImgData(v[k])) jobs.push(conv(function (u) { v[k] = u; }, v[k])); else visit(v[k]); });
    })(obj);
    function conv(set, data) { var key = newKey(), b = dataUrlToBlob(data); return put(key, b).then(function () { set(register(key, b)); }); }
    return Promise.all(jobs);
  }
var DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  var EXT = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png", "image/svg+xml": "svg", "application/pdf": "pdf" }; EXT[DOCX] = "docx";
  var CV_BASE = "assets/cv/Selin_Kaya_CV.";

  /* CV document (PDF or DOCX): kept as a real file in the browser's file database, published as assets/cv/Selin_Kaya_CV.<pdf|docx> */
  function addDocument(file) {
    var ext = (/\.([a-z0-9]+)$/i.exec(file && file.name || "") || [])[1]; ext = (ext || "").toLowerCase();
    var type = ext === "pdf" ? "application/pdf" : ext === "docx" ? DOCX : "";
    if (!file) return Promise.reject(new Error("No file selected."));
    if (!type) return Promise.reject(new Error("“" + file.name + "” is not supported. Please upload your CV as a PDF or a Word (.docx) file."));
    if (file.size > 15 * 1048576) return Promise.reject(new Error("This file is larger than 15 MB. Please upload a smaller version."));
    if (!file.size) return Promise.reject(new Error("This file is empty."));
    return file.slice(0, 4).arrayBuffer().then(function (buf) {
      var m = String.fromCharCode.apply(null, new Uint8Array(buf));
      if (type === "application/pdf" ? m !== "%PDF" : m.slice(0, 2) !== "PK") throw new Error("“" + file.name + "” does not look like a valid " + (ext === "pdf" ? "PDF" : "Word (.docx)") + " file.");
      var blob = new Blob([file], { type: type }), key = newKey();
      return put(key, blob).then(function () { return { key: key, url: register(key, blob), blob: blob, name: file.name, type: type }; });
    }).catch(function (e) { throw new Error(friendly(e)); });
  }
  function toPublished(obj) {                        // content with real file paths + the files to upload
    var files = [], seen = {}, cvUrl = obj && obj.SITE && obj.SITE.cvFile, cvK = cvUrl && urlToKey[cvUrl];
    var content = walk(obj, function (s) {
      var k = urlToKey[s]; if (!k) return s;
      if (k === cvK) {                               // the CV keeps one stable file name; "?v=" makes browsers fetch the newest copy
        var cp = CV_BASE + (EXT[blobs[k].type] || "pdf"); if (!seen[cp]) { seen[cp] = true; files.push({ path: cp, blob: blobs[k] }); }
        return cp + "?v=" + k.replace(/^img-/, "");
      }
      var b = blobs[k], path = "assets/uploads/" + k + "." + (EXT[b.type] || "bin");
      if (!seen[path]) { seen[path] = true; files.push({ path: path, blob: b }); }
      return path;
    });
    return { content: content, files: files };
  }

  /* ---------- tiny ZIP writer (store, no compression) for the "publish package" ---------- */
  var CRC = (function () { var t = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u8) { var c = 0xFFFFFFFF; for (var i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function zip(entries) {                            // entries: [{ path, data: Uint8Array }]
    var enc = new TextEncoder(), parts = [], central = [], offset = 0, d = new Date();
    var time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    entries.forEach(function (e) {
      var name = enc.encode(e.path), crc = crc32(e.data), size = e.data.length;
      var lh = new DataView(new ArrayBuffer(30)); lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true);
      lh.setUint16(10, time, true); lh.setUint16(12, date, true); lh.setUint32(14, crc, true); lh.setUint32(18, size, true); lh.setUint32(22, size, true); lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
      parts.push(lh.buffer, name, e.data);
      var ch = new DataView(new ArrayBuffer(46)); ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true);
      ch.setUint16(12, time, true); ch.setUint16(14, date, true); ch.setUint32(16, crc, true); ch.setUint32(20, size, true); ch.setUint32(24, size, true); ch.setUint16(28, name.length, true); ch.setUint32(42, offset, true);
      central.push(ch.buffer, name);
      offset += 30 + name.length + size;
    });
    var csize = central.reduce(function (n, p) { return n + (p.byteLength || p.length); }, 0);
    var end = new DataView(new ArrayBuffer(22)); end.setUint32(0, 0x06054b50, true); end.setUint16(8, entries.length, true); end.setUint16(10, entries.length, true); end.setUint32(12, csize, true); end.setUint32(16, offset, true);
    return new Blob(parts.concat(central, [end.buffer]), { type: "application/zip" });
  }
  function blobBytes(b) { return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(new Uint8Array(r.result)); }; r.onerror = function () { rej(r.error); }; r.readAsArrayBuffer(b); }); }
  function blobBase64(b) { return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(String(r.result).split(",")[1] || ""); }; r.onerror = function () { rej(r.error); }; r.readAsDataURL(b); }); }

  function toDataUrls(obj) {                         // backup: stored files → self-contained data URLs (file export only, never localStorage)
    var jobs = [];
    var copy = walk(obj, function (s) { var k = urlToKey[s]; if (!k) return s; var tok = "\u0000" + jobs.length + "\u0000"; jobs.push(blobBase64(blobs[k]).then(function (b64) { return "data:" + (blobs[k].type || "application/octet-stream") + ";base64," + b64; })); return tok; });
    return Promise.all(jobs).then(function (urls) { return walk(copy, function (s) { return /^\u0000\d+\u0000$/.test(s) ? urls[+s.slice(1, -1)] : s; }); });
  }
  function count() { return allKeys().then(function (k) { return k.length; }, function () { return -1; }); }
  function usage() {
    if (!(navigator.storage && navigator.storage.estimate)) return Promise.resolve(null);
    return navigator.storage.estimate().then(function (e) { return e; }, function () { return null; });
  }

  window.SKStore = {
    KEY: KEY, prepare: prepare, addDocument: addDocument, addImage: addImage, compress: compress, toRefs: toRefs, toPublished: toPublished, gc: gc, adopt: adopt,
    toDataUrls: toDataUrls, count: count, zip: zip, blobBytes: blobBytes, blobBase64: blobBase64, usage: usage, friendly: friendly,
    keyOf: function (url) { return urlToKey[url] || ""; },
    blobOf: function (url) { var k = urlToKey[url]; return k ? blobs[k] : null; },
    missing: missing,
    // Visible description of a photo: the explicit "description" if the field exists; otherwise a hand-written alt text
    // from an earlier save is carried over (the untouched built-in alt text is not shown).
    photoDesc: function (key, P) {
      P = P || {}; if (typeof P.description === "string") return P.description;
      return P.alt && P.alt !== DEFAULT_ALT[key] ? P.alt : "";
    }
  };
})();

/* ==========================================================================
   EDIT MODE — a real, persistent editor (no backend needed).

   · Opens from the small "Edit portfolio" link in the footer, behind a passcode you create.
   · Your edits are saved in THIS browser (localStorage) and survive refreshes.
   · Because the site is static, visitors cannot see edits made in your browser. To publish them:
       Edit Mode → Data → "Export content file", then replace js/content-override.js on your host.
   · The passcode protects against accidents; it is not server security (there is no server).
   Content comes from js/data.js (defaults) ← js/content-override.js (published) ← browser draft.
   ========================================================================== */
SKStore.prepare().then(function () {
  "use strict";
  var KEY = window.SK.KEY, PASS_KEY = "sk.pass.v1";
  var root = null, work = null, tab = "profile";

  function h(tag, attrs, kids) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { var v = attrs[k]; if (v === false || v == null) return; if (k === "class") e.className = v; else if (v === true) e.setAttribute(k, ""); else e.setAttribute(k, v); });
    (function add(l) { [].concat(l == null ? [] : l).forEach(function (c) { if (c == null || c === false) return; if (Array.isArray(c)) return add(c); e.appendChild(typeof c === "object" ? c : document.createTextNode(String(c))); }); })(kids);
    return e;
  }
  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  function snapshot() {
    var o = {}; EDITABLE.forEach(function (k) { o[k] = clone(window[k]); });
    // the visible description is separate from the alt text; keep any alt text she wrote as the description
    Object.keys(o.PHOTOS || {}).forEach(function (k) { var P = o.PHOTOS[k]; if (typeof P.description !== "string") P.description = SKStore.photoDesc(k, window.PHOTOS[k]); });
    return o;
  }

  /* ---------- passcode (SHA-256 with a salt; weak fallback if SubtleCrypto is unavailable) ---------- */
  function hash(salt, pass) {
    var text = salt + "|" + pass;
    if (window.crypto && crypto.subtle && window.TextEncoder) {
      return crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)).then(function (b) { return Array.prototype.map.call(new Uint8Array(b), function (x) { return ("0" + x.toString(16)).slice(-2); }).join(""); });
    }
    var n = 5381; for (var i = 0; i < text.length; i++) n = ((n << 5) + n + text.charCodeAt(i)) | 0;
    return Promise.resolve("w" + n);
  }
  function getPass() { try { return JSON.parse(localStorage.getItem(PASS_KEY) || "null"); } catch (e) { return null; } }
  function gate() {
    var stored = getPass(), first = !stored;
    var err = h("p", { class: "ed-err", role: "alert" });
    var p1 = h("input", { type: "password", autocomplete: first ? "new-password" : "current-password", "aria-label": "Passcode", required: true });
    var p2 = first ? h("input", { type: "password", autocomplete: "new-password", "aria-label": "Repeat passcode", required: true }) : null;
    var form = h("form", { class: "ed-gate" }, [
      h("h2", {}, first ? "Create your edit passcode" : "Enter your passcode"),
      h("p", {}, first ? "This keeps Edit Mode closed to anyone else using this browser. Choose at least 6 characters; you will need it each session." : "Edit Mode is protected."),
      h("label", {}, ["Passcode", p1]), p2 ? h("label", {}, ["Repeat passcode", p2]) : null, err,
      h("div", { class: "ed-row" }, [h("button", { class: "ed-btn ed-btn--primary", type: "submit" }, first ? "Create and open" : "Unlock"), h("button", { class: "ed-btn", type: "button", id: "edCancel" }, "Cancel")]),
      first ? null : h("p", { class: "ed-small" }, "Forgot it? Clear this site's data in your browser settings (this also removes your local draft), or ask for help.")
    ]);
    var wrap = h("div", { id: "editor", role: "dialog", "aria-modal": "true", "aria-label": "Edit Mode" }, h("div", { class: "ed-gatewrap" }, form));
    document.body.appendChild(wrap); document.documentElement.classList.add("ed-lock"); p1.focus();
    function close() { wrap.remove(); document.documentElement.classList.remove("ed-lock"); }
    wrap.querySelector("#edCancel").addEventListener("click", close);
    form.addEventListener("submit", function (ev) {
      ev.preventDefault(); err.textContent = "";
      if (first) {
        if (p1.value.length < 6) { err.textContent = "Please use at least 6 characters."; return; }
        if (p1.value !== p2.value) { err.textContent = "The two passcodes do not match."; return; }
        var salt = String(Math.random()).slice(2) + Date.now();
        hash(salt, p1.value).then(function (hx) { localStorage.setItem(PASS_KEY, JSON.stringify({ salt: salt, hash: hx })); unlock(close); });
      } else {
        hash(stored.salt, p1.value).then(function (hx) { if (hx === stored.hash) unlock(close); else err.textContent = "Wrong passcode."; });
      }
    });
  }
  function unlock(done) { try { sessionStorage.setItem("sk.owner", "1"); } catch (e) {} if (done) done(); window.SK.rerender(); openEditor(); }

  /* ---------- messages (errors are always visible, never silent) ---------- */
  function notify(msg, kind) {
    var host = root || document.body, n = host.querySelector(".ed-toast");
    if (!n) { n = h("div", { class: "ed-toast", role: "alert" }); host.appendChild(n); }
    n.className = "ed-toast ed-toast--" + (kind || "error"); n.textContent = msg; n.hidden = false;
    clearTimeout(notify.t); notify.t = setTimeout(function () { n.hidden = true; }, kind === "ok" ? 3500 : 9000);
  }

  /* ---------- image upload → compressed WebP stored in IndexedDB (never Base64 in localStorage) ---------- */
  function upload(file, opts, done) {
    notify("Optimising “" + file.name + "”…", "ok");
    SKStore.addImage(file, opts).then(function (r) {
      var kb = Math.round(r.blob.size / 1024);
      notify("Image ready (" + (r.width ? r.width + "×" + r.height + ", " : "") + (kb > 1024 ? (kb / 1024).toFixed(1) + " MB" : kb + " KB") + "). Click Save to keep it.", "ok");
      done(r.url);
    }, function (e) { notify("Upload failed — " + (e && e.message ? e.message : "unknown error"), "error"); });
  }

  /* ---------- generic form builder ----------
     field = { k, l, t: text|area|list|paras|bool|select|img|arr|obj, ... } bound directly to `obj[k]`. */
  function bind(obj, f) {
    var id = "f" + Math.random().toString(36).slice(2, 8), v = obj[f.k], el, label = f.l;
    function wrap(input, extra) { return h("div", { class: "ed-field" + (f.wide ? " ed-wide" : "") }, [h("label", { for: id }, label), input, f.h ? h("small", {}, f.h) : null, extra]); }
    if (f.t === "area" || f.t === "list" || f.t === "paras") {
      var val = f.t === "list" ? (v || []).join("\n") : f.t === "paras" ? (v || []).join("\n\n") : (v || "");
      el = h("textarea", { id: id, rows: f.rows || 3 }); el.value = val;
      el.addEventListener("input", function () {
        obj[f.k] = f.t === "list" ? el.value.split("\n").map(function (s) { return s.trim(); }).filter(Boolean)
          : f.t === "paras" ? el.value.split(/\n\s*\n/).map(function (s) { return s.trim(); }).filter(Boolean) : el.value;
      });
      return wrap(el, f.t === "list" ? h("small", {}, "One per line.") : f.t === "paras" ? h("small", {}, "Separate paragraphs with a blank line.") : null);
    }
    if (f.t === "bool") {
      el = h("input", { id: id, type: "checkbox" }); el.checked = !!v;
      el.addEventListener("change", function () { obj[f.k] = el.checked; });
      return h("div", { class: "ed-field ed-check" }, [el, h("label", { for: id }, label)]);
    }
    if (f.t === "select") {
      el = h("select", { id: id }, (typeof f.o === "function" ? f.o() : f.o).map(function (o) { var x = typeof o === "string" ? [o, o] : o; return h("option", { value: x[0] }, x[1]); }));
      el.value = v == null ? "" : v;
      el.addEventListener("change", function () { obj[f.k] = el.value; });
      return wrap(el);
    }
    if (f.t === "img") {
      var thumb = h("img", { class: "ed-thumb", alt: "" }), path = h("input", { id: id, type: "text", placeholder: "assets/photos/your-file.jpg — or upload below" });
      function sync() { thumb.hidden = !obj[f.k]; thumb.src = obj[f.k] || ""; var up = /^(data|blob):/.test(obj[f.k] || ""); path.value = up ? "(uploaded image)" : (obj[f.k] || ""); path.readOnly = up; }
      path.addEventListener("input", function () { obj[f.k] = path.value.trim(); thumb.hidden = !obj[f.k]; thumb.src = obj[f.k] || ""; });
      var file = h("input", { type: "file", accept: "image/jpeg,image/png,image/webp,image/svg+xml,.jpg,.jpeg,.png,.webp,.svg", "aria-label": "Upload " + label });
      file.addEventListener("change", function () { var fl = file.files[0]; if (fl) upload(fl, { max: f.max || 2400, quality: (f.max || 2400) <= 800 ? 0.92 : 0.82, alpha: (f.max || 2400) <= 800, svg: (f.max || 2400) <= 800 }, function (u) { obj[f.k] = u; sync(); }); file.value = ""; });
      var rm = h("button", { class: "ed-btn ed-btn--small", type: "button" }, "Remove"); rm.addEventListener("click", function () { obj[f.k] = ""; file.value = ""; sync(); });
      sync();
      return wrap(h("div", { class: "ed-img" }, [thumb, h("div", {}, [path, h("div", { class: "ed-row" }, [file, rm])])]));
    }
    if (f.t === "obj") {
      obj[f.k] = obj[f.k] || {};
      return h("fieldset", { class: "ed-group ed-wide" }, [h("legend", {}, label), fields(obj[f.k], f.f)]);
    }
    if (f.t === "arr") return arr(obj, f);
    el = h("input", { id: id, type: "text" }); el.value = v == null ? "" : v;
    el.addEventListener("input", function () { obj[f.k] = el.value; });
    return wrap(el);
  }
  function fields(obj, list) { return h("div", { class: "ed-grid" }, list.filter(function (f) { return !f.when || f.when(obj); }).map(function (f) { return bind(obj, f); })); }
  function arr(obj, f) {
    obj[f.k] = obj[f.k] || [];
    var list = obj[f.k], box = h("div", { class: "ed-arr ed-wide" });
    function draw() {
      box.replaceChildren(h("div", { class: "ed-arrhead" }, [h("b", {}, f.l), h("button", { class: "ed-btn ed-btn--small", type: "button", id: "add" }, "+ Add")]));
      box.querySelector("#add").addEventListener("click", function () { list.push(f.blank()); draw(); var d = box.querySelectorAll("details"); if (d.length) { d[d.length - 1].open = true; d[d.length - 1].scrollIntoView({ block: "center" }); } });
      list.forEach(function (it, i) {
        var title = (f.title ? f.title(it) : "") || "(untitled)";
        var d = h("details", { class: "ed-item" }, [
          h("summary", {}, [h("span", {}, title + (it.hidden ? "  · hidden" : "")), h("span", { class: "ed-ctl" }, [
            btn("↑", "Move up", function () { if (i) { list.splice(i - 1, 0, list.splice(i, 1)[0]); draw(); } }),
            btn("↓", "Move down", function () { if (i < list.length - 1) { list.splice(i + 1, 0, list.splice(i, 1)[0]); draw(); } }),
            btn("✕", "Remove", function () { if (confirm("Remove “" + title + "”?")) { list.splice(i, 1); draw(); } })
          ])]),
          fields(it, f.f)
        ]);
        box.appendChild(d);
      });
    }
    function btn(t, lab, fn) { var b = h("button", { class: "ed-icon", type: "button", "aria-label": lab, title: lab }, t); b.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); fn(); }); return b; }
    draw(); return box;
  }


  /* ---------- profile photo: upload / replace / remove / crop + position, with live 3:4 preview ---------- */
  function profilePhoto() {
    var P = work.PHOTOS.profile = work.PHOTOS.profile || { src: "", alt: "Portrait of Selin Kaya", ratio: "3/4", pos: "50% 36%", zoom: 1, brief: "Edit portfolio → Profile & contact → Profile photo" };
    function xy() { var m = String(P.pos || "50% 36%").match(/([\d.]+)%\s+([\d.]+)%/); return m ? [+m[1], +m[2]] : [50, 36]; }
    var img = h("img", { alt: "" }), empty = h("span", { class: "ed-ph-empty" }, "Upload photo");
    var box = h("div", { class: "ed-ph-box", title: "Drag to reposition" }, [img, empty]);
    var zoom = h("input", { type: "range", min: "1", max: "3", step: "0.01", "aria-label": "Zoom" });
    var px = h("input", { type: "range", min: "0", max: "100", step: "1", "aria-label": "Horizontal position" });
    var py = h("input", { type: "range", min: "0", max: "100", step: "1", "aria-label": "Vertical position" });
    var note = h("p", { class: "ed-small" }, "");
    function paint() {
      var p = xy(), z = +P.zoom || 1;
      img.hidden = !P.src; empty.hidden = !!P.src; if (P.src) img.src = P.src;
      img.style.objectPosition = p[0] + "% " + p[1] + "%"; img.style.transformOrigin = p[0] + "% " + p[1] + "%"; img.style.transform = "scale(" + z + ")";
      zoom.value = z; px.value = p[0]; py.value = p[1];
      [zoom, px, py].forEach(function (r) { r.disabled = !P.src; });
    }
    function setPos(x, y) { P.pos = Math.max(0, Math.min(100, x)).toFixed(0) + "% " + Math.max(0, Math.min(100, y)).toFixed(0) + "%"; paint(); }
    zoom.addEventListener("input", function () { P.zoom = +zoom.value; paint(); });
    px.addEventListener("input", function () { setPos(+px.value, xy()[1]); });
    py.addEventListener("input", function () { setPos(xy()[0], +py.value); });
    var drag = null;
    box.addEventListener("pointerdown", function (ev) { if (!P.src) return; drag = { x: ev.clientX, y: ev.clientY, p: xy() }; box.setPointerCapture(ev.pointerId); });
    box.addEventListener("pointermove", function (ev) { if (!drag) return; var r = box.getBoundingClientRect(); setPos(drag.p[0] - (ev.clientX - drag.x) / r.width * 100, drag.p[1] - (ev.clientY - drag.y) / r.height * 100); });
    box.addEventListener("pointerup", function () { drag = null; });
    var file = h("input", { type: "file", accept: "image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp", "aria-label": "Upload profile photo" });
    file.addEventListener("change", function () {
      var f = file.files[0]; if (!f) return;
      upload(f, { max: 1500, quality: 0.84 }, function (u) { P.src = u; P.zoom = 1; P.pos = "50% 36%"; note.textContent = "Photo ready — click Save to keep it."; paint(); });
      file.value = "";
    });
    var rm = h("button", { class: "ed-btn ed-btn--small", type: "button" }, "Remove photo");
    rm.addEventListener("click", function () { P.src = ""; file.value = ""; note.textContent = "Photo removed — click Save to confirm."; paint(); });
    var reset = h("button", { class: "ed-btn ed-btn--small", type: "button" }, "Reset crop");
    reset.addEventListener("click", function () { P.zoom = 1; P.pos = "50% 36%"; paint(); });
    var alt = h("input", { type: "text", "aria-label": "Photo alt text" }); alt.value = P.alt || ""; alt.addEventListener("input", function () { P.alt = alt.value; });
    paint();
    return h("div", { class: "ed-ph" }, [box, h("div", { class: "ed-ph-side" }, [
      h("div", { class: "ed-field" }, [h("label", {}, "Photo (JPG, PNG or WebP)"), file]),
      h("div", { class: "ed-field" }, [h("label", {}, "Zoom"), zoom]),
      h("div", { class: "ed-field" }, [h("label", {}, "Horizontal position"), px]),
      h("div", { class: "ed-field" }, [h("label", {}, "Vertical position"), py]),
      h("div", { class: "ed-field" }, [h("label", {}, "Alt text (read by screen readers, not displayed)"), alt]),
      h("div", { class: "ed-row" }, [reset, rm]), note,
      h("p", { class: "ed-small" }, "The preview is the exact 3:4 frame shown on the CV page. Drag the preview to reposition. Without a photo, nothing is shown to visitors.")
    ])]);
  }

  /* ---------- CV document ---------- */
  function cvPanel() {
    var S = work.SITE, box = h("div", { class: "ed-cv" });
    function curName() { if (!S.cvFile) return ""; return S.cvName || (decodeURIComponent((S.cvFile.split("?")[0].split("/").pop()) || "") || "CV"); }
    function draw() {
      box.replaceChildren();
      box.appendChild(h("h3", {}, "CV document"));
      box.appendChild(h("p", {}, "The “Download my CV” button on your CV page downloads this document (PDF or Word .docx) as “Selin_Kaya_CV”. Upload a new file whenever you update your CV, then Save and publish."));
      var has = !!S.cvFile, isLocal = /^blob:/.test(S.cvFile || "");
      box.appendChild(h("p", { class: "ed-cv-now" }, has ? [h("b", {}, "Current document: "), curName(), isLocal ? (localStorage.getItem("sk.cvpub") === SKStore.keyOf(S.cvFile) ? " — published" : " — saved in this browser, not published yet") : " — published"] : "No CV uploaded yet. Until you upload one, the button opens the print dialog on the CV page."));
      var file = h("input", { type: "file", accept: ".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document", "aria-label": "Upload CV (PDF or DOCX)" });
      file.addEventListener("change", function () {
        var f = file.files[0]; if (!f) return; notify("Reading “" + f.name + "”…", "ok");
        SKStore.addDocument(f).then(function (r) { S.cvFile = r.url; S.cvName = f.name; notify("CV ready (" + Math.round(r.blob.size / 1024) + " KB). Click Save, then publish it in Save & publish.", "ok"); draw(); },
          function (e) { notify("Upload failed — " + (e && e.message ? e.message : e), "error"); file.value = ""; });
      });
      var row = h("div", { class: "ed-row" }, [file]);
      if (has) {
        var ext = /^blob:/.test(S.cvFile) ? ((SKStore.blobOf(S.cvFile) || {}).type === "application/pdf" ? "pdf" : "docx") : ((/\.(pdf|docx)(\?|$)/i.exec(S.cvFile) || [, "pdf"])[1]);
        var prev = h("a", { class: "ed-btn ed-btn--small", href: S.cvFile, target: "_blank", rel: "noopener" }, ext === "pdf" ? "Preview" : "Open");
        var dl = h("a", { class: "ed-btn ed-btn--small", href: S.cvFile, download: "Selin_Kaya_CV." + ext }, "Download");
        var rm = h("button", { class: "ed-btn ed-btn--small", type: "button" }, "Remove");
        rm.addEventListener("click", function () { if (confirm("Remove the CV document? Publish afterwards to remove it for visitors too.")) { S.cvFile = ""; S.cvName = ""; draw(); } });
        row.appendChild(prev); row.appendChild(dl); row.appendChild(rm);
      }
      box.appendChild(row);
      box.appendChild(h("p", { class: "ed-small" }, "Accepted: PDF or DOCX, up to 15 MB. “Save” keeps the file in this browser; visitors receive it once you publish (Save & publish → Publish to GitHub, or the publish package)."));
    }
    draw(); return box;
  }

  /* ---------- schemas ---------- */
  var CH = [["istanbul", "Istanbul"], ["lille", "Lille"], ["paris", "Paris"]];
  function logoOpts() { return [["", "— none —"]].concat(Object.keys(work.LOGOS).map(function (k) { return [k, work.LOGOS[k].name || k]; })); }
  var F = {
    site: [
      { k: "name", l: "Name" }, { k: "headline", l: "One-line headline (homepage)", wide: true }, { k: "location", l: "Location" },
      { k: "description", l: "Search-engine description", t: "area", wide: true },
      { k: "contact", l: "Contact & links", t: "obj", f: [{ k: "email", l: "Email" }, { k: "phone", l: "Phone number" }, { k: "linkedin", l: "LinkedIn URL", wide: true }] },
    ],
    about: [{ k: "summary", l: "Biography", t: "area", rows: 5, wide: true }, { k: "personal", l: "Personal introduction", t: "area", rows: 4, wide: true }, { k: "ambitions", l: "Career ambitions (shown on the Paris page)", t: "area", rows: 3, wide: true }],
    chapter: [{ k: "place", l: "Place" }, { k: "coords", l: "Coordinates" }],
    edu: [
      { k: "school", l: "School / university" }, { k: "degree", l: "Degree / programme" }, { k: "dates", l: "Dates" }, { k: "location", l: "Location" },
      { k: "chapter", l: "Chapter", t: "select", o: CH }, { k: "logo", l: "Logo", t: "select", o: logoOpts }, { k: "notes", l: "Notes", wide: true }, { k: "hidden", l: "Hide on the website", t: "bool" }
    ],
    exp: [
      { k: "company", l: "Company" }, { k: "role", l: "Job title" }, { k: "dates", l: "Dates" }, { k: "location", l: "Location" },
      { k: "kind", l: "Type (Internship, Alternance…)" }, { k: "chapter", l: "Chapter", t: "select", o: CH }, { k: "logo", l: "Logo", t: "select", o: logoOpts },
      { k: "summary", l: "Description", t: "area", rows: 4, wide: true }, { k: "responsibilities", l: "Responsibilities", t: "list", rows: 4, wide: true }, { k: "skills", l: "Skills developed", t: "list", rows: 3, wide: true },
      { k: "current", l: "Current position (Paris band)", t: "bool" }, { k: "hidden", l: "Hide on the website", t: "bool" }
    ],
    proj: [
      { k: "title", l: "Title" }, { k: "subtitle", l: "Subtitle" }, { k: "context", l: "Context line" }, { k: "organization", l: "Organisation" },
      { k: "year", l: "Year" }, { k: "role", l: "My role" }, { k: "team", l: "Team" }, { k: "chapter", l: "Chapter", t: "select", o: CH },
      { k: "logo", l: "Logo", t: "select", o: logoOpts }, { k: "skills", l: "Skills", t: "list", wide: true },
      { k: "sections", l: "Sections (Brief, Challenge, Strategy, Execution, Outcome…)", t: "arr", title: function (s) { return s.title; }, blank: function () { return { title: "New section", body: [] }; },
        f: [{ k: "title", l: "Section title" }, { k: "lead", l: "Large lead paragraph", t: "bool" }, { k: "body", l: "Text", t: "paras", rows: 5, wide: true }] },
      { k: "gallery", l: "Visual documentation (real project images)", t: "arr", title: function (g) { return g.caption; }, blank: function () { return { src: "", caption: "" }; },
        f: [{ k: "caption", l: "Caption" }, { k: "description", l: "Description (shown under the caption)", t: "area", rows: 2, wide: true }, { k: "src", l: "Image", t: "img", max: 1800, wide: true }] },
      { k: "featured", l: "Featured image beside the introduction", t: "obj", when: function (o) { return !!o.art; }, f: [
        { k: "src", l: "Image (shown complete, never cropped)", t: "img", max: 2400, wide: true }, { k: "caption", l: "Caption (under the image)", wide: true },
        { k: "description", l: "Description (under the caption)", t: "area", rows: 2, wide: true }, { k: "alt", l: "Alt text (screen readers, not displayed)", wide: true }] },
      { k: "confidential", l: "Confidential client work (adds a note)", t: "bool" }, { k: "hidden", l: "Hide on the website", t: "bool" }
    ]
  };
  function stdArr(label, key, title, blank, f) { return { k: key, l: label, t: "arr", title: title, blank: blank, f: f }; }

  /* ---------- tabs ---------- */
  var TABS = [
    ["profile", "Profile & contact"], ["chapters", "City chapters"], ["education", "Education"], ["experience", "Experience"],
    ["cv", "CV Document"], ["projects", "Projects"], ["skills", "Skills & languages"], ["logos", "Logos"], ["photos", "Photos"], ["data", "Save & publish"]
  ];
  function panel() {
    var p = h("div", { class: "ed-panel" });
    if (tab === "cv") p.appendChild(cvPanel());
    if (tab === "profile") { p.appendChild(h("h3", {}, "Profile photo (CV page)")); p.appendChild(profilePhoto()); p.appendChild(h("h3", {}, "Profile")); p.appendChild(fields(work.SITE, F.site)); p.appendChild(h("h3", {}, "Biography")); p.appendChild(fields(work.ABOUT, F.about)); }
    if (tab === "chapters") CH.forEach(function (c) { p.appendChild(h("h3", {}, c[1])); p.appendChild(fields(work.CHAPTERS[c[0]], F.chapter)); });
    if (tab === "education") p.appendChild(arr(work, stdArr("Education (high school, universities)", "EDUCATION", function (e) { return e.school; }, function () { return { chapter: "istanbul", logo: "", school: "", degree: "", dates: "", location: "", notes: "" }; }, F.edu)));
    if (tab === "experience") p.appendChild(arr(work, stdArr("Internships & jobs (order = display order)", "EXPERIENCES", function (e) { return (e.company || "") + (e.role ? " — " + e.role : ""); }, function () { return { id: "x" + Date.now(), chapter: "istanbul", logo: "", kind: "", company: "", role: "", dates: "", location: "", summary: "", responsibilities: [], skills: [] }; }, F.exp)));
    if (tab === "projects") p.appendChild(arr(work, stdArr("Projects / case studies", "PROJECTS", function (e) { return e.title; }, function () { return { id: "p" + Date.now(), chapter: "lille", title: "", subtitle: "", context: "", organization: "", year: "", role: "", team: "", skills: [], gallery: [], sections: [{ title: "Brief", lead: true, body: [] }, { title: "Challenge", body: [] }, { title: "Strategy", body: [] }, { title: "Execution", body: [] }, { title: "Outcome", body: [] }] }; }, F.proj)));
    if (tab === "skills") {
      p.appendChild(arr(work, stdArr("Skill groups", "SKILLS", function (g) { return g.group; }, function () { return { group: "", items: [] }; }, [{ k: "group", l: "Group" }, { k: "items", l: "Skills", t: "list", wide: true }])));
      p.appendChild(arr(work, stdArr("Languages", "LANGUAGES", function (g) { return g.name; }, function () { return { name: "", level: "" }; }, [{ k: "name", l: "Language" }, { k: "level", l: "Level" }])));
      var o = { ACHIEVEMENTS: work.ACHIEVEMENTS, CERTIFICATIONS: work.CERTIFICATIONS };
      p.appendChild(fields(o, [{ k: "ACHIEVEMENTS", l: "Achievements", t: "list", wide: true }, { k: "CERTIFICATIONS", l: "Certifications", t: "list", wide: true }]));
      work.ACHIEVEMENTS = o.ACHIEVEMENTS; work.CERTIFICATIONS = o.CERTIFICATIONS;   // lists are replaced on input, so re-link after edits
      p.addEventListener("input", function () { work.ACHIEVEMENTS = o.ACHIEVEMENTS; work.CERTIFICATIONS = o.CERTIFICATIONS; });
    }
    if (tab === "logos") {
      p.appendChild(h("p", { class: "ed-note" }, "Upload each organisation's official logo (PNG/SVG/WebP, ideally transparent). Until a logo is added, a neutral monogram tile is shown."));
      Object.keys(work.LOGOS).forEach(function (id) {
        p.appendChild(h("details", { class: "ed-item" }, [h("summary", {}, work.LOGOS[id].name || id), fields(work.LOGOS[id], [{ k: "name", l: "Organisation" }, { k: "mono", l: "Monogram (shown without a file)" }, { k: "file", l: "Logo file", t: "img", max: 700, wide: true }, { k: "wide", l: "Wide wordmark (horizontal logo)", t: "bool" }])]));
      });
      var nid = h("input", { type: "text", placeholder: "new-logo-id (letters, no spaces)", "aria-label": "New logo id" }), add = h("button", { class: "ed-btn", type: "button" }, "+ Add a logo slot");
      add.addEventListener("click", function () { var k = nid.value.trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-"); if (!k || work.LOGOS[k]) return; work.LOGOS[k] = { name: nid.value.trim(), mono: nid.value.trim().slice(0, 2).toUpperCase(), file: "" }; render(); });
      p.appendChild(h("div", { class: "ed-row" }, [nid, add]));
    }
    if (tab === "photos") {
      p.appendChild(h("p", { class: "ed-note" }, "Real photographs only. Slots without a photo are hidden from visitors. Upload your own or properly licensed images (keep the credit in the description). Photos are resized to 2000 px."));
      Object.keys(work.PHOTOS).filter(function (k) { return k !== "profile"; }).forEach(function (k) {
        p.appendChild(h("details", { class: "ed-item" }, [h("summary", {}, k.replace(/-/g, " ")), fields(work.PHOTOS[k], [{ k: "src", l: "Photo", t: "img", max: 2000, wide: true }, { k: "caption", l: "Caption (shown under the photo)", wide: true }, { k: "description", l: "Description (shown under the caption)", t: "area", rows: 2, wide: true }, { k: "alt", l: "Alt text (read by screen readers, not displayed)", wide: true }, { k: "brief", l: "Note to self (what to put here)", wide: true }])]));
      });
    }
    if (tab === "data") p.appendChild(dataPanel());
    return p;
  }

  function size() { try { return (JSON.stringify(SKStore.toRefs(work)).length / 1024).toFixed(1); } catch (e) { return "?"; } }
  function save() {
    // Photographs are already in IndexedDB; only short references go to localStorage.
    return SKStore.adopt(work).then(function () {
      var refs = SKStore.toRefs(work);
      try { localStorage.setItem(KEY, JSON.stringify(refs)); } catch (e) { throw new Error("Your text content could not be saved in this browser (" + SKStore.friendly(e) + "). Use “Export content file” in Save & publish to keep a copy."); }
      return SKStore.gc(refs).catch(function () {});
    }).then(function () { return true; }, function (e) { notify("Save failed — " + (e && e.message ? e.message : e), "error"); return false; });
  }
  function overrideText(content) { return "/* Published content — generated by Edit Mode on " + new Date().toISOString().slice(0, 10) + ". */\nvar CONTENT_OVERRIDE = " + JSON.stringify(content, null, 1) + ";\n"; }
  function download(blob, name) { var a = h("a", { href: URL.createObjectURL(blob), download: name }); document.body.appendChild(a); a.click(); a.remove(); }

  /* ---------- publishing: GitHub (one commit) or a downloadable package ---------- */
  var GH_KEY = "sk.gh.v1";
  function ghCfg() { try { return JSON.parse(localStorage.getItem(GH_KEY) || "null") || JSON.parse(sessionStorage.getItem(GH_KEY) || "null") || {}; } catch (e) { return {}; } }
  function gh(cfg, path, method, body) {
    return fetch("https://api.github.com/repos/" + cfg.repo + path, {
      method: method || "GET", headers: { Authorization: "Bearer " + cfg.token, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) {
          var m = j && j.message ? j.message : "HTTP " + r.status;
          if (r.status === 401) m = "GitHub rejected the token (expired or wrong). " + m;
          else if (r.status === 403 || r.status === 404) m = "GitHub refused access to “" + cfg.repo + "”. Check the repository name and that the token has Contents: Read and write on it. (" + m + ")";
          throw new Error(m);
        }
        return j;
      });
    }, function () { throw new Error("Could not reach GitHub. Check your internet connection."); });
  }
  function publishGitHub(cfg, setMsg) {
    var branch = cfg.branch || "main", prefix = (cfg.folder || "").replace(/^\/+|\/+$/g, ""), pre = prefix ? prefix + "/" : "";
    var pub, parent, baseTree;
    return SKStore.adopt(work).then(function () {
      pub = SKStore.toPublished(work); setMsg("Contacting GitHub…");
      return gh(cfg, "/git/ref/heads/" + encodeURIComponent(branch));
    }).then(function (ref) { parent = ref.object.sha; return gh(cfg, "/git/commits/" + parent); })
      .then(function (c) { baseTree = c.tree.sha; return gh(cfg, "/git/trees/" + baseTree + "?recursive=1"); })
      .then(function (tree) {
        var keep = {}; pub.files.forEach(function (f) { keep[pre + f.path] = true; });
        var stale = (tree.tree || []).filter(function (t) { return t.type === "blob" && t.path.indexOf(pre + "assets/uploads/") === 0 && !keep[t.path]; });
        var cvRef = ((pub.content.SITE || {}).cvFile || "").split("?")[0];
        (tree.tree || []).forEach(function (t) { if (t.type === "blob" && t.path.indexOf(pre + "assets/cv/Selin_Kaya_CV.") === 0 && t.path !== pre + cvRef) stale.push(t); });
        var entries = stale.map(function (t) { return { path: t.path, mode: "100644", type: "blob", sha: null }; });
        var n = 0;
        var jobs = pub.files.map(function (f) {
          return SKStore.blobBase64(f.blob).then(function (b64) { return gh(cfg, "/git/blobs", "POST", { content: b64, encoding: "base64" }); }).then(function (b) {
            entries.push({ path: pre + f.path, mode: "100644", type: "blob", sha: b.sha }); setMsg("Uploading images… " + (++n) + "/" + pub.files.length);
          });
        });
        return Promise.all(jobs).then(function () { return gh(cfg, "/git/blobs", "POST", { content: overrideText(pub.content), encoding: "utf-8" }); })
          .then(function (b) { entries.push({ path: pre + "js/content-override.js", mode: "100644", type: "blob", sha: b.sha }); setMsg("Creating commit…"); return gh(cfg, "/git/trees", "POST", { base_tree: baseTree, tree: entries }); });
      })
      .then(function (t) { return gh(cfg, "/git/commits", "POST", { message: "Update portfolio content (Edit Mode)", tree: t.sha, parents: [parent] }); })
      .then(function (c) { return gh(cfg, "/git/refs/heads/" + encodeURIComponent(branch), "PATCH", { sha: c.sha }); })
      .then(function () { try { var u = (work.SITE || {}).cvFile; localStorage.setItem("sk.cvpub", SKStore.keyOf(u) || ""); } catch (e) {} });
  }
  function publishPanel() {
    var cfg = ghCfg(), box = h("div", { class: "ed-publish" });
    function inp(k, l, ph, type) { var i = h("input", { type: type || "text", placeholder: ph || "" }); i.value = cfg[k] || ""; i.addEventListener("input", function () { cfg[k] = i.value.trim(); }); return h("div", { class: "ed-field" }, [h("label", {}, l), i]); }
    var remember = h("input", { type: "checkbox" }); remember.checked = !!localStorage.getItem(GH_KEY);
    var msg = h("p", { class: "ed-small", role: "status", "aria-live": "polite" }, "");
    var go = h("button", { class: "ed-btn ed-btn--primary", type: "button" }, "Publish to GitHub");
    go.addEventListener("click", function () {
      if (!/^[\w.-]+\/[\w.-]+$/.test(cfg.repo || "")) { notify("Enter the repository as owner/name, e.g. selkay00/portfolio.", "error"); return; }
      if (!cfg.token) { notify("Paste your GitHub access token first.", "error"); return; }
      try { sessionStorage.setItem(GH_KEY, JSON.stringify(cfg)); if (remember.checked) localStorage.setItem(GH_KEY, JSON.stringify(cfg)); else localStorage.removeItem(GH_KEY); } catch (e) {}
      go.disabled = true; msg.textContent = "Preparing…";
      publishGitHub(cfg, function (t) { msg.textContent = t; }).then(function () {
        msg.textContent = "Published ✓ — your host will update the website in about a minute."; notify("Published to GitHub.", "ok");
      }, function (e) { msg.textContent = ""; notify("Publishing failed — " + (e && e.message ? e.message : e), "error"); }).then(function () { go.disabled = false; });
    });
    var pkg = h("button", { class: "ed-btn", type: "button" }, "Download publish package (.zip)");
    pkg.addEventListener("click", function () {
      pkg.disabled = true;
      SKStore.adopt(work).then(function () {
        var pub = SKStore.toPublished(work), enc = new TextEncoder();
        return Promise.all(pub.files.map(function (f) { return SKStore.blobBytes(f.blob).then(function (d) { return { path: f.path, data: d }; }); })).then(function (list) {
          list.unshift({ path: "js/content-override.js", data: enc.encode(overrideText(pub.content)) });
          download(SKStore.zip(list), "portfolio-publish-package.zip"); notify("Package downloaded. Unzip it over your website folder (see the instructions above).", "ok");
        });
      }).catch(function (e) { notify("Could not build the package — " + (e && e.message ? e.message : e), "error"); }).then(function () { pkg.disabled = false; });
    });
    box.appendChild(h("h3", {}, "Publish photos and content for all visitors"));
    box.appendChild(h("p", {}, "“Save” keeps your work in this browser. “Publish” makes it visible to everyone: your photos become real files in assets/uploads/ and js/content-override.js is updated, in a single step."));
    box.appendChild(h("div", { class: "ed-grid" }, [inp("repo", "GitHub repository (owner/name)", "selkay00/portfolio"), inp("branch", "Branch", "main"), inp("folder", "Site folder inside the repository (leave empty if the site is at the root)", ""), inp("token", "Access token (fine-grained, Contents: Read and write)", "github_pat_…", "password")]));
    box.appendChild(h("div", { class: "ed-field ed-check" }, [remember, h("label", {}, "Remember these details on this browser (the token is otherwise forgotten when you close the tab)")]));
    box.appendChild(h("div", { class: "ed-row" }, [go, pkg])); box.appendChild(msg);
    box.appendChild(h("p", { class: "ed-small" }, "No GitHub? Use the package button: unzip it into your website folder (FTP or your host's file manager) and overwrite the files. Your token is only sent to api.github.com and is never included in exports."));
    return box;
  }
  /* ---------- backup / restore / image check ---------- */
  function imageRefs() {   // every picture the site uses, with a readable label
    var out = [];
    Object.keys(work.PHOTOS || {}).forEach(function (k) { if (work.PHOTOS[k].src) out.push([k.replace(/-/g, " ") + " (photo)", work.PHOTOS[k].src]); });
    Object.keys(work.LOGOS || {}).forEach(function (k) { if (work.LOGOS[k].file) out.push([(work.LOGOS[k].name || k) + " (logo)", work.LOGOS[k].file]); });
    (work.PROJECTS || []).forEach(function (p) {
      (p.gallery || []).forEach(function (g) { if (g.src) out.push([(p.title || p.id) + " gallery: " + (g.caption || "image"), g.src]); });
      if (p.featured && p.featured.src) out.push([(p.title || p.id) + " featured image", p.featured.src]);
    });
    return out;
  }
  function backupPanel() {
    var box = h("div", { class: "ed-publish" }), out = h("div", { class: "ed-small", role: "status" });
    box.appendChild(h("h3", {}, "Backup, restore and check"));
    box.appendChild(h("p", {}, "Your edits and photographs live in this browser, for this exact web address only. A copy of the site opened from another folder, address or browser starts empty. Use a backup to move everything between addresses (for example from your computer to your GitHub Pages address)."));
    var info = h("p", { class: "ed-small" }, "Checking this browser's storage…"); box.appendChild(info);
    SKStore.count().then(function (n) { info.textContent = n < 0 ? "Image storage is not available in this browser window (private mode?)." : "Stored in this browser at this address: " + n + " uploaded file(s)" + (SKStore.missing.length ? "; " + SKStore.missing.length + " reference(s) point to files that are no longer in the browser." : "."); });
    var exp = h("button", { class: "ed-btn ed-btn--primary", type: "button" }, "Download full backup");
    exp.addEventListener("click", function () {
      exp.disabled = true;
      SKStore.toDataUrls(work).then(function (c) { download(new Blob([JSON.stringify({ format: "sk-backup-1", created: new Date().toISOString(), content: c })], { type: "application/json" }), "portfolio-backup.json"); notify("Backup downloaded (content, photographs, logos and CV).", "ok"); })
        .catch(function (e) { notify("Backup failed — " + (e && e.message ? e.message : e), "error"); }).then(function () { exp.disabled = false; });
    });
    var imp = h("input", { type: "file", accept: ".json,application/json", "aria-label": "Restore a backup" });
    imp.addEventListener("change", function () {
      var f = imp.files[0]; if (!f) return; var fr = new FileReader();
      fr.onload = function () {
        var o; try { o = JSON.parse(fr.result); if (o.format !== "sk-backup-1" || !o.content) throw 0; } catch (e) { notify("This is not a portfolio backup file.", "error"); return; }
        SKStore.adopt(o.content).then(function () {
          EDITABLE.forEach(function (k) { if (o.content[k] !== undefined) work[k] = o.content[k]; });
          notify("Backup loaded. Review it, then click Save.", "ok"); render();
        }, function (e) { notify("Restore failed — " + (e && e.message ? e.message : e), "error"); });
      };
      fr.readAsText(f); imp.value = "";
    });
    var chk = h("button", { class: "ed-btn", type: "button" }, "Check all pictures");
    chk.addEventListener("click", function () {
      var refs = imageRefs(), bad = [], n = 0; out.textContent = "Checking " + refs.length + " picture(s)…";
      if (!refs.length) { out.textContent = "No pictures are set yet."; return; }
      refs.forEach(function (r) {
        var i = new Image(); i.onload = i.onerror = function (ev) {
          if (ev.type === "error") bad.push(r);
          if (++n === refs.length) out.replaceChildren.apply(out, [h("p", {}, bad.length ? "Missing or unreadable (" + bad.length + " of " + refs.length + "):" : "All " + refs.length + " pictures load correctly.")].concat(bad.length ? [h("ul", {}, bad.map(function (b) { return h("li", {}, b[0] + " — " + (/^blob:/.test(b[1]) ? "stored file not found in this browser" : b[1])); }))] : []));
        };
        i.src = r[1];
      });
    });
    box.appendChild(h("div", { class: "ed-row" }, [exp, chk])); box.appendChild(h("div", { class: "ed-field" }, [h("label", {}, "Restore from a backup file"), imp])); box.appendChild(out);
    return box;
  }
  function dataPanel() {
    var d = h("div", {});
    d.appendChild(h("h3", {}, "How saving works"));
    d.appendChild(h("p", {}, "“Save” stores your edits in this browser (text in local storage, photographs compressed to WebP in the browser's image database). They stay after refreshing and closing the tab. Visitors only see them after you publish."));
    d.appendChild(publishPanel());
    d.appendChild(h("h3", {}, "Content file only"));
    var exp = h("button", { class: "ed-btn ed-btn--primary", type: "button" }, "Export content file (content-override.js)");
    exp.addEventListener("click", function () {
      SKStore.adopt(work).then(function () { download(new Blob([overrideText(SKStore.toPublished(work).content)], { type: "text/javascript" }), "content-override.js"); notify("Content file exported. Uploaded photos are not inside it — use Publish or the package to include them.", "ok"); });
    });
    var imp = h("input", { type: "file", accept: ".js,.json", "aria-label": "Import a content file" });
    imp.addEventListener("change", function () {
      var f = imp.files[0]; if (!f) return; var fr = new FileReader();
      fr.onload = function () { try { var m = String(fr.result).match(/\{[\s\S]*\}/); var o = JSON.parse(m[0]); EDITABLE.forEach(function (k) { if (o[k] !== undefined) work[k] = o[k]; }); render(); alert("Imported. Review, then click Save."); } catch (e) { alert("This file could not be read as a content file."); } };
      fr.readAsText(f);
    });
    var reset = h("button", { class: "ed-btn", type: "button" }, "Discard my local draft");
    reset.addEventListener("click", function () { if (confirm("Discard everything saved in this browser and go back to the published content?")) { localStorage.removeItem(KEY); SKStore.gc({}).catch(function () {}).then(function () { location.reload(); }); } });
    var lock = h("button", { class: "ed-btn", type: "button" }, "Lock Edit Mode"); lock.addEventListener("click", function () { try { sessionStorage.removeItem("sk.owner"); } catch (e) {} location.reload(); });
    var pw = h("button", { class: "ed-btn", type: "button" }, "Change passcode");
    pw.addEventListener("click", function () { if (confirm("Remove the current passcode? You will be asked to create a new one next time.")) { localStorage.removeItem(PASS_KEY); try { sessionStorage.removeItem("sk.owner"); } catch (e) {} location.reload(); } });
    d.appendChild(backupPanel());
    d.appendChild(h("div", { class: "ed-row" }, [exp])); d.appendChild(h("h3", {}, "Import")); d.appendChild(imp);
    d.appendChild(h("h3", {}, "Other")); d.appendChild(h("div", { class: "ed-row" }, [reset, pw, lock]));
    var info = h("p", { class: "ed-small" }, "Text draft: " + size() + " KB. Photographs are stored separately and are not limited by the 5 MB text quota.");
    d.appendChild(info);
    SKStore.usage().then(function (u) { if (u && u.quota) info.textContent += " Browser storage used: " + (u.usage / 1048576).toFixed(1) + " MB of " + Math.round(u.quota / 1048576) + " MB available."; });
    return d;
  }

  function render() {
    var body = root.querySelector(".ed-body"); body.replaceChildren(panel());
    root.querySelectorAll(".ed-tabs button").forEach(function (b) { b.setAttribute("aria-selected", b.getAttribute("data-t") === tab ? "true" : "false"); });
  }
  function openEditor() {
    if (root) return;
    work = snapshot();
    var status = h("span", { class: "ed-status", "aria-live": "polite" }, localStorage.getItem(KEY) ? "Local draft active" : "Showing published content");
    var saveB = h("button", { class: "ed-btn ed-btn--primary", type: "button" }, "Save");
    var closeB = h("button", { class: "ed-btn", type: "button" }, "Close");
    var tabs = h("div", { class: "ed-tabs", role: "tablist" }, TABS.map(function (t) { var b = h("button", { type: "button", role: "tab", "data-t": t[0] }, t[1]); b.addEventListener("click", function () { tab = t[0]; render(); }); return b; }));
    root = h("div", { id: "editor", role: "dialog", "aria-modal": "true", "aria-label": "Edit portfolio" }, h("div", { class: "ed-shell" }, [
      h("div", { class: "ed-head" }, [h("strong", {}, "Edit portfolio"), status, h("span", { class: "ed-grow" }), saveB, closeB]), tabs, h("div", { class: "ed-body" })
    ]));
    document.body.appendChild(root); document.documentElement.classList.add("ed-lock"); render(); saveB.focus();
    saveB.addEventListener("click", function () { saveB.disabled = true; save().then(function (ok) { saveB.disabled = false; if (ok) { status.textContent = "Saved ✓ — reloading…"; setTimeout(function () { location.reload(); }, 450); } }); });
    closeB.addEventListener("click", closeEditor);
    root.addEventListener("keydown", function (e) { if (e.key === "Escape") closeEditor(); });
  }
  function closeEditor() { if (!root) return; if (JSON.stringify(work) !== JSON.stringify(snapshot()) && !confirm("Close without saving your changes?")) return; root.remove(); root = null; document.documentElement.classList.remove("ed-lock"); }

  document.getElementById("editToggle").addEventListener("click", function () { if (window.SK.isOwner()) openEditor(); else gate(); });
  if (/[?&]edit\b/.test(location.search) && window.SK.isOwner()) openEditor();
});

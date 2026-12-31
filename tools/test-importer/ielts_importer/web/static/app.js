"use strict";
/* Teacher's review app. Plain JS, no build step. All text from the book is inserted as text, never as HTML. */

const TYPES = {
  MCQ_SINGLE: ["CHOICE"], MCQ_MULTI: ["MULTI_CHOICE"], TRUE_FALSE_NOT_GIVEN: ["CHOICE"], YES_NO_NOT_GIVEN: ["CHOICE"],
  MATCHING_HEADINGS: ["CHOICE"], MATCHING_INFORMATION: ["CHOICE"], MATCHING_FEATURES: ["CHOICE"],
  MATCHING_SENTENCE_ENDINGS: ["CHOICE"], SENTENCE_COMPLETION: ["TEXT", "CHOICE"], SUMMARY_COMPLETION: ["TEXT", "CHOICE"],
  NOTE_COMPLETION: ["TEXT"], TABLE_COMPLETION: ["TEXT"], FORM_COMPLETION: ["TEXT"], FLOW_CHART_COMPLETION: ["TEXT", "CHOICE"],
  DIAGRAM_LABEL_COMPLETION: ["TEXT"], MAP_PLAN_LABELLING: ["CHOICE", "TEXT"], SHORT_ANSWER: ["TEXT"],
};
const TYPE_VI = {
  MCQ_SINGLE: "Trắc nghiệm 1 đáp án", MCQ_MULTI: "Trắc nghiệm nhiều đáp án", TRUE_FALSE_NOT_GIVEN: "True/False/Not Given",
  YES_NO_NOT_GIVEN: "Yes/No/Not Given", MATCHING_HEADINGS: "Nối tiêu đề", MATCHING_INFORMATION: "Nối thông tin – đoạn",
  MATCHING_FEATURES: "Nối đặc điểm", MATCHING_SENTENCE_ENDINGS: "Nối vế câu", SENTENCE_COMPLETION: "Hoàn thành câu",
  SUMMARY_COMPLETION: "Hoàn thành tóm tắt", NOTE_COMPLETION: "Hoàn thành ghi chú", TABLE_COMPLETION: "Hoàn thành bảng",
  FORM_COMPLETION: "Hoàn thành biểu mẫu", FLOW_CHART_COMPLETION: "Hoàn thành sơ đồ quy trình",
  DIAGRAM_LABEL_COMPLETION: "Điền nhãn sơ đồ", MAP_PLAN_LABELLING: "Điền nhãn bản đồ", SHORT_ANSWER: "Trả lời ngắn",
  UNKNOWN: "— Chưa nhận ra, hãy chọn —",
};
const FORMAT_VI = { TEXT: "Điền chữ", CHOICE: "Chọn 1", MULTI_CHOICE: "Chọn nhiều" };
const SEVERITY_VI = { block: "Lỗi chặn", review: "Cần xem", info: "Ghi chú" };

const $app = document.getElementById("app");
const state = { config: null, doc: null, dirty: false, key: null, page: null };

/* ---------- small helpers ---------- */
function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "class") el.className = v;
    else if (k === "value") el.value = v;
    else if (k === "checked") el.checked = !!v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of children.flat()) if (c !== null && c !== undefined && c !== false) el.append(c instanceof Node ? c : String(c));
  return el;
}
async function api(path, options = {}) {
  const init = { ...options };
  if (init.json !== undefined) { init.body = JSON.stringify(init.json); init.headers = { "Content-Type": "application/json" }; delete init.json; }
  const res = await fetch(`/api${path}`, init);
  const body = res.headers.get("content-type")?.includes("json") ? await res.json() : null;
  if (!res.ok) throw new Error(body?.detail ? (typeof body.detail === "string" ? body.detail : JSON.stringify(body.detail)) : res.statusText);
  return body;
}
function toast(message, error = false) {
  const t = document.getElementById("toast");
  t.textContent = message; t.className = error ? "toast error" : "toast"; t.hidden = false;
  clearTimeout(toast.timer); toast.timer = setTimeout(() => (t.hidden = true), error ? 9000 : 3500);
}
function badges(flags) {
  if (!flags) return [];
  const out = [];
  if (flags.block) out.push(h("span", { class: "badge block" }, `${flags.block} lỗi chặn`));
  if (flags.review) out.push(h("span", { class: "badge review" }, `${flags.review} cần xem`));
  if (!flags.block && !flags.review) out.push(h("span", { class: "badge ok" }, "Không còn lỗi"));
  return out;
}
function crumbs(...items) {
  const nav = document.getElementById("crumbs");
  nav.replaceChildren(...items.flatMap((it, i) => [i ? " › " : "", it.href ? h("a", { href: it.href }, it.label) : it.label]));
}
/** Runs a background job and shows its progress inside `box`. Resolves with the job result. */
async function runJob(start, box) {
  const job = await start();
  const bar = h("div", { style: "width:0%" });
  const msg = h("div", { class: "small muted" }, job.label);
  box?.replaceChildren(msg, h("div", { class: "progress" }, bar));
  for (;;) {
    await new Promise((r) => setTimeout(r, 1000));
    const j = await api(`/jobs/${job.id}`);
    bar.style.width = `${Math.round(j.progress * 100)}%`;
    msg.textContent = `${j.label}${j.message ? " — " + j.message : ""}`;
    if (j.status === "done") { box?.replaceChildren(); return j.result; }
    if (j.status === "error") { box?.replaceChildren(); throw new Error(j.error); }
  }
}
function setDirty(v = true) {
  state.dirty = v;
  document.getElementById("save-btn")?.classList.toggle("dirty", v);
}
window.addEventListener("beforeunload", (e) => { if (state.dirty) { e.preventDefault(); e.returnValue = ""; } });

/* ---------- routing ---------- */
async function route() {
  if (state.dirty && state.key && !location.hash.startsWith(`#/review/${state.key}`)) {
    if (!confirm("Bạn có thay đổi chưa lưu. Rời trang này?")) { history.back(); return; }
    setDirty(false);
  }
  const parts = location.hash.replace(/^#\/?/, "").split("/").map(decodeURIComponent);
  try {
    state.config ??= await api("/config");
    if (parts[0] === "book") await showPlan(parts[1]);
    else if (parts[0] === "review") await showReview(parts[1], Number(parts[2]), parts[3]);
    else await showLibrary();
  } catch (e) {
    $app.replaceChildren(h("div", { class: "card" }, h("h2", {}, "Có lỗi"), h("p", {}, e.message), h("a", { href: "#/" }, "Về trang đầu")));
  }
}
window.addEventListener("hashchange", route);
route();

/* ---------- library ---------- */
async function showLibrary() {
  crumbs({ label: "Thư viện sách" });
  state.key = null;
  const books = await api("/books");
  const pdfInput = h("input", { type: "file", accept: ".pdf,application/pdf" });
  const audioInput = h("input", { type: "file", accept: "audio/*", multiple: true });
  const progress = h("div");
  const upload = h("button", { class: "primary", onclick: async () => {
    if (!pdfInput.files[0]) return toast("Hãy chọn file PDF của sách", true);
    const form = new FormData();
    form.append("pdf", pdfInput.files[0]);
    for (const f of audioInput.files) form.append("audio_files", f);
    upload.disabled = true;
    try {
      const result = await runJob(() => api("/books", { method: "POST", body: form }), progress);
      toast("Đã phân loại trang. Hãy kiểm tra bản đồ trang.");
      location.hash = `#/book/${result.book}`;
    } catch (e) { toast(e.message, true); } finally { upload.disabled = false; }
  } }, "Tải lên và phân loại trang");

  const list = books.length ? books.map(bookCard) : [h("p", { class: "muted" }, "Chưa có sách nào. Hãy tải sách đầu tiên lên ở trên.")];
  $app.replaceChildren(
    h("div", { class: "card" },
      h("h1", {}, "Thêm sách mới"),
      h("div", { class: "row" },
        h("div", {}, h("label", {}, "File PDF của sách"), pdfInput),
        h("div", {}, h("label", {}, "File audio Listening (mỗi test một file, có thể chọn nhiều)"), audioInput)),
      h("p", {}, upload), progress,
      h("ul", { class: "steps" }, ["1. Tải sách lên", "2. Kiểm tra bản đồ trang", "3. Quét từng test", "4. Xem lại và sửa", "5. Xuất bản cuối"].map((s) => h("li", {}, s))),
      h("p", { class: "small muted" }, `Mọi file được lưu trên máy này tại: ${state.config.output_root}. Sách bản quyền: chỉ dùng nội bộ.`)),
    ...list);
}

function bookCard(book) {
  const rows = book.tests.map((t) => h("tr", {}, h("td", {}, `Test ${t.test_no}`),
    ...["reading", "listening"].map((skill) => h("td", {}, testCell(book.book, t, skill)))));
  return h("div", { class: "card" },
    h("h2", {}, book.book, " ", h("span", { class: "muted small" }, `${book.pdf} · ${book.pages} trang`)),
    book.warnings.length ? h("p", { class: "small" }, h("span", { class: "badge review" }, "Lưu ý"), book.warnings.join("; ")) : null,
    h("p", {}, h("a", { class: "btn", href: `#/book/${book.book}` }, "Bản đồ trang")),
    h("table", {}, h("tr", {}, h("th", {}, ""), h("th", {}, "Reading"), h("th", {}, "Listening")), rows));
}

function testCell(book, t, skill) {
  const info = t[skill];
  const box = h("div");
  const scan = h("button", { onclick: async () => {
    scan.disabled = true;
    try {
      await runJob(() => api(`/books/${book}/tests/${t.test_no}/${skill}/scan`, { method: "POST" }), box);
      location.hash = `#/review/${book}/${t.test_no}/${skill}`;
    } catch (e) { toast(e.message, true); scan.disabled = false; }
  } }, info.scanned ? "Quét lại" : "Quét");
  if (!info.scanned) return [scan, box];
  return [h("a", { class: "btn primary", href: `#/review/${book}/${t.test_no}/${skill}` }, "Xem lại"), " ",
    ...badges(info.flags), info.ready ? h("span", { class: "badge ok" }, "Đã xuất") : null,
    h("div", { class: "small muted" }, `${info.questions} câu`), h("details", {}, h("summary", { class: "small muted" }, "Quét lại từ đầu"),
      h("p", { class: "small" }, "Quét lại sẽ ghi đè các chỉnh sửa của bạn."), scan), box];
}

/* ---------- page map ---------- */
async function showPlan(book) {
  crumbs({ label: "Thư viện sách", href: "#/" }, { label: `${book}: bản đồ trang` });
  const plan = await api(`/books/${book}/plan`);
  const preview = h("img", { alt: "", style: "width:100%" });
  const showPage = (p) => { preview.src = `/api/books/${book}/page/${p}.png?dpi=80`; };
  const pagesInput = (obj, key) => h("input", { type: "text", value: (obj[key] || []).join(", "),
    onchange: (e) => { obj[key] = parsePages(e.target.value); }, onfocus: (e) => { const p = parsePages(e.target.value)[0]; if (p) showPage(p); } });
  const table = h("table", {}, h("tr", {}, h("th", {}, "Test"), h("th", {}, "Listening (trang của Part 1–4, đáp án, audio)"), h("th", {}, "Reading (trang của Passage 1–3, đáp án)")),
    plan.tests.map((t) => {
      const lp = t.listening.parts, rp = t.reading.passages;
      for (const n of ["1", "2", "3", "4"]) lp[n] ??= [];
      for (const n of ["1", "2", "3"]) rp[n] ??= [];
      return h("tr", {}, h("td", {}, h("b", {}, `Test ${t.test_no}`)),
        h("td", {}, ["1", "2", "3", "4"].map((n) => h("div", {}, h("label", {}, `Part ${n}`), pagesInput(lp, n))),
          h("label", {}, "Trang đáp án"), pagesInput(t.listening, "key_pages"),
          h("div", { class: "small muted" }, `Audio: ${t.listening.audio ? t.listening.audio.split(/[\\/]/).pop() : "chưa có"}`)),
        h("td", {}, ["1", "2", "3"].map((n) => h("div", {}, h("label", {}, `Passage ${n}`), pagesInput(rp, n))),
          h("label", {}, "Trang đáp án"), pagesInput(t.reading, "key_pages")));
    }));
  const save = h("button", { class: "primary", onclick: async () => {
    try { await api(`/books/${book}/plan`, { method: "PUT", json: plan }); toast("Đã lưu bản đồ trang"); } catch (e) { toast(e.message, true); }
  } }, "Lưu bản đồ trang");
  const ignored = Object.entries(plan.ignored || {}).filter(([, v]) => v.length).map(([k, v]) => `${k}: ${compactPages(v)}`).join(" · ");
  $app.replaceChildren(h("div", { class: "review-layout" },
    h("div", { class: "card" }, h("h1", {}, "Bản đồ trang"),
      h("p", { class: "small muted" }, "Máy đã tự tìm trang của từng phần. Bấm vào ô để xem trang đầu tiên bên phải; sửa nếu sai (ví dụ: 12, 13, 14) rồi bấm Lưu."),
      table, h("p", { class: "small muted" }, `Trang bỏ qua: ${ignored || "không có"}`), h("p", {}, save, " ", h("a", { class: "btn", href: "#/" }, "Xong, quay lại thư viện"))),
    h("div", { class: "viewer card" }, h("div", { class: "small muted" }, "Xem trang"), preview)));
  const first = plan.tests[0]?.listening.parts["1"]?.[0] || 1;
  showPage(first);
}
function parsePages(text) {
  const out = [];
  for (const part of text.split(/[,\s]+/).filter(Boolean)) {
    const m = part.match(/^(\d+)(?:-(\d+))?$/);
    if (!m) continue;
    const a = Number(m[1]), b = Number(m[2] || m[1]);
    for (let p = a; p <= b && out.length < 200; p++) out.push(p);
  }
  return out;
}
function compactPages(pages) {
  const runs = [];
  for (const p of [...pages].sort((a, b) => a - b)) {
    const last = runs[runs.length - 1];
    if (last && p === last[1] + 1) last[1] = p; else runs.push([p, p]);
  }
  return runs.map(([a, b]) => (a === b ? `${a}` : `${a}-${b}`)).join(", ");
}

/* ---------- review ---------- */
async function showReview(book, testNo, skill) {
  const key = `${book}/${testNo}/${skill}`;
  if (state.key !== key || !state.doc) state.doc = await api(`/books/${book}/tests/${testNo}/${skill}`);
  state.key = key; state.book = book; state.testNo = testNo; state.skill = skill;
  setDirty(false);
  const doc = state.doc;
  crumbs({ label: "Thư viện sách", href: "#/" }, { label: `${book} · Test ${testNo} · ${skill === "reading" ? "Reading" : "Listening"}` });

  const viewer = buildViewer(book, doc);
  const editor = h("div", {});
  const flagBox = h("div", { class: "card" });
  const jobBox = h("div");
  state.renderFlags = () => renderFlags(flagBox);
  const ai = state.config.ai;
  const actions = h("div", { class: "actions" },
    h("button", { id: "save-btn", class: "primary", onclick: () => save() }, "Lưu"),
    h("button", { onclick: () => recheckNow() }, "Kiểm tra lại"),
    ai.available ? h("button", { onclick: () => aiCheck(jobBox) }, `AI kiểm tra (${ai.model})`)
      : h("span", { class: "small muted", title: aiHint(ai) }, "AI cục bộ: chưa có"),
    h("button", { onclick: () => exportReady(jobBox) }, "Xuất bản cuối"),
    state.config.dev_import ? h("button", { onclick: () => devImport(jobBox) }, "Thử nhập vào DB local") : null,
    h("span", { id: "flag-badges" }), jobBox);

  editor.append(h("div", { class: "card" }, h("label", {}, "Tên đề"), bind(h("input", { type: "text" }), doc.test, "title")));
  if (skill === "listening" && doc.audio) editor.append(audioPanel(book, testNo, doc));
  doc.sections.forEach((section, si) => editor.append(sectionCard(section, si)));
  $app.replaceChildren(h("div", { class: "review-layout" }, viewer, h("div", {}, actions, flagBox, editor)));
  state.renderFlags();
}
function aiHint(ai) {
  if (ai.reason === "no_ollama") return `Chưa cài Ollama. Máy có ${ai.ram_gb} GB RAM${ai.recommended ? `; nên dùng ${ai.recommended}` : "; không đủ để chạy AI cục bộ"}.`;
  if (ai.reason === "no_model") return `Đã có Ollama nhưng chưa tải model. Chạy: ollama pull ${ai.recommended || "qwen2.5:1.5b"}`;
  return "AI cục bộ đang tắt.";
}

function buildViewer(book, doc) {
  const pages = [...new Set([...(doc.source.pages || []), ...(doc.source.key_pages || [])])];
  const img = h("img", { alt: "Trang sách" });
  const hl = h("div", { class: "hl", hidden: true });
  const select = h("select", { onchange: (e) => showPage(Number(e.target.value)) },
    pages.map((p) => h("option", { value: p }, `Trang ${p}${doc.source.key_pages?.includes(p) ? " (đáp án)" : ""}`)));
  const step = (d) => { const i = pages.indexOf(state.page); const n = pages[Math.min(pages.length - 1, Math.max(0, i + d))]; if (n) showPage(n); };
  function showPage(page, bbox) {
    state.page = page; select.value = page;
    img.src = `/api/books/${book}/page/${page}.png?dpi=110`;
    if (bbox) {
      Object.assign(hl.style, { left: `${bbox[0] * 100}%`, top: `${bbox[1] * 100}%`, width: `${(bbox[2] - bbox[0]) * 100}%`, height: `${(bbox[3] - bbox[1]) * 100}%` });
      hl.hidden = false;
      img.onload = () => hl.scrollIntoView({ block: "center", behavior: "smooth" });
      if (img.complete) img.onload();
    } else hl.hidden = true;
  }
  state.showPage = showPage;
  showPage(pages[0]);
  return h("div", { class: "viewer" }, h("div", { class: "bar" }, h("button", { onclick: () => step(-1) }, "‹"), select, h("button", { onclick: () => step(1) }, "›"),
    h("span", { class: "small muted" }, "Bấm số câu để xem chỗ đó trên trang")), h("div", { class: "page" }, h("div", { class: "sheet" }, img, hl)));
}

/** Binds an input to obj[key]; `kind` converts the value. */
function bind(el, obj, key, kind = "text", after) {
  const get = () => obj[key];
  if (el.type === "checkbox") el.checked = !!get();
  else el.value = kind === "int" ? (get() ?? "") : (get() ?? "");
  el.addEventListener("input", () => {
    let v = el.type === "checkbox" ? el.checked : el.value;
    if (kind === "int") v = el.value === "" ? null : Number(el.value);
    if (kind === "text-null" && v === "") v = null;
    obj[key] = v; setDirty(); after?.(v);
  });
  return el;
}

function sectionCard(section, si) {
  const isReading = state.skill === "reading";
  return h("div", { class: "card section" },
    h("h2", {}, isReading ? `Passage ${si + 1}` : `Part ${si + 1}`),
    h("label", {}, "Tiêu đề"), bind(h("input", { type: "text" }), section, "title", "text-null"),
    h("label", {}, "Hướng dẫn"), bind(h("textarea", {}), section, "instruction", "text-null"),
    isReading ? [h("label", {}, "Bài đọc (Markdown: ## tiêu đề, **A** nhãn đoạn, dòng trống giữa các đoạn)"),
      bind(h("textarea", { class: "big" }), section, "content", "text-null")] : null,
    section.groups.map((g, gi) => groupCard(g, si, gi)));
}

function groupCard(group, si, gi) {
  group.rules ??= {};
  const first = group.questions[0]?.number, last = group.questions.at(-1)?.number;
  const optionsBox = h("textarea", { value: optionsToText(group.options), oninput: (e) => { group.options = textToOptions(e.target.value); setDirty(); } });
  return h("div", { class: "group" },
    h("h3", {}, `Câu ${first}–${last}`),
    h("label", {}, "Hướng dẫn nhóm (Markdown)"), bind(h("textarea", {}), group, "instruction"),
    h("label", {}, "Nội dung chung (ghi chú/bảng/tóm tắt; ô trống viết {{gap:N}})"), bind(h("textarea", {}), group, "content", "text-null"),
    h("label", {}, "Lựa chọn dùng chung (mỗi dòng: A. nội dung)"), optionsBox,
    h("div", { class: "row" },
      h("div", {}, h("label", {}, "Số từ tối đa"), bind(h("input", { type: "number", min: 0, max: 10 }), group.rules, "max_words", "int")),
      h("div", {}, h("label", {}, "Số câu chọn (nhiều đáp án)"), bind(h("input", { type: "number", min: 0, max: 10 }), group.rules, "select_count", "int")),
      h("div", {}, h("label", { class: "inline" }, bind(h("input", { type: "checkbox" }), group.rules, "allow_number"), "Cho phép số"),
        h("label", { class: "inline" }, bind(h("input", { type: "checkbox" }), group.rules, "allow_option_reuse"), "Dùng lại lựa chọn"))),
    pictureBox(group, si, gi),
    group.questions.map((q) => questionCard(q)));
}

function questionCard(q) {
  const card = h("div", { class: "question", id: `q${q.number}` });
  const render = () => {
    const formats = TYPES[q.type] || ["TEXT", "CHOICE", "MULTI_CHOICE"];
    if (!formats.includes(q.answer_format)) q.answer_format = formats[0];
    const typeSel = h("select", { onchange: (e) => { q.type = e.target.value; setDirty(); render(); } },
      [...(q.type === "UNKNOWN" ? ["UNKNOWN"] : []), ...Object.keys(TYPES)].map((t) => h("option", { value: t, selected: t === q.type }, TYPE_VI[t])));
    const fmtSel = h("select", { onchange: (e) => { q.answer_format = e.target.value; q.answer_key = null; setDirty(); render(); } },
      formats.map((f) => h("option", { value: f, selected: f === q.answer_format }, FORMAT_VI[f])));
    const keyInput = h("input", { type: "text", value: keyToText(q), oninput: (e) => { q.answer_key = textToKey(e.target.value, q.answer_format); setDirty(); } });
    const qOptions = h("textarea", { value: optionsToText(q.options), oninput: (e) => { q.options = textToOptions(e.target.value); setDirty(); } });
    const num = h("div", { class: "num", title: "Xem trên trang", onclick: () => q.provenance?.page && state.showPage(q.provenance.page, q.provenance.bbox) }, q.number);
    q.config ??= {};
    card.replaceChildren(num, h("div", {},
      h("div", { class: "row" }, h("div", {}, h("label", {}, "Dạng câu"), typeSel), h("div", {}, h("label", {}, "Kiểu đáp án"), fmtSel),
        q.type === "MCQ_MULTI" ? h("div", {}, h("label", {}, "Số lựa chọn đúng"), bind(h("input", { type: "number", min: 2, max: 5 }), q.config, "select_count", "int")) : null),
      h("label", {}, "Nội dung câu"), bind(h("textarea", { rows: 2 }), q, "content"),
      q.options?.length || ["MCQ_SINGLE", "MCQ_MULTI"].includes(q.type) ? [h("label", {}, "Lựa chọn của câu (mỗi dòng: A. nội dung)"), qOptions] : null,
      h("label", {}, keyHint(q.answer_format)), keyInput));
    markQuestion(q);
  };
  render();
  return card;
}
function keyHint(fmt) {
  if (fmt === "TEXT") return "Đáp án (nhiều cách viết đúng: ngăn cách bằng / )";
  if (fmt === "MULTI_CHOICE") return "Đáp án (các chữ cái, ví dụ: B, D)";
  return "Đáp án (chữ cái hoặc TRUE / FALSE / NOT_GIVEN, YES / NO, i–x)";
}
function keyToText(q) {
  const k = q.answer_key?.correct_answer;
  if (!k) return "";
  if (k.accepted) return k.accepted.join(" / ");
  if (k.choices) return k.choices.join(", ");
  return k.choice ?? "";
}
function textToKey(text, fmt) {
  const t = text.trim();
  if (!t) return null;
  let correct;
  if (fmt === "TEXT") correct = { accepted: t.split("/").map((s) => s.trim()).filter(Boolean) };
  else if (fmt === "MULTI_CHOICE") correct = { choices: [...new Set(t.split(/[,\s]+/).filter(Boolean).map((s) => s.toUpperCase()))].sort() };
  else {
    const up = t.toUpperCase().replace(/\s+/g, "_");
    correct = { choice: /^[IVXL]+$/.test(up) && t === t.toLowerCase() ? t : (up === "NOT_GIVEN" || /^[A-Z_]+$/.test(up) ? up : t) };
  }
  return { correct_answer: correct, grading_config: null, explanation: null };
}
function optionsToText(options) { return (options || []).map((o) => `${o.key}. ${o.text}`).join("\n"); }
function textToOptions(text) {
  const out = [];
  for (const line of text.split("\n")) {
    const m = line.match(/^\s*([A-Za-z]{1,4})[.)]?\s+(.+)$/);
    if (m) out.push({ key: m[1], text: m[2].trim() });
  }
  return out.length ? out : null;
}

const PICTURE_TYPES = ["DIAGRAM_LABEL_COMPLETION", "MAP_PLAN_LABELLING", "FLOW_CHART_COMPLETION", "TABLE_COMPLETION"];
function pictureBox(group, si, gi) {
  const box = h("div", {});
  const render = () => {
    const wanted = group.questions.some((q) => PICTURE_TYPES.includes(q.type)) || group.image_file;
    if (!wanted) {
      box.replaceChildren(h("p", {}, h("button", { class: "small", onclick: () => startCrop(`s${si + 1}-g${gi + 1}`, (file) => { group.image_file = file; setDirty(); render(); }) }, "Thêm ảnh minh hoạ từ trang")));
      return;
    }
    box.replaceChildren(h("label", {}, "Ảnh minh hoạ (sơ đồ, bản đồ…)"),
      group.image_file ? h("img", { src: `/api/file?path=${encodeURIComponent(group.image_file)}&v=${Date.now()}`, style: "max-width:100%;border:1px solid #dde1e6" }) : h("div", { class: "small muted" }, "Chưa có ảnh."),
      h("p", {}, h("button", { onclick: () => startCrop(`s${si + 1}-g${gi + 1}`, (file) => { group.image_file = file; setDirty(); render(); }) }, "Chọn vùng ảnh trên trang"), " ",
        group.image_file ? h("button", { onclick: () => { group.image_file = null; setDirty(); render(); } }, "Bỏ ảnh") : null));
  };
  render();
  return box;
}
/** Lets the teacher drag a rectangle on the page viewer; the server cuts it out of a 200 dpi render. */
function startCrop(name, done) {
  const page = document.querySelector(".viewer .sheet");
  const img = page.querySelector("img");
  toast("Kéo chuột trên trang bên trái để chọn vùng ảnh (Esc để huỷ)");
  page.style.cursor = "crosshair";
  const rect = h("div", { class: "hl" });
  let start = null;
  const pos = (e) => { const r = img.getBoundingClientRect(); return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))]; };
  const draw = (a, b) => Object.assign(rect.style, { left: `${Math.min(a[0], b[0]) * 100}%`, top: `${Math.min(a[1], b[1]) * 100}%`, width: `${Math.abs(b[0] - a[0]) * 100}%`, height: `${Math.abs(b[1] - a[1]) * 100}%` });
  const stop = () => { page.style.cursor = ""; rect.remove(); page.removeEventListener("mousedown", down); window.removeEventListener("mousemove", move); window.removeEventListener("mouseup", up); window.removeEventListener("keydown", esc); };
  const down = (e) => { e.preventDefault(); start = pos(e); page.append(rect); draw(start, start); };
  const move = (e) => { if (start) draw(start, pos(e)); };
  const up = async (e) => {
    if (!start) return;
    const end = pos(e); const bbox = [Math.min(start[0], end[0]), Math.min(start[1], end[1]), Math.max(start[0], end[0]), Math.max(start[1], end[1])];
    stop();
    try { const r = await api(`${testPath()}/crop`, { method: "POST", json: { page: state.page, bbox, name } }); done(r.file); toast("Đã cắt ảnh"); }
    catch (err) { toast(err.message, true); }
  };
  const esc = (e) => { if (e.key === "Escape") stop(); };
  page.addEventListener("mousedown", down); window.addEventListener("mousemove", move); window.addEventListener("mouseup", up); window.addEventListener("keydown", esc);
}

/* ---------- flags ---------- */
function flagsFor(n) { return (state.doc.flags || []).filter((f) => !f.resolved && new RegExp(`^q${n}(\\.|$)`).test(f.where)); }
function markQuestion(q) {
  const card = document.getElementById(`q${q.number}`);
  if (!card) return;
  const fl = flagsFor(q.number);
  card.classList.toggle("has-block", fl.some((f) => f.severity === "block"));
  card.classList.toggle("has-review", !fl.some((f) => f.severity === "block") && fl.some((f) => f.severity === "review"));
}
function renderFlags(box) {
  const flags = [...(state.doc.flags || [])].sort((a, b) => "bri".indexOf(a.severity[0]) - "bri".indexOf(b.severity[0]));
  const counts = { block: 0, review: 0 };
  for (const f of flags) if (!f.resolved && counts[f.severity] !== undefined) counts[f.severity]++;
  document.getElementById("flag-badges")?.replaceChildren(...badges(counts));
  box.replaceChildren(h("h2", {}, "Những chỗ cần kiểm tra"),
    h("p", { class: "small muted" }, "Lỗi chặn phải sửa trước khi xuất. Sửa xong bấm “Kiểm tra lại”; chỗ đã xem mà đúng thì tích “Đã xem”."),
    flags.length ? h("div", { class: "flags" }, flags.map((f) => h("div", { class: `flag${f.resolved ? " resolved" : ""}` },
      h("input", { type: "checkbox", title: "Đã xem", checked: f.resolved, onchange: (e) => { f.resolved = e.target.checked; setDirty(); renderFlags(box); refreshMarks(); } }),
      h("span", {}, h("span", { class: `badge ${f.severity}` }, SEVERITY_VI[f.severity] || f.severity)),
      h("span", {}, whereLink(f), " ", f.detail)))) : h("p", {}, h("span", { class: "badge ok" }, "Không có gì cần kiểm tra")));
}
function whereLink(f) {
  const m = f.where.match(/^q(\d+)/);
  if (!m) return h("b", {}, f.where);
  return h("a", { onclick: () => {
    const card = document.getElementById(`q${m[1]}`);
    card?.scrollIntoView({ block: "center", behavior: "smooth" }); card?.classList.add("flash"); setTimeout(() => card?.classList.remove("flash"), 1300);
    const q = findQuestion(Number(m[1]));
    const page = f.page || (f.where.includes("answer_key") ? state.doc.source.key_pages?.[0] : q?.provenance?.page);
    if (page) state.showPage(page, f.bbox || (f.where.includes("answer_key") ? null : q?.provenance?.bbox));
  } }, `Câu ${m[1]}`);
}
function findQuestion(n) { for (const s of state.doc.sections) for (const g of s.groups) for (const q of g.questions) if (q.number === n) return q; return null; }
function refreshMarks() { for (const s of state.doc.sections) for (const g of s.groups) for (const q of g.questions) markQuestion(q); }

/* ---------- actions ---------- */
function testPath() { return `/books/${state.book}/tests/${state.testNo}/${state.skill}`; }
async function recheckNow(quiet = false) {
  // Take only the flags back: the editor's inputs are bound to the objects inside state.doc.
  const checked = await api(`${testPath()}/recheck`, { method: "POST", json: state.doc });
  state.doc.flags = checked.flags; state.doc.metrics = checked.metrics;
  state.renderFlags(); refreshMarks();
  if (!quiet) toast("Đã kiểm tra lại");
}
async function save() {
  try {
    await recheckNow(true);
    await api(testPath(), { method: "PUT", json: state.doc });
    setDirty(false); toast("Đã lưu");
  } catch (e) { toast(e.message, true); }
}
async function aiCheck(box) {
  if (state.dirty) await save();
  try {
    const r = await runJob(() => api(`${testPath()}/ai`, { method: "POST" }), box);
    state.doc = await api(testPath()); await route();
    toast(`AI gợi ý ${r.suggestions} chỗ. Đây chỉ là gợi ý — hãy tự quyết định.`);
  } catch (e) { toast(e.message, true); }
}
async function exportReady() {
  await save();
  try {
    const r = await api(`${testPath()}/export`, { method: "POST" });
    toast(`Đã xuất bản cuối vào:\n${r.folder}\nGửi thư mục này cho bộ phận kỹ thuật để đưa lên web.`);
  } catch (e) { toast(e.message, true); }
}
async function devImport(box) {
  try {
    const r = await runJob(() => api(`${testPath()}/import`, { method: "POST", json: { dry_run: true } }), box);
    toast(r.summary.join("\n") || "Xong");
  } catch (e) { toast(e.message, true); }
}

/* ---------- audio ---------- */
function audioPanel(book, testNo, doc) {
  const a = doc.audio;
  const player = h("audio", { controls: true, preload: "metadata", src: `/api/books/${book}/tests/${testNo}/listening/audio`, style: "width:100%" });
  const inputs = a.cuts.map((c, i) => h("input", { type: "text", value: fmtTime(c), oninput: () => setDirty() }));
  const listen = (i) => { const t = parseTime(inputs[i].value); if (t === null) return toast("Thời gian dạng phút:giây, ví dụ 7:54", true); player.currentTime = Math.max(0, t - 3); player.play(); };
  const parts = a.parts?.length ? h("div", {}, h("h3", {}, "Các phần đã cắt"),
    a.parts.map((_, i) => h("div", {}, `Part ${i + 1} `, h("audio", { controls: true, preload: "none", src: `/api/books/${book}/tests/${testNo}/listening/part/${i + 1}?v=${Date.now()}` })))) : null;
  return h("div", { class: "card" }, h("h2", {}, "Audio: cắt thành 4 phần"),
    h("p", { class: "small" }, a.confirmed ? h("span", { class: "badge ok" }, "Đã xác nhận")
      : h("span", { class: `badge ${a.confident ? "info" : "review"}` }, a.confident ? "Máy khá chắc chắn" : "Máy chưa chắc — hãy nghe kỹ"),
      " Bấm “Nghe” ở mỗi điểm cắt: phần sau phải bắt đầu bằng câu giới thiệu kiểu “Part 2…”. Sửa thời gian nếu lệch rồi bấm “Xác nhận và cắt”."),
    player,
    h("div", { class: "cuts" }, inputs.map((inp, i) => h("div", {}, h("label", {}, `Bắt đầu Part ${i + 2}`), inp, h("button", { onclick: () => listen(i) }, "Nghe")))),
    h("p", {}, h("button", { class: "primary", onclick: async () => {
      const cuts = inputs.map((inp) => parseTime(inp.value));
      if (cuts.some((c) => c === null)) return toast("Có thời gian không hợp lệ", true);
      try {
        if (state.dirty) await save();
        await api(`/books/${book}/tests/${testNo}/listening/cut`, { method: "POST", json: { cuts } });
        state.doc = null; setDirty(false); toast("Đã cắt audio thành 4 phần"); route();
      } catch (e) { toast(e.message, true); }
    } }, "Xác nhận và cắt")), parts);
}
function fmtTime(s) { const m = Math.floor(s / 60); return `${m}:${(s - m * 60).toFixed(1).padStart(4, "0")}`; }
function parseTime(text) {
  const m = text.trim().match(/^(\d+):(\d{1,2}(?:\.\d+)?)$/) || text.trim().match(/^()(\d+(?:\.\d+)?)$/);
  if (!m) return null;
  return Number(m[1] || 0) * 60 + Number(m[2]);
}

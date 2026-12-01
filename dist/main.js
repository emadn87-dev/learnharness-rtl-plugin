/*
 * RTL Support v1.1 — LearnHarness community plugin (API v1, no-build).
 *
 * Two layers, both runtime workarounds (no hook rewrites the host renderer):
 *
 * 1. PROSE (always on): every prose block (p, li, td, th, headings,
 *    blockquote) containing RTL script gets dir="auto"; code, pre and
 *    KaTeX math are forced back to dir="ltr". A MutationObserver
 *    re-applies it while the tutor streams.
 *
 * 2. FULL CHAT (on by default, toggleable in plugin settings): the whole
 *    session pane — TopBar, transcript, question/practice docks and the
 *    composer — gets dir="rtl". That mirrors flex rows (option letters and
 *    the send button move to the right side, as in any RTL app) and makes
 *    the Persian session title and composer text right-aligned.
 *
 * Deliberately NOT touched, so nothing breaks:
 *  - the sidebar (stays English / LTR), Settings dialogs, home and graph
 *  - code fences, inline code, KaTeX math, file paths (forced LTR)
 *  - numbers: they are direction-neutral and render LTR inside RTL text
 *  - English prose blocks: dir="auto" keeps them LTR inside the RTL pane
 *
 * If a LearnHarness update changes the transcript DOM and this stops
 * working, turn "Full chat RTL" off in the plugin settings (prose-only
 * mode) or disable the plugin and wait for the official RTL fix
 * (upstream PRs #968 / #1051).
 * No model calls, no network calls, no file reads. One localStorage key
 * (rtl-support:full-chat) remembers the toggle.
 */

const RTL_RE = /[\u0590-\u05FF\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/
const PROSE_SELECTOR = "p, li, td, th, h1, h2, h3, h4, h5, h6, blockquote"
const LTR_SELECTOR = "pre, code, .katex, .katex-display, [data-streamdown='code-block']"
const CHAT_SELECTOR = "[data-testid='composer'], [data-testid='question-dock'], [data-testid='practice-dock'], [data-testid='reading-thinking-field']"
const STORAGE_KEY = "rtl-support:full-chat"

function isRtlText (text) {
  return typeof text === "string" && RTL_RE.test(text)
}

function loadFullChat () {
  try {
    const v = window.localStorage && window.localStorage.getItem(STORAGE_KEY)
    return v === null ? true : v !== "0"
  } catch (_) { return true }
}

function saveFullChat (on) {
  try { window.localStorage && window.localStorage.setItem(STORAGE_KEY, on ? "1" : "0") } catch (_) {}
}

/* Find the session page's top-level pane: walk up from the transcript
 * root until the parent is the app shell (flex h-dvh, whose other child
 * is the sidebar <aside>). The sidebar itself is never touched. */
function findSessionPane () {
  const root = document.querySelector("[data-session-find-root]")
  if (!root) return null
  let el = root
  for (let i = 0; i < 10 && el.parentElement; i++) {
    const parent = el.parentElement
    if (parent.classList && parent.classList.contains("h-dvh")) return el
    el = parent
  }
  return root
}

function applyChatRtl (fullChatOn) {
  const pane = findSessionPane()
  // Leaving a session page: clear the marker from any pane we set before.
  for (const old of document.querySelectorAll("[data-rtl-chat='on']")) {
    if (old !== pane) { old.removeAttribute("dir"); old.removeAttribute("data-rtl-chat") }
  }
  if (!pane) return
  if (fullChatOn) {
    pane.setAttribute("dir", "rtl")
    pane.setAttribute("data-rtl-chat", "on")
    for (const el of document.querySelectorAll(CHAT_SELECTOR)) {
      if (!el.getAttribute("dir")) el.setAttribute("dir", "rtl")
    }
  } else {
    pane.removeAttribute("dir")
    pane.removeAttribute("data-rtl-chat")
    for (const el of document.querySelectorAll(CHAT_SELECTOR)) {
      if (el.getAttribute("dir") === "rtl") el.removeAttribute("dir")
    }
  }
}

function applyRtl (root) {
  const doc = root && root.ownerDocument ? root.ownerDocument : document
  const scope = root && root.nodeType === 1 ? root : doc

  for (const el of scope.querySelectorAll(PROSE_SELECTOR)) {
    if (el.closest("pre, code, .katex")) continue
    if (el.getAttribute("data-rtl") === "done") continue
    if (isRtlText(el.textContent)) {
      el.setAttribute("dir", "auto")
      el.setAttribute("data-rtl", "done")
    }
  }

  for (const el of scope.querySelectorAll(LTR_SELECTOR)) {
    if (el.getAttribute("dir") !== "ltr") el.setAttribute("dir", "ltr")
  }

  // Composer / thinking inputs: direction follows what you type.
  for (const el of scope.querySelectorAll("textarea, input[type='text'], input:not([type])")) {
    if (!el.getAttribute("dir")) el.setAttribute("dir", "auto")
  }
}

export function activate (context) {
  let stopped = false
  let scheduled = false
  let fullChatOn = loadFullChat()

  const applyAll = () => {
    if (stopped) return
    try { applyRtl(document) } catch (_) {}
    try { applyChatRtl(fullChatOn) } catch (_) {}
  }

  const schedule = () => {
    if (stopped || scheduled) return
    scheduled = true
    const run = () => {
      scheduled = false
      applyAll()
    }
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(run)
    else setTimeout(run, 50)
  }

  const observer = new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.type === "childList" && (m.addedNodes.length || m.removedNodes.length)) { schedule(); return }
      if (m.type === "characterData") { schedule(); return }
    }
  })

  applyAll()
  try {
    observer.observe(document.body, { childList: true, subtree: true, characterData: true })
  } catch (_) {}

  const stop = () => {
    stopped = true
    try { observer.disconnect() } catch (_) {}
  }
  if (typeof context.cleanup === "function") context.cleanup(stop)
  if (context.signal) context.signal.addEventListener("abort", stop, { once: true })

  const setFullChat = (on) => {
    fullChatOn = on
    saveFullChat(on)
    applyAll()
  }

  context.registerView({
    id: "rtl",
    name: "RTL Support",
    mount (container, signal) {
      const box = document.createElement("div")
      box.style.maxWidth = "640px"
      box.style.padding = "16px"
      box.dir = "rtl"
      box.innerHTML =
        "<h1 style='font-size:20px;margin-bottom:8px'>RTL Support فعال است</h1>" +
        "<p>کل بخش چت (نوار بالا، متن درس، سؤال‌ها و باکس نوشتن) راست‌به‌چپ شده؛ سایدبار و تنظیمات دست نخورده‌اند. کد و فرمول ریاضی چپ‌چین می‌مانند.</p>" +
        "<p style='margin-top:8px'>ماشینی با سرعت ثابت ۶۰ کیلومتر بر ساعت در جاده‌ای مستقیم حرکت می‌کند. شتاب آن چقدر است؟ جواب: صفر.</p>"
      const btnWrap = document.createElement("div")
      btnWrap.style.marginTop = "16px"
      container.append(box, btnWrap)
      const widget = context.ui.mountButton(btnWrap, {
        label: "Apply RTL now",
        onClick: () => { applyAll() }
      }, { signal })
      return () => { widget.dispose(); container.replaceChildren() }
    }
  })

  context.registerAction({
    id: "apply-rtl",
    name: "Apply RTL Support",
    run: () => { applyAll() }
  })
  context.placeAction({ id: "sidebar-apply-rtl", actionId: "apply-rtl", location: "sidebar" })
  context.placeAction({ id: "session-apply-rtl", actionId: "apply-rtl", location: "top-bar", sessions: ["teaching", "practice"] })

  context.registerSettings((container, _signal) => {
    const wrap = document.createElement("div")
    wrap.dir = "rtl"
    const label = document.createElement("label")
    label.style.display = "flex"
    label.style.alignItems = "center"
    label.style.gap = "8px"
    label.style.cursor = "pointer"
    const box = document.createElement("input")
    box.type = "checkbox"
    box.checked = fullChatOn
    box.addEventListener("change", () => setFullChat(box.checked))
    const span = document.createElement("span")
    span.textContent = "کل چت راست‌به‌چپ باشد (نوار بالا، درس، سؤال‌ها، باکس نوشتن)"
    label.append(box, span)
    const note = document.createElement("p")
    note.style.marginTop = "8px"
    note.textContent = "اگر چیزی به‌هم ریخت، تیک را بردار تا فقط متن‌های فارسی، عربی و عبری راست‌به‌چپ شوند (حالت قبلی). سایدبار همیشه چپ‌به‌راست می‌ماند؛ کد و فرمول هم همیشه چپ‌چین‌اند."
    wrap.append(label, note)
    container.append(wrap)
    return () => container.replaceChildren()
  })
}

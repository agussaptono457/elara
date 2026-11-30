const TASK_KEY = "elara_v1_tasks";
const NOTE_KEY = "elara_v1_notes";
const $ = (id) => document.getElementById(id);
let tasks = load(TASK_KEY, []);
let notes = load(NOTE_KEY, []);

function load(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}
function save() {
  localStorage.setItem(TASK_KEY, JSON.stringify(tasks));
  localStorage.setItem(NOTE_KEY, JSON.stringify(notes));
  render();
}
function toast(message) {
  const el = $("toast");
  el.textContent = message;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2100);
}
function safeText(tag, text) {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
}
function render() {
  const taskList = $("task-list");
  taskList.replaceChildren();
  tasks.forEach(task => {
    const li = document.createElement("li");
    li.className = "task-item" + (task.done ? " done" : "");
    const check = document.createElement("input");
    check.type = "checkbox"; check.checked = task.done;
    check.setAttribute("aria-label", "Tandai tugas selesai");
    check.addEventListener("change", () => {
      task.done = check.checked; save();
    });
    li.append(check, safeText("span", task.text));
    const del = safeText("button", "×");
    del.className = "delete-btn"; del.type = "button"; del.setAttribute("aria-label", "Hapus tugas");
    del.addEventListener("click", () => { tasks = tasks.filter(t => t.id !== task.id); save(); });
    li.append(del); taskList.append(li);
  });
  $("task-empty").hidden = tasks.length > 0;
  $("task-count").textContent = tasks.filter(t => !t.done).length;

  const noteList = $("note-list");
  noteList.replaceChildren();
  notes.forEach(note => {
    const li = document.createElement("li"); li.className = "note-item";
    li.append(safeText("span", note.text));
    const del = safeText("button", "×");
    del.className = "delete-btn"; del.type = "button"; del.setAttribute("aria-label", "Hapus catatan");
    del.addEventListener("click", () => { notes = notes.filter(n => n.id !== note.id); save(); });
    li.append(del); noteList.append(li);
  });
  $("note-count").textContent = notes.length;
}
$("task-form").addEventListener("submit", event => {
  event.preventDefault();
  const text = $("task-input").value.trim();
  if (!text) return;
  tasks.unshift({id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()), text, done:false});
  $("task-input").value = ""; save(); toast("Tugas disimpan.");
});
$("note-form").addEventListener("submit", event => {
  event.preventDefault();
  const text = $("note-input").value.trim();
  if (!text) return;
  notes.unshift({id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()), text});
  $("note-input").value = ""; save(); toast("Catatan disimpan di perangkat ini.");
});
$("export-btn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify({exportedAt:new Date().toISOString(),tasks,notes},null,2)], {type:"application/json"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href=url; a.download="elara-backup.json"; a.click();
  URL.revokeObjectURL(url); toast("Backup disiapkan.");
});
$("clear-btn").addEventListener("click", () => {
  if (!confirm("Hapus semua tugas dan catatan Elara dari browser ini? Tindakan ini tidak bisa dibatalkan.")) return;
  tasks=[]; notes=[]; save(); toast("Data lokal dihapus.");
});
let installPrompt;
window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault(); installPrompt=event; $("install-btn").hidden=false;
});
$("install-btn").addEventListener("click", async () => {
  if (!installPrompt) { toast("Gunakan menu Chrome lalu pilih Tambahkan ke layar utama."); return; }
  installPrompt.prompt(); await installPrompt.userChoice; installPrompt=null; $("install-btn").hidden=true;
});
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(err => console.warn("SW:",err)));
}
render();

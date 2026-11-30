
const TASK_KEY = "elara_v1_tasks";
const NOTE_KEY = "elara_v1_notes";
const CHAT_KEY = "elara_v11_chat";

const $ = id => document.getElementById(id);

let tasks = load(TASK_KEY, []);
let notes = load(NOTE_KEY, []);
let chats = load(CHAT_KEY, []);

function load(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function persist(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    return true;
  } catch {
    toast("Penyimpanan gagal. Periksa ruang perangkat.");
    return false;
  }
}

function save() {
  persist(TASK_KEY, tasks);
  persist(NOTE_KEY, notes);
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

function newId() {
  return crypto.randomUUID
    ? crypto.randomUUID()
    : String(Date.now()) + Math.random();
}

function render() {
  const taskList = $("task-list");
  taskList.replaceChildren();

  tasks.forEach(task => {
    const li = document.createElement("li");
    li.className = "task-item" + (task.done ? " done" : "");

    const check = document.createElement("input");
    check.type = "checkbox";
    check.checked = task.done;
    check.setAttribute("aria-label", "Tandai tugas selesai");

    check.addEventListener("change", () => {
      task.done = check.checked;
      save();
    });

    li.append(check, safeText("span", task.text));

    const del = safeText("button", "×");
    del.className = "delete-btn";
    del.type = "button";
    del.addEventListener("click", () => {
      tasks = tasks.filter(t => t.id !== task.id);
      save();
    });

    li.append(del);
    taskList.append(li);
  });

  $("task-empty").hidden = tasks.length > 0;
  $("task-count").textContent =
    tasks.filter(t => !t.done).length;

  const noteList = $("note-list");
  noteList.replaceChildren();

  notes.forEach(note => {
    const li = document.createElement("li");
    li.className = "note-item";
    li.append(safeText("span", note.text));

    const del = safeText("button", "×");
    del.className = "delete-btn";
    del.type = "button";
    del.addEventListener("click", () => {
      notes = notes.filter(n => n.id !== note.id);
      save();
    });

    li.append(del);
    noteList.append(li);
  });

  $("note-count").textContent = notes.length;
}

function addTask(text) {
  tasks.unshift({
    id: newId(),
    text,
    done: false
  });
  save();
}

function addNote(text) {
  notes.unshift({
    id: newId(),
    text
  });
  save();
}

function renderChats() {
  const container = $("chat-messages");
  container.replaceChildren();

  chats.forEach(chat => {
    const box = document.createElement("div");
    box.className = "message " +
      (chat.role === "user" ? "user-message" : "elara-message");

    const name = safeText(
      "strong",
      chat.role === "user" ? "KAMU" : "ELARA"
    );

    const content = safeText("p", chat.text);
    box.append(name, content);
    container.append(box);
  });

  container.scrollTop = container.scrollHeight;
}

function sendMessage(role, text) {
  chats.push({
    role,
    text,
    time: new Date().toISOString()
  });

  // Simpan maksimal 100 pesan terakhir.
  if (chats.length > 100) {
    chats = chats.slice(-100);
  }

  persist(CHAT_KEY, chats);
  renderChats();
}

function helpMessage() {
  return [
    "Berikut perintah yang tersedia:",
    "",
    "• Buat tugas [nama tugas]",
    "• Simpan catatan [isi catatan]",
    "• Daftar tugas",
    "• Daftar catatan",
    "• Bantuan",
    "",
    "Contoh: Buat tugas belajar bahasa Romania."
  ].join("\n");
}

function processCommand(message) {
  const text = message.trim();
  const lower = text.toLowerCase();

  if (
    lower.startsWith("buat tugas ") ||
    lower.startsWith("tambahkan tugas ")
  ) {
    const value = text.replace(/^(buat tugas|tambahkan tugas)\s+/i, "").trim();

    if (!value) return "Nama tugas belum diisi.";

    addTask(value);
    return "Tugas berhasil ditambahkan: " + value;
  }

  if (
    lower.startsWith("simpan catatan ") ||
    lower.startsWith("buat catatan ")
  ) {
    const value = text.replace(/^(simpan catatan|buat catatan)\s+/i, "").trim();

    if (!value) return "Isi catatan belum tersedia.";

    addNote(value);
    return "Catatan berhasil disimpan.";
  }

  if (
    lower === "daftar tugas" ||
    lower === "lihat tugas"
  ) {
    if (!tasks.length) return "Saat ini belum ada tugas.";

    return "Daftar tugas:\n" +
      tasks.map((t, i) =>
        `${i + 1}. ${t.done ? "[Selesai]" : "[Aktif]"} ${t.text}`
      ).join("\n");
  }

  if (
    lower === "daftar catatan" ||
    lower === "lihat catatan"
  ) {
    if (!notes.length) return "Belum ada catatan tersimpan.";

    return "Catatan tersimpan:\n" +
      notes.map((n, i) => `${i + 1}. ${n.text}`).join("\n");
  }

  if (
    lower === "bantuan" ||
    lower === "help"
  ) {
    return helpMessage();
  }

  if (
    lower === "halo" ||
    lower === "hai" ||
    lower === "hello"
  ) {
    return "Halo! Aku Elara. Ada tugas atau catatan yang ingin kamu kelola?";
  }

  return "Aku belum memahami perintah tersebut. Ketik 'bantuan' untuk melihat perintah yang tersedia. Untuk diskusi bebas dan analisis AI, gunakan ChatGPT.";
}

$("chat-form").addEventListener("submit", event => {
  event.preventDefault();

  const input = $("chat-input");
  const message = input.value.trim();

  if (!message) return;

  sendMessage("user", message);
  input.value = "";

  const response = processCommand(message);
  sendMessage("elara", response);
});

$("clear-chat").addEventListener("click", () => {
  if (!confirm("Hapus seluruh riwayat percakapan Elara?")) return;

  chats = [];
  persist(CHAT_KEY, chats);
  renderChats();

  sendMessage(
    "elara",
    "Riwayat percakapan telah dibersihkan. Kita mulai kembali."
  );
});

$("task-form").addEventListener("submit", event => {
  event.preventDefault();

  const input = $("task-input");
  const text = input.value.trim();

  if (!text) return;

  addTask(text);
  input.value = "";
  toast("Tugas disimpan.");
});

$("note-form").addEventListener("submit", event => {
  event.preventDefault();

  const input = $("note-input");
  const text = input.value.trim();

  if (!text) return;

  addNote(text);
  input.value = "";
  toast("Catatan disimpan.");
});

$("export-btn").addEventListener("click", () => {
  const backup = {
    exportedAt: new Date().toISOString(),
    tasks,
    notes,
    chats
  };

  const blob = new Blob(
    [JSON.stringify(backup, null, 2)],
    { type: "application/json" }
  );

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");

  a.href = url;
  a.download = "elara-backup.json";
  a.click();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast("Backup disiapkan.");
});

$("clear-btn").addEventListener("click", () => {
  if (!confirm(
    "Hapus semua tugas dan catatan Elara dari perangkat ini? Tindakan ini tidak bisa dibatalkan."
  )) return;

  tasks = [];
  notes = [];
  save();

  toast("Data lokal dihapus. Riwayat chat tidak ikut dihapus.");
});

let installPrompt;

window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  installPrompt = event;
  $("install-btn").hidden = false;
});

$("install-btn").addEventListener("click", async () => {
  if (!installPrompt) {
    toast("Gunakan menu Chrome untuk memasang Elara.");
    return;
  }

  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  $("install-btn").hidden = true;
});

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js")
      .catch(error => console.warn("Service Worker:", error));
  });
}

render();
renderChats();

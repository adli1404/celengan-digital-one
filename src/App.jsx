import React, { useEffect, useState } from "react";

// Celengan Digital - Single-file React component for Vite + React
// - Tailwind CSS classes used for styling
// - Saves data to localStorage (key: "celengan_data_v1")
// - Features: add, edit, delete entries; table with date; totals: today & next 7 days; export/import JSON

const STORAGE_KEY = "celengan_data_v1";

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 8);
}

function formatCurrency(n) {
  if (isNaN(n)) return "Rp 0";
  return (
    "Rp " +
    Number(n)
      .toLocaleString("id-ID", { maximumFractionDigits: 0 })
  );
}

function formatDateForInput(date) {
  const d = new Date(date);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export default function CelenganApp() {
  const [entries, setEntries] = useState([]);
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(formatDateForInput(new Date()));
  const [editingId, setEditingId] = useState(null);
  const [filterQ, setFilterQ] = useState("");

  // load from localStorage
  useEffect(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setEntries(parsed);
      } catch (e) {
        console.error("Failed to parse saved data", e);
      }
    }
  }, []);

  // save on change
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  }, [entries]);

  function clearForm() {
    setTitle("");
    setDesc("");
    setAmount("");
    setDate(formatDateForInput(new Date()));
    setEditingId(null);
  }

  function handleAddOrSave(e) {
    e && e.preventDefault();
    const amt = Number(String(amount).replace(/[^0-9.-]+/g, "")) || 0;
    if (!title.trim()) return alert("Masukkan judul celengan");
    if (!amt || amt <= 0) return alert("Masukkan nominal lebih besar dari 0");

    if (editingId) {
      // update
      setEntries((prev) =>
        prev.map((it) =>
          it.id === editingId ? { ...it, title, desc, amount: amt, date } : it
        )
      );
      clearForm();
      return;
    }

    const newEntry = {
      id: uid(),
      title: title.trim(),
      desc: desc.trim(),
      amount: amt,
      date, // yyyy-mm-dd
      createdAt: new Date().toISOString(),
    };
    setEntries((prev) => [newEntry, ...prev]);
    clearForm();
  }

  function handleEdit(id) {
    const it = entries.find((x) => x.id === id);
    if (!it) return;
    setEditingId(id);
    setTitle(it.title);
    setDesc(it.desc || "");
    setAmount(it.amount);
    setDate(it.date);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleDelete(id) {
    if (!confirm("Hapus entry ini?")) return;
    setEntries((prev) => prev.filter((x) => x.id !== id));
  }

  function computeTotals() {
    const today = new Date();
    const startToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const endNext7 = new Date(startToday);
    endNext7.setDate(endNext7.getDate() + 7);

    let totalToday = 0;
    let totalNext7 = 0;

    for (const e of entries) {
      const ed = new Date(e.date + "T00:00:00");
      if (
        ed.getFullYear() === startToday.getFullYear() &&
        ed.getMonth() === startToday.getMonth() &&
        ed.getDate() === startToday.getDate()
      ) {
        totalToday += Number(e.amount) || 0;
      }
      if (ed >= startToday && ed <= endNext7) {
        totalNext7 += Number(e.amount) || 0;
      }
    }
    return { totalToday, totalNext7 };
  }

  const { totalToday, totalNext7 } = computeTotals();

  function exportJSON() {
    const blob = new Blob([JSON.stringify(entries, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `celengan-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function importJSON(file) {
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        if (!Array.isArray(parsed)) throw new Error("File invalid");
        // simple merge: new items appended (avoid duplicates by id)
        const existingIds = new Set(entries.map((x) => x.id));
        const filtered = parsed.filter((x) => x && x.id && !existingIds.has(x.id));
        setEntries((prev) => [...filtered, ...prev]);
        alert("Import sukses: " + filtered.length + " item ditambahkan");
      } catch (err) {
        alert("Gagal import: " + err.message);
      }
    };
    reader.readAsText(file);
  }

  const filtered = entries.filter((e) =>
    (e.title + " " + (e.desc || "")).toLowerCase().includes(filterQ.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white p-6">
      <div className="max-w-4xl mx-auto">
        <header className="mb-6">
          <h1 className="text-3xl font-extrabold">Celengan Digital — Keren & Canggih</h1>
          <p className="mt-1 text-sm text-slate-600">Simpan, edit, dan pantau celengan kamu. Data tersimpan di localStorage.</p>
        </header>

        <section className="bg-white shadow rounded-lg p-5 mb-6">
          <form onSubmit={handleAddOrSave} className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <input
                className="w-full border rounded p-2 shadow-sm"
                placeholder="Judul (contoh: Nabung Ramadan)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              <input
                className="w-full border rounded p-2 mt-2 shadow-sm"
                placeholder="Deskripsi (opsional)"
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
              />
            </div>

            <div className="flex flex-col gap-2">
              <input
                type="number"
                step="1"
                min="0"
                className="w-full border rounded p-2 shadow-sm"
                placeholder="Nominal (IDR)"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
              <input
                type="date"
                className="w-full border rounded p-2 shadow-sm"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
              <div className="flex gap-2 mt-1">
                <button className="flex-1 bg-indigo-600 text-white rounded p-2 hover:opacity-90" type="submit">
                  {editingId ? "Simpan Perubahan" : "Tambah Celengan"}
                </button>
                <button
                  type="button"
                  onClick={clearForm}
                  className="bg-slate-100 rounded p-2 hover:bg-slate-200"
                >
                  Reset
                </button>
              </div>
            </div>
          </form>

          <div className="mt-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div className="flex gap-3 items-center">
              <div className="text-sm text-slate-600">Ringkasan:</div>
              <div className="px-3 py-2 bg-green-50 rounded">Hari ini: <strong>{formatCurrency(totalToday)}</strong></div>
              <div className="px-3 py-2 bg-blue-50 rounded">Dalam 7 hari: <strong>{formatCurrency(totalNext7)}</strong></div>
            </div>

            <div className="flex gap-2">
              <button onClick={exportJSON} className="px-3 py-2 bg-slate-800 text-white rounded">Export JSON</button>
              <label className="px-3 py-2 bg-slate-100 rounded cursor-pointer">
                Import
                <input
                  type="file"
                  accept="application/json"
                  className="hidden"
                  onChange={(e) => e.target.files && importJSON(e.target.files[0])}
                />
              </label>
            </div>
          </div>
        </section>

        <section className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold">Daftar Celengan</h2>
            <input
              placeholder="Cari..."
              className="border rounded p-2 shadow-sm w-48"
              value={filterQ}
              onChange={(e) => setFilterQ(e.target.value)}
            />
          </div>

          <div className="overflow-x-auto bg-white rounded-lg shadow">
            <table className="min-w-full divide-y">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-medium">Judul</th>
                  <th className="px-4 py-3 text-left text-sm font-medium">Deskripsi</th>
                  <th className="px-4 py-3 text-left text-sm font-medium">Tanggal</th>
                  <th className="px-4 py-3 text-right text-sm font-medium">Nominal</th>
                  <th className="px-4 py-3 text-center text-sm font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-slate-500">Belum ada celengan. Tambahkan di atas!</td>
                  </tr>
                ) : (
                  filtered.map((e) => (
                    <tr key={e.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 align-top">
                        <div className="font-medium">{e.title}</div>
                        <div className="text-xs text-slate-400">ID: {e.id.slice(-6)}</div>
                      </td>
                      <td className="px-4 py-3 align-top text-sm text-slate-700">{e.desc || '-'}</td>
                      <td className="px-4 py-3 align-top text-sm">{e.date}</td>
                      <td className="px-4 py-3 align-top text-right font-semibold">{formatCurrency(e.amount)}</td>
                      <td className="px-4 py-3 align-top text-center">
                        <div className="flex gap-2 justify-center">
                          <button onClick={() => handleEdit(e.id)} className="px-2 py-1 bg-yellow-100 rounded">Edit</button>
                          <button onClick={() => handleDelete(e.id)} className="px-2 py-1 bg-red-100 rounded">Hapus</button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <footer className="text-sm text-slate-500 mt-6">Made In Adli ❤️ — Celengan Digital. Data tersimpan di browser kamu (localStorage).</footer>
      </div>
    </div>
  );
}

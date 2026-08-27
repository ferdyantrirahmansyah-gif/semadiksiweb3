"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { KipkDocument, INITIAL_KIPK_DOCUMENTS } from "@/data/portalData";

export default function BerkasKipkPage() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [documents, setDocuments] = useState<KipkDocument[]>([]);

  // Display Mode: "categorized" (Per Tahap) | "table" (Semua Berkas)
  const [viewMode, setViewMode] = useState<"categorized" | "table">("categorized");

  // Modal States
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<KipkDocument | null>(null);
  const [formTahap, setFormTahap] = useState<"Tahap 1: Pengajuan Pencairan" | "Tahap 2: Pelaporan Keaktifan" | "Tahap 3: Monev Akademik">("Tahap 1: Pengajuan Pencairan");
  const [formCategory, setFormCategory] = useState<KipkDocument["category"]>("Tahap 1: Pengajuan Pencairan");
  const [formTitle, setFormTitle] = useState("");
  const [formFile, setFormFile] = useState<File | null>(null);
  const [formFileUrl, setFormFileUrl] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Queue Number State
  const [queueNumber, setQueueNumber] = useState<string | null>(null);
  const [queueTime, setQueueTime] = useState<string | null>(null);
  const [showQueueModal, setShowQueueModal] = useState(false);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState("");
  const [tahapFilter, setTahapFilter] = useState("Semua");

  useEffect(() => {
    // Load current user
    const userStr = localStorage.getItem("semadiksi_current_user");
    if (userStr) {
      try {
        setCurrentUser(JSON.parse(userStr));
      } catch (e) {}
    }

    // Load queue number if available
    const qNum = localStorage.getItem("semadiksi_user_queue_number");
    const qTime = localStorage.getItem("semadiksi_user_queue_time");
    if (qNum) setQueueNumber(qNum);
    if (qTime) setQueueTime(qTime);

    // Load documents from localStorage or fallback
    const storedDocs = localStorage.getItem("semadiksi_kipk_documents");
    if (storedDocs) {
      try {
        setDocuments(JSON.parse(storedDocs));
      } catch (e) {
        setDocuments(INITIAL_KIPK_DOCUMENTS);
        localStorage.setItem("semadiksi_kipk_documents", JSON.stringify(INITIAL_KIPK_DOCUMENTS));
      }
    } else {
      setDocuments(INITIAL_KIPK_DOCUMENTS);
      localStorage.setItem("semadiksi_kipk_documents", JSON.stringify(INITIAL_KIPK_DOCUMENTS));
    }
  }, []);

  const getDocTahap = (doc: KipkDocument): string => {
    if (doc.tahap) return doc.tahap;
    if (doc.category === "Tahap 1: Pengajuan Pencairan" || doc.category === "Kartu KIP-K") return "Tahap 1: Pengajuan Pencairan";
    if (doc.category === "Tahap 2: Pelaporan Keaktifan" || doc.category === "Keaktifan Ormawa" || doc.category === "Kegiatan Webinar Soft Skill" || doc.category === "Keikutsertaan Kompetisi" || doc.category === "Kegiatan Semadiksi") return "Tahap 2: Pelaporan Keaktifan";
    return "Tahap 3: Monev Akademik";
  };

  const handleTakeQueueNumber = () => {
    if (accumulatedScore < 80) {
      alert(`Gagal mengambil nomor antrean!\n\nSkor kelayakan Anda saat ini (${accumulatedScore}%) berada di bawah batas minimal 80%.\n\nHarap unggah/perbarui berkas portofolio Anda terlebih dahulu.`);
      return;
    }

    if (queueNumber) {
      setShowQueueModal(true);
      return;
    }

    const num = `KIP-${Math.floor(100 + Math.random() * 900)}`;
    const timeStr = new Date().toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });

    setQueueNumber(num);
    setQueueTime(timeStr);
    localStorage.setItem("semadiksi_user_queue_number", num);
    localStorage.setItem("semadiksi_user_queue_time", timeStr);
    setShowQueueModal(true);
  };

  // Calculate Overall Score across all Tahap
  const calculateAccumulatedScore = () => {
    if (documents.length === 0) return 0;
    const approvedDocs = documents.filter(d => d.status === "Disetujui");
    if (approvedDocs.length === 0) return 60;
    const sum = approvedDocs.reduce((acc, curr) => acc + (curr.score || 0), 0);
    return Math.round(sum / approvedDocs.length);
  };

  const accumulatedScore = calculateAccumulatedScore();

  const handleOpenUploadForTahap = (tahapKey: "Tahap 1: Pengajuan Pencairan" | "Tahap 2: Pelaporan Keaktifan" | "Tahap 3: Monev Akademik", defaultTitle = "") => {
    setFormTahap(tahapKey);
    setFormCategory(tahapKey);
    setFormTitle(defaultTitle);
    setShowUploadModal(true);
  };

  const handleViewDocument = (doc: KipkDocument) => {
    setPreviewDoc(doc);
  };

  const handleUploadSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formTitle.trim()) {
      alert("Harap isi Judul Berkas!");
      return;
    }

    if (!formFile && !formFileUrl.trim()) {
      alert("Harap unggah file dokumen atau tempelkan link Google Drive!");
      return;
    }

    setIsSubmitting(true);

    const now = new Date();
    const nowStr = now.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" }) + `, ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

    const fileName = formFile ? formFile.name : `Dokumen_${formTitle.replace(/\s+/g, "_")}.pdf`;
    const fileSize = formFile ? `${(formFile.size / (1024 * 1024)).toFixed(1)} MB` : "1.5 MB";
    const fileType: "pdf" | "image" | "doc" = fileName.match(/\.(jpg|jpeg|png)$/i) ? "image" : "pdf";
    const finalUrl = formFileUrl.trim() || `https://drive.google.com/file/d/doc_${Date.now()}/view`;

    const newDoc: KipkDocument = {
      id: `doc-${Date.now()}`,
      userId: currentUser?.id || "usr-1",
      userName: currentUser?.name || "Mahasiswa KIP-K",
      userEmail: currentUser?.email || "student@unusa.ac.id",
      userNim: currentUser?.nim || "3230023034",
      userUniversity: currentUser?.university || "Universitas Nahdlatul Ulama Surabaya",
      tahap: formTahap,
      category: formTahap,
      title: formTitle.trim(),
      fileName: fileName,
      fileSize: fileSize,
      fileType: fileType,
      fileUrl: finalUrl,
      uploadedAt: nowStr,
      uploadedBy: "Mahasiswa",
      status: "Menunggu Review",
      score: 85,
      notes: "Menunggu verifikasi dan penilaian oleh Admin Kemahasiswaan."
    };

    const updated = [newDoc, ...documents];
    setDocuments(updated);
    localStorage.setItem("semadiksi_kipk_documents", JSON.stringify(updated));

    setTimeout(() => {
      setIsSubmitting(false);
      setShowUploadModal(false);
      setFormTitle("");
      setFormFile(null);
      setFormFileUrl("");
      alert(`Berkas KIP-K (${formTahap}) berhasil diunggah! Menunggu pemeriksaan verifikator.`);
    }, 600);
  };

  const handleDeleteDocument = (id: string, title: string) => {
    if (confirm(`Apakah Anda yakin ingin menghapus berkas "${title}"?`)) {
      const updated = documents.filter(d => d.id !== id);
      setDocuments(updated);
      localStorage.setItem("semadiksi_kipk_documents", JSON.stringify(updated));
      alert("Berkas berhasil dihapus.");
    }
  };

  // Main 3 KIP-K Form Stages
  const stagesConfig: {
    key: "Tahap 1: Pengajuan Pencairan" | "Tahap 2: Pelaporan Keaktifan" | "Tahap 3: Monev Akademik";
    stageNum: string;
    title: string;
    icon: string;
    badgeBg: string;
    bgHeader: string;
    border: string;
    desc: string;
    standardDocs: { title: string; desc: string }[];
  }[] = [
    {
      key: "Tahap 1: Pengajuan Pencairan",
      stageNum: "TAHAP 1",
      title: "Formulir 1: Pengajuan Pencairan Beasiswa KIP-K",
      icon: "payments",
      badgeBg: "bg-purple-800 text-white",
      bgHeader: "bg-purple-950 text-white",
      border: "border-purple-900/30",
      desc: "Kelengkapan berkas pengajuan pencairan dana beasiswa KIP Kuliah (Surat Rekomendasi Prodi, Surat Pernyataan Materai, & Berkas Pengusul).",
      standardDocs: [
        { title: "Surat Rekomendasi Prodi", desc: "Surat rekomendasi resmi bertanda tangan Kaprodi / Dekanat (PDF)" },
        { title: "Surat Pernyataan Mahasiswa Penerima KIP-K", desc: "Surat komitmen penerima KIP-K bertanda tangan di atas materai 10.000 (PDF)" },
        { title: "Berkas Pengusul (Kartu KIP-K / SKTM / DTKS)", desc: "Kartu KIP-K resmi, SKTM dari Kelurahan, atau Bukti DTKS / DTSEN" }
      ]
    },
    {
      key: "Tahap 2: Pelaporan Keaktifan",
      stageNum: "TAHAP 2",
      title: "Formulir 2: Pelaporan Keaktifan & Lomba Mahasiswa KIP-K",
      icon: "description",
      badgeBg: "bg-emerald-800 text-white",
      bgHeader: "bg-emerald-950 text-white",
      border: "border-emerald-900/30",
      desc: "Kelengkapan berkas pelaporan keaktifan Ormawa/UKM, bukti tangkapan layar grup WA resmi, dan sertifikat prestasi lomba.",
      standardDocs: [
        { title: "SK Kepengurusan BEM & Surat Tanda Aktif", desc: "SK Pengurus BEM/DPM/UKM/HIMA atau Surat Keterangan Aktif Organisasi (PDF)" },
        { title: "Screenshot Bukti Grup WA Beasiswa KIP-K", desc: "Tangkapan layar keanggotaan aktif di WhatsApp Group KIP-K UNUSA" },
        { title: "File Laporan Beasiswa KIP-K Semesteran", desc: "Laporan kegiatan dan pengabdian semesteran mahasiswa KIP-K (PDF)" },
        { title: "Sertifikat Juara / Keikutsertaan Lomba", desc: "Sertifikat keikutsertaan atau kemenangan lomba akademik & non-akademik" }
      ]
    },
    {
      key: "Tahap 3: Monev Akademik",
      stageNum: "TAHAP 3",
      title: "Formulir 3: Monev Akademik & Kondisi Ekonomi KIP-K",
      icon: "analytics",
      badgeBg: "bg-amber-800 text-white",
      bgHeader: "bg-amber-950 text-white",
      border: "border-amber-900/30",
      desc: "Kelengkapan berkas evaluasi akademik IPK/IPS, transkrip KHS, berkas penunjang ekonomi, dan slip gaji orang tua / wali.",
      standardDocs: [
        { title: "KHS & Transkrip Nilai Akademik (IPK/IPS)", desc: "Transkrip nilai KHS resmi dari SIAKAD UNUSA (PDF)" },
        { title: "Upload Berkas Penunjang Ekonomi (KIP / DTKS)", desc: "Bukti Kartu Indonesia Pintar (KIP), PKH, KKS, atau DTKS" },
        { title: "Slip Gaji / Surat Keterangan Penghasilan Ortu", desc: "Slip gaji atau Surat Keterangan Penghasilan dari Kelurahan (PDF)" }
      ]
    }
  ];

  return (
    <div className="p-margin-mobile md:p-margin-desktop space-y-6 max-w-7xl mx-auto py-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-br from-purple-950 via-purple-900 to-indigo-950 text-white rounded-3xl p-6 md:p-8 shadow-xl relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center gap-6 border border-purple-800">
        <div className="max-w-3xl space-y-3 relative z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 bg-white/10 text-purple-200 rounded-full text-xs font-bold border border-white/20">
            <span className="material-symbols-outlined text-[16px]">folder_shared</span>
            <span>Portofolio & Berkas KIP Kuliah Sesuai Tahap Formulir</span>
          </div>
          <h1 className="font-display text-2xl md:text-3xl font-black text-white">
            Berkas KIP-K Berdasarkan Tahap Formulir
          </h1>
          <p className="text-xs md:text-sm text-purple-200 leading-relaxed">
            Kelola dan verifikasi kelengkapan dokumen administrasi KIP-K Anda yang secara otomatis dikelompokkan sesuai dengan **Tahap 1 (Pengajuan Pencairan)**, **Tahap 2 (Pelaporan Keaktifan)**, dan **Tahap 3 (Monev Akademik)**.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0 z-10">
          <button
            onClick={() => handleOpenUploadForTahap("Tahap 1: Pengajuan Pencairan")}
            className="px-5 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-full text-xs shadow-lg transition-all active:scale-95 flex items-center gap-2 cursor-pointer"
          >
            <span className="material-symbols-outlined text-sm">upload_file</span>
            <span>Unggah Berkas KIP-K Baru</span>
          </button>
        </div>
      </div>

      {/* SCORE SUMMARY & QUEUE NUMBER BAR */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Card 1: Akumulasi Skor Keaktifan Mahasiswa */}
        <div className="bg-surface border border-surface-variant/30 rounded-3xl p-6 shadow-sm space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold text-outline uppercase tracking-wider">Total Skor Evaluasi Berkas</span>
              <span className="px-3 py-1 bg-purple-100 text-purple-900 rounded-full text-[10px] font-black border border-purple-300">
                Terverifikasi
              </span>
            </div>
            <div className="flex items-baseline gap-2 pt-1">
              <span className="text-4xl font-black text-purple-950">{accumulatedScore}%</span>
              <span className="text-xs text-on-surface-variant font-semibold">Rata-rata Skor Kelayakan</span>
            </div>
            <p className="text-xs text-on-surface-variant leading-relaxed">
              {accumulatedScore >= 80 
                ? "Akumulasi skor berkas Anda telah memenuhi kriteria pencairan beasiswa KIP-K UNUSA (≥ 80%)."
                : "Unggah berkas lengkap pada Tahap 1, Tahap 2, dan Tahap 3 untuk meningkatkan skor kelayakan."}
            </p>
          </div>

          <div className="pt-3 border-t border-surface-variant/20">
            {queueNumber ? (
              <div className="bg-purple-50 border border-purple-200 p-3 rounded-2xl flex items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] font-bold text-purple-900 uppercase block">No. Antrean Verifikasi:</span>
                  <span className="text-base font-black text-purple-950 font-mono">{queueNumber}</span>
                </div>
                <button
                  onClick={() => setShowQueueModal(true)}
                  className="px-3 py-1.5 bg-purple-800 hover:bg-purple-900 text-white text-[11px] font-bold rounded-xl cursor-pointer shadow-xs transition-colors"
                >
                  Lihat Tiket
                </button>
              </div>
            ) : (
              <button
                onClick={handleTakeQueueNumber}
                disabled={accumulatedScore < 80}
                className={`w-full py-2.5 px-4 rounded-2xl text-xs font-extrabold flex items-center justify-center gap-2 transition-all active:scale-95 shadow-xs ${
                  accumulatedScore >= 80
                    ? "bg-purple-800 hover:bg-purple-900 text-white cursor-pointer"
                    : "bg-surface-variant text-on-surface-variant/50 cursor-not-allowed"
                }`}
              >
                <span className="material-symbols-outlined text-base">confirmation_number</span>
                <span>{accumulatedScore >= 80 ? "Ambil Nomor Antrean KIP-K" : "Antrean Dikunci (< 80%)"}</span>
              </button>
            )}
          </div>
        </div>

        {/* Card 2 & 3: Ringkasan Progress Per Tahap Formulir */}
        <div className="lg:col-span-2 bg-surface border border-surface-variant/30 rounded-3xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-surface-variant/20 pb-3">
            <h3 className="font-bold text-on-surface text-sm flex items-center gap-2">
              <span className="material-symbols-outlined text-purple-800">view_kanban</span>
              <span>Status Kelengkapan Berkas per Tahap Formulir</span>
            </h3>
            <span className="text-xs font-bold text-purple-900">Total Berkas: {documents.length} File</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {stagesConfig.map((stg) => {
              const stgDocs = documents.filter(d => getDocTahap(d) === stg.key);
              const approvedStg = stgDocs.filter(d => d.status === "Disetujui").length;

              return (
                <div key={stg.key} className="bg-surface-container-low p-4 rounded-2xl border border-surface-variant/20 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-black ${stg.badgeBg}`}>
                      {stg.stageNum}
                    </span>
                    <span className="text-[11px] font-bold text-purple-900">{approvedStg}/{stgDocs.length} Berkas Valid</span>
                  </div>
                  <h4 className="font-extrabold text-xs text-on-surface line-clamp-1">{stg.key}</h4>
                  <div className="w-full bg-surface-container-high rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-purple-800 h-full rounded-full transition-all duration-500"
                      style={{ width: `${stgDocs.length > 0 ? (approvedStg / stgDocs.length) * 100 : 0}%` }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* VIEW MODE TOGGLE BAR */}
      <div className="bg-surface border border-surface-variant/30 rounded-2xl p-4 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-purple-800">grid_view</span>
          <h2 className="font-bold text-on-surface text-sm">Mode Tampilan Berkas KIP-K</h2>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setViewMode("categorized")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              viewMode === "categorized"
                ? "bg-purple-900 text-white shadow-sm"
                : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container-high"
            }`}
          >
            <span className="material-symbols-outlined text-sm">dashboard</span>
            <span>Per Tahap Formulir (Form 1, 2, 3)</span>
          </button>

          <button
            onClick={() => setViewMode("table")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              viewMode === "table"
                ? "bg-purple-900 text-white shadow-sm"
                : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container-high"
            }`}
          >
            <span className="material-symbols-outlined text-sm">table_chart</span>
            <span>Semua Berkas (1 Tabel)</span>
          </button>
        </div>
      </div>

      {/* MODE 1: PER TAHAP FORMULIR (TAHAP 1, TAHAP 2, TAHAP 3) */}
      {viewMode === "categorized" && (
        <div className="space-y-6">
          {stagesConfig.map((stg) => {
            const stgDocs = documents.filter((d) => getDocTahap(d) === stg.key);

            return (
              <div
                key={stg.key}
                className="bg-surface border border-surface-variant/30 rounded-3xl p-6 shadow-sm space-y-4 overflow-hidden"
              >
                {/* Stage Header Card */}
                <div className={`p-4 rounded-2xl ${stg.bgHeader} flex flex-col md:flex-row justify-between items-start md:items-center gap-4`}>
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-white/10 rounded-xl shadow-xs border border-white/20">
                      <span className="material-symbols-outlined text-white text-2xl">{stg.icon}</span>
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 bg-white text-purple-950 rounded-full text-[10px] font-black">
                          {stg.stageNum}
                        </span>
                        <h3 className="font-extrabold text-sm md:text-base text-white">{stg.title}</h3>
                      </div>
                      <p className="text-xs text-purple-200 mt-0.5">{stg.desc}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      onClick={() => handleOpenUploadForTahap(stg.key)}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all active:scale-95 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-sm">add_circle</span>
                      <span>+ Unggah Berkas {stg.stageNum}</span>
                    </button>
                  </div>
                </div>

                {/* Stage Documents Table */}
                {stgDocs.length > 0 ? (
                  <div className="overflow-x-auto border border-surface-variant/20 rounded-2xl">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-surface-container-high text-on-surface-variant text-[11px] uppercase tracking-wider font-extrabold border-b border-surface-variant/20">
                          <th className="p-3 text-center w-10">NO</th>
                          <th className="p-3 min-w-[200px]">JUDUL BERKAS</th>
                          <th className="p-3 min-w-[220px]">LAMPIRAN FILE</th>
                          <th className="p-3 min-w-[120px]">WAKTU UNGGAH</th>
                          <th className="p-3 text-center w-16">NILAI</th>
                          <th className="p-3 text-center w-28">STATUS</th>
                          <th className="p-3 min-w-[180px]">CATATAN ADMIN</th>
                          <th className="p-3 text-center w-28">AKSI</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-surface-variant/20 text-xs">
                        {stgDocs.map((item, idx) => (
                          <tr key={item.id} className="hover:bg-surface-container-lowest/70 transition-colors">
                            <td className="p-3 text-center font-mono font-bold text-outline">{idx + 1}</td>
                            <td className="p-3 font-extrabold text-on-surface">{item.title}</td>
                            <td className="p-3">
                              <div className="bg-surface-container-low border border-surface-variant/30 rounded-xl p-2 flex items-center gap-2 max-w-xs">
                                <span className={`material-symbols-outlined ${item.fileType === "image" ? "text-amber-600" : "text-purple-800"} text-xl`}>
                                  {item.fileType === "image" ? "image" : "picture_as_pdf"}
                                </span>
                                <div className="overflow-hidden">
                                  <button
                                    type="button"
                                    onClick={() => handleViewDocument(item)}
                                    className="font-bold text-on-surface text-[11px] block truncate hover:text-purple-800 underline text-left cursor-pointer"
                                    title={item.fileName}
                                  >
                                    {item.fileName}
                                  </button>
                                  <span className="text-[10px] text-outline">{item.fileSize || "1.5 MB"}</span>
                                </div>
                              </div>
                            </td>
                            <td className="p-3 text-on-surface-variant font-medium text-[11px]">{item.uploadedAt}</td>
                            <td className="p-3 text-center font-black text-on-surface text-sm">{item.score}%</td>
                            <td className="p-3 text-center">
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase border ${
                                  item.status === "Disetujui"
                                    ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-800"
                                    : item.status === "Perlu Perbaikan"
                                    ? "bg-amber-500/10 border-amber-500/30 text-amber-800"
                                    : "bg-purple-500/10 border-purple-500/30 text-purple-900"
                                }`}
                              >
                                {item.status}
                              </span>
                            </td>
                            <td className="p-3 text-on-surface-variant text-[11px]">{item.notes || "-"}</td>
                            <td className="p-3 text-center">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleViewDocument(item)}
                                  className="px-3 py-1.5 bg-purple-800 hover:bg-purple-900 text-white rounded-xl font-bold text-[10px] flex items-center gap-1 shadow-xs transition-all active:scale-95 cursor-pointer"
                                  title={`Buka & lihat berkas ${item.fileName}`}
                                >
                                  <span className="material-symbols-outlined text-[13px]">visibility</span>
                                  <span>Lihat Berkas</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteDocument(item.id, item.title)}
                                  className="p-1.5 text-error hover:bg-error-container/20 rounded-xl transition-colors cursor-pointer"
                                  title="Hapus Berkas"
                                >
                                  <span className="material-symbols-outlined text-[15px]">delete</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="bg-surface-container-lowest p-6 rounded-2xl border border-dashed border-surface-variant/40 space-y-3">
                    <p className="text-xs text-on-surface-variant font-medium">Belum ada berkas yang diunggah untuk {stg.title}. Dokumen yang wajib diunggah:</p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {stg.standardDocs.map((docItem, dIdx) => (
                        <div key={dIdx} className="p-3 bg-surface border border-surface-variant/20 rounded-xl space-y-1.5">
                          <span className="font-bold text-xs text-on-surface block">{docItem.title}</span>
                          <p className="text-[10px] text-on-surface-variant leading-tight">{docItem.desc}</p>
                          <button
                            onClick={() => handleOpenUploadForTahap(stg.key, docItem.title)}
                            className="mt-1 px-3 py-1 bg-purple-100 hover:bg-purple-200 text-purple-900 font-bold text-[10px] rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1"
                          >
                            <span className="material-symbols-outlined text-[12px]">upload</span>
                            <span>Unggah {docItem.title}</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* MODE 2: TABEL SEMUA BERKAS */}
      {viewMode === "table" && (
        <div className="space-y-4">
          <div className="bg-surface border border-surface-variant/30 rounded-2xl p-4 shadow-xs flex flex-col md:flex-row gap-3 justify-between items-center">
            <div className="relative w-full md:w-80">
              <span className="material-symbols-outlined absolute left-3 top-2.5 text-outline text-[18px]">search</span>
              <input
                type="text"
                placeholder="Cari judul berkas atau nama file..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-surface-container-low border border-surface-variant/30 rounded-xl text-xs text-on-surface focus:outline-none focus:border-purple-800"
              />
            </div>

            <div className="flex gap-2 w-full md:w-auto overflow-x-auto">
              {["Semua", "Tahap 1: Pengajuan Pencairan", "Tahap 2: Pelaporan Keaktifan", "Tahap 3: Monev Akademik"].map((t) => (
                <button
                  key={t}
                  onClick={() => setTahapFilter(t)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    tahapFilter === t
                      ? "bg-purple-900 text-white shadow-xs"
                      : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container-high"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-surface border border-surface-variant/30 rounded-3xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-purple-950 text-white text-[11px] uppercase tracking-wider font-extrabold">
                    <th className="p-4 text-center w-12 border-r border-purple-900">NO</th>
                    <th className="p-4 border-r border-purple-900 min-w-[140px]">TAHAP FORMULIR</th>
                    <th className="p-4 border-r border-purple-900 min-w-[220px]">JUDUL BERKAS</th>
                    <th className="p-4 border-r border-purple-900 min-w-[200px]">LAMPIRAN FILE</th>
                    <th className="p-4 border-r border-purple-900 min-w-[130px]">WAKTU UNGGAH</th>
                    <th className="p-4 border-r border-purple-900 text-center w-20">NILAI</th>
                    <th className="p-4 border-r border-purple-900 text-center w-28">STATUS</th>
                    <th className="p-4 border-r border-purple-900 min-w-[180px]">CATATAN ADMIN</th>
                    <th className="p-4 text-center w-28">AKSI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-variant/20 text-xs">
                  {documents
                    .filter((doc) => {
                      const docStg = getDocTahap(doc);
                      if (tahapFilter !== "Semua" && docStg !== tahapFilter) return false;
                      if (searchQuery.trim() !== "") {
                        const q = searchQuery.toLowerCase();
                        return (
                          doc.title.toLowerCase().includes(q) ||
                          doc.fileName.toLowerCase().includes(q) ||
                          docStg.toLowerCase().includes(q)
                        );
                      }
                      return true;
                    })
                    .map((item, idx) => {
                      const stg = getDocTahap(item);
                      return (
                        <tr key={item.id} className="hover:bg-surface-container-lowest/70 transition-colors">
                          <td className="p-4 text-center font-mono font-bold text-outline">{idx + 1}</td>
                          <td className="p-4">
                            <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                              stg === "Tahap 1: Pengajuan Pencairan"
                                ? "bg-purple-100 text-purple-900 border border-purple-300"
                                : stg === "Tahap 2: Pelaporan Keaktifan"
                                ? "bg-emerald-100 text-emerald-900 border border-emerald-300"
                                : "bg-amber-100 text-amber-900 border border-amber-300"
                            }`}>
                              {stg}
                            </span>
                          </td>
                          <td className="p-4 font-extrabold text-on-surface">{item.title}</td>
                          <td className="p-4">
                            <div className="bg-surface-container-low border border-surface-variant/30 rounded-2xl p-2.5 flex items-center gap-2.5 max-w-xs">
                              <span className={`material-symbols-outlined ${item.fileType === "image" ? "text-amber-600" : "text-purple-800"} text-2xl`}>
                                {item.fileType === "image" ? "image" : "picture_as_pdf"}
                              </span>
                              <div className="overflow-hidden">
                                <button
                                  type="button"
                                  onClick={() => handleViewDocument(item)}
                                  className="font-bold text-on-surface text-[11px] block truncate hover:text-purple-800 underline text-left cursor-pointer"
                                  title={item.fileName}
                                >
                                  {item.fileName}
                                </button>
                                <span className="text-[10px] text-outline font-medium">{item.fileSize || "1.5 MB"}</span>
                              </div>
                            </div>
                          </td>
                          <td className="p-4 text-on-surface-variant font-medium text-[11px]">{item.uploadedAt}</td>
                          <td className="p-4 text-center font-black text-on-surface text-sm">{item.score}%</td>
                          <td className="p-4 text-center">
                            <span
                              className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase border ${
                                item.status === "Disetujui"
                                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-800"
                                  : item.status === "Perlu Perbaikan"
                                  ? "bg-amber-500/10 border-amber-500/30 text-amber-800"
                                  : "bg-purple-500/10 border-purple-500/30 text-purple-900"
                              }`}
                            >
                              <span>{item.status}</span>
                            </span>
                          </td>
                          <td className="p-4 text-on-surface-variant text-[11px]">{item.notes || "-"}</td>
                          <td className="p-4 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleViewDocument(item)}
                                className="px-3 py-1.5 bg-purple-800 hover:bg-purple-900 text-white rounded-xl font-bold text-[10px] flex items-center gap-1 shadow-xs transition-all active:scale-95 cursor-pointer"
                                title={`Buka & lihat berkas ${item.fileName}`}
                              >
                                <span className="material-symbols-outlined text-[13px]">visibility</span>
                                <span>Lihat Berkas</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteDocument(item.id, item.title)}
                                className="p-1.5 text-error hover:bg-error-container/20 rounded-xl transition-colors cursor-pointer"
                                title="Hapus Berkas"
                              >
                                <span className="material-symbols-outlined text-[16px]">delete</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MODAL PRATINJAU BERKAS */}
      {previewDoc && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div className="bg-surface border border-surface-variant/30 rounded-3xl max-w-2xl w-full p-6 md:p-8 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-surface-variant/20 pb-3">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-purple-800">visibility</span>
                <div>
                  <h3 className="font-bold text-on-surface text-base">Pratinjau Berkas Dokumen KIP-K</h3>
                  <p className="text-[11px] text-on-surface-variant">Detail informasi & status verifikasi berkas yang diunggah</p>
                </div>
              </div>
              <button
                onClick={() => setPreviewDoc(null)}
                className="p-1.5 hover:bg-surface-container-high text-on-surface rounded-full cursor-pointer transition-colors"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="space-y-4 text-xs">
              {/* Document Metadata Card */}
              <div className="bg-surface-container-low p-4 rounded-2xl border border-surface-variant/30 space-y-3">
                <div className="flex justify-between items-start">
                  <span className="px-3 py-1 bg-purple-100 text-purple-900 rounded-full text-[10px] font-extrabold border border-purple-300">
                    {getDocTahap(previewDoc)}
                  </span>
                  <span className="px-3 py-1 bg-emerald-500/10 text-emerald-800 rounded-full text-[10px] font-black border border-emerald-500/30">
                    Nilai Evaluasi: {previewDoc.score}%
                  </span>
                </div>

                <div>
                  <h4 className="text-sm font-extrabold text-on-surface">{previewDoc.title}</h4>
                  <p className="text-on-surface-variant text-[11px] mt-0.5">Waktu Unggah: {previewDoc.uploadedAt}</p>
                </div>

                <div className="pt-2 border-t border-surface-variant/20 grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-outline text-[10px] block font-bold uppercase">Nama Berkas:</span>
                    <span className="font-mono text-on-surface font-bold text-[11px]">{previewDoc.fileName}</span>
                  </div>
                  <div>
                    <span className="text-outline text-[10px] block font-bold uppercase">Ukuran File:</span>
                    <span className="font-semibold text-on-surface">{previewDoc.fileSize || "1.5 MB"}</span>
                  </div>
                </div>
              </div>

              {/* Admin Notes Section */}
              <div className="bg-purple-50 p-4 rounded-2xl border border-purple-200 space-y-1.5">
                <span className="font-bold text-purple-950 block text-xs flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-purple-700 text-sm">assignment_turned_in</span>
                  <span>Status Verifikasi & Catatan Admin Kemahasiswaan:</span>
                </span>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 bg-purple-900 text-white rounded-full text-[10px] font-black uppercase">
                    {previewDoc.status}
                  </span>
                  <span className="text-purple-950 font-medium text-xs">{previewDoc.notes || "Berkas telah diverifikasi sah."}</span>
                </div>
              </div>

              {/* Simulated Document Viewer Frame */}
              <div className="bg-surface-container-lowest border border-surface-variant/40 rounded-2xl p-6 text-center space-y-4 shadow-inner">
                <div className="flex justify-center items-center gap-3">
                  <span className={`material-symbols-outlined text-5xl ${previewDoc.fileType === "image" ? "text-amber-600" : "text-purple-800"}`}>
                    {previewDoc.fileType === "image" ? "image" : "picture_as_pdf"}
                  </span>
                </div>
                <div>
                  <p className="font-bold text-on-surface text-sm">{previewDoc.fileName}</p>
                  <p className="text-xs text-on-surface-variant mt-1">Dokumen Resmi Penerima Beasiswa KIP Kuliah UNUSA</p>
                </div>

                <div className="pt-2 flex justify-center gap-3">
                  {previewDoc.fileUrl && previewDoc.fileUrl.startsWith("http") ? (
                    <a
                      href={previewDoc.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-5 py-2.5 bg-purple-900 hover:bg-purple-950 text-white font-bold text-xs rounded-xl shadow transition-all active:scale-95 cursor-pointer inline-flex items-center gap-2"
                    >
                      <span className="material-symbols-outlined text-sm">open_in_new</span>
                      <span>Buka Dokumen di Google Drive</span>
                    </a>
                  ) : (
                    <button
                      onClick={() => alert(`Mengunduh / membuka dokumen: ${previewDoc.fileName}`)}
                      className="px-5 py-2.5 bg-purple-900 hover:bg-purple-950 text-white font-bold text-xs rounded-xl shadow transition-all active:scale-95 cursor-pointer inline-flex items-center gap-2"
                    >
                      <span className="material-symbols-outlined text-sm">download</span>
                      <span>Unduh File ({previewDoc.fileSize || "1.5 MB"})</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL UNGGAH BERKAS BARU */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-surface border border-surface-variant/30 rounded-3xl max-w-lg w-full p-6 md:p-8 space-y-5 shadow-2xl">
            <div className="flex justify-between items-center border-b border-surface-variant/20 pb-3">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-purple-800">upload_file</span>
                <h3 className="font-bold text-on-surface text-lg">Unggah Berkas KIP-K Sesuai Tahap</h3>
              </div>
              <button
                onClick={() => setShowUploadModal(false)}
                className="p-1 hover:bg-surface-container-high rounded-full cursor-pointer"
              >
                <span className="material-symbols-outlined text-on-surface">close</span>
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="space-y-4">
              {/* Tahap Formulir KIP-K */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-on-surface">Tahap Formulir KIP-K *</label>
                <select
                  value={formTahap}
                  onChange={(e: any) => {
                    setFormTahap(e.target.value);
                    setFormCategory(e.target.value);
                  }}
                  className="w-full px-3.5 py-2.5 bg-surface-container-low border border-surface-variant/40 rounded-xl text-xs text-on-surface font-bold text-purple-900"
                >
                  <option value="Tahap 1: Pengajuan Pencairan">Tahap 1: Pengajuan Pencairan Beasiswa KIP-K</option>
                  <option value="Tahap 2: Pelaporan Keaktifan">Tahap 2: Pelaporan Keaktifan & Lomba Mahasiswa KIP-K</option>
                  <option value="Tahap 3: Monev Akademik">Tahap 3: Monev Akademik & Kondisi Ekonomi KIP-K</option>
                </select>
              </div>

              {/* Judul Berkas */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-on-surface">Judul / Nama Berkas *</label>
                <input
                  type="text"
                  required
                  placeholder="contoh: Surat Rekomendasi Prodi / SK Kepengurusan BEM"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-surface-container-low border border-surface-variant/40 rounded-xl text-xs text-on-surface font-semibold"
                />

                {/* Preset Suggestions */}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {formTahap === "Tahap 1: Pengajuan Pencairan" && [
                    "Surat Rekomendasi Prodi",
                    "Surat Pernyataan Mahasiswa Penerima KIP-K",
                    "Berkas Pengusul (Kartu KIP-K / SKTM / DTKS)"
                  ].map((s) => (
                    <button
                      type="button"
                      key={s}
                      onClick={() => setFormTitle(s)}
                      className="px-2.5 py-1 bg-purple-50 hover:bg-purple-100 text-purple-900 rounded-lg text-[10px] font-bold border border-purple-200 cursor-pointer"
                    >
                      + {s}
                    </button>
                  ))}

                  {formTahap === "Tahap 2: Pelaporan Keaktifan" && [
                    "SK Kepengurusan BEM & Surat Tanda Aktif",
                    "Screenshot Bukti Grup WA Beasiswa KIP-K",
                    "File Laporan Beasiswa KIP-K Semesteran",
                    "Sertifikat Juara / Keikutsertaan Lomba"
                  ].map((s) => (
                    <button
                      type="button"
                      key={s}
                      onClick={() => setFormTitle(s)}
                      className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 rounded-lg text-[10px] font-bold border border-emerald-200 cursor-pointer"
                    >
                      + {s}
                    </button>
                  ))}

                  {formTahap === "Tahap 3: Monev Akademik" && [
                    "KHS & Transkrip Nilai Akademik (IPK/IPS)",
                    "Upload Berkas Penunjang Ekonomi (KIP / DTKS)",
                    "Slip Gaji / Surat Keterangan Penghasilan Ortu"
                  ].map((s) => (
                    <button
                      type="button"
                      key={s}
                      onClick={() => setFormTitle(s)}
                      className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-900 rounded-lg text-[10px] font-bold border border-amber-200 cursor-pointer"
                    >
                      + {s}
                    </button>
                  ))}
                </div>
              </div>

              {/* File Upload / Link */}
              <div className="space-y-1.5 bg-surface-container-low p-4 rounded-2xl border border-surface-variant/30">
                <label className="text-xs font-bold text-on-surface">Unggah File (PDF / Gambar) atau Link Google Drive *</label>
                <div className="space-y-2 pt-1">
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setFormFile(file);
                        setFormFileUrl(`https://drive.google.com/open?id=doc_${file.name}`);
                      }
                    }}
                    className="w-full text-xs text-on-surface file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-purple-100 file:text-purple-900 hover:file:bg-purple-200 cursor-pointer"
                  />
                  <input
                    type="url"
                    placeholder="Atau tempelkan tautan Google Drive..."
                    value={formFileUrl}
                    onChange={(e) => setFormFileUrl(e.target.value)}
                    className="w-full px-3 py-1.5 bg-surface border border-surface-variant/30 rounded-xl text-[11px] text-on-surface font-mono"
                  />
                </div>
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-2 pt-2 border-t border-surface-variant/20">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="px-4 py-2 bg-surface-container-high text-on-surface-variant font-bold rounded-full text-xs cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2 bg-purple-900 hover:bg-purple-950 text-white font-bold rounded-full text-xs shadow-md cursor-pointer disabled:bg-gray-400"
                >
                  {isSubmitting ? "Mengirim Berkas..." : "Unggah Berkas"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL TIKET NOMOR ANTREAN */}
      {showQueueModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div className="bg-surface border border-surface-variant/30 rounded-3xl max-w-md w-full p-6 md:p-8 space-y-5 shadow-2xl relative overflow-hidden">
            <div className="flex justify-between items-center border-b border-surface-variant/20 pb-3">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-purple-700">confirmation_number</span>
                <div>
                  <h3 className="font-bold text-on-surface text-base">Tiket Nomor Antrean KIP-K</h3>
                  <p className="text-[11px] text-on-surface-variant">Biro Kemahasiswaan & Alumni UNUSA</p>
                </div>
              </div>
              <button
                onClick={() => setShowQueueModal(false)}
                className="p-1.5 hover:bg-surface-container-high text-on-surface rounded-full cursor-pointer transition-colors"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            {/* Ticket Digital Body */}
            <div className="bg-gradient-to-br from-purple-900 to-indigo-900 text-white rounded-3xl p-6 shadow-xl relative overflow-hidden space-y-4 text-center">
              <div className="flex justify-between items-center text-[10px] uppercase font-bold text-purple-200 border-b border-white/10 pb-2">
                <span>Universitas Nahdlatul Ulama Surabaya</span>
                <span>Status: Terverifikasi (≥80%)</span>
              </div>

              <div className="py-2 space-y-1">
                <span className="text-[11px] text-purple-200 font-bold uppercase tracking-wider block">Nomor Antrean Wawancara</span>
                <span className="text-4xl md:text-5xl font-black font-mono tracking-wider text-yellow-300 block drop-shadow-md">
                  {queueNumber}
                </span>
                <span className="text-[10px] text-purple-200 block pt-1">
                  Waktu Ambil: {queueTime || "27 Feb 2026, 08:55"}
                </span>
              </div>

              {/* Student Details in Ticket */}
              <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3 border border-white/15 text-left text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-purple-200 text-[10px]">Mahasiswa:</span>
                  <span className="font-bold">{currentUser?.name || "Ahmad Fauzan"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-purple-200 text-[10px]">NIM:</span>
                  <span className="font-mono font-bold">{currentUser?.nim || "3230023034"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-purple-200 text-[10px]">Skor Kelayakan:</span>
                  <span className="font-bold text-emerald-300">{accumulatedScore}% (Lolos ≥ 80%)</span>
                </div>
              </div>

              <p className="text-[10px] text-purple-200 leading-tight">
                Tunjukkan tiket digital ini kepada petugas verifikator Biro Kemahasiswaan UNUSA saat wawancara / pencairan beasiswa KIP-K.
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => {
                  alert(`Nomor Antrean ${queueNumber} telah tersimpan resmi di sistem.`);
                  setShowQueueModal(false);
                }}
                className="w-full py-2.5 bg-purple-700 hover:bg-purple-800 text-white font-bold text-xs rounded-xl shadow transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined text-sm">check_circle</span>
                <span>Simpan & Mengerti</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

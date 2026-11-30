"use client";

import { useState, useEffect, useCallback } from "react";
import { Trophy, ExternalLink, X, BadgeCheck, Calendar, Building2 } from "lucide-react";
import SectionBadge from "./SectionBadge";
import { useData } from "../lib/store";
import CardSwap from "./CardSwap";

function formatDate(value) {
  if (!value) return "—";
  const [year, month] = String(value).split("-");
  const names = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  const m = Number(month) - 1;
  return Number.isInteger(m) && names[m] ? `${names[m]} ${year}` : value;
}

// Modal detail sertifikat
function CertificateModal({ item, onClose }) {
  useEffect(() => {
    const handleKey = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handleKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  if (!item) return null;

  return (
    <div
      className="fixed inset-0 z-[999] flex items-center justify-center p-4"
      onClick={onClose}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" />

      {/* Modal card */}
      <div
        className="relative z-10 w-full max-w-2xl rounded-3xl border border-[var(--border)] bg-[var(--background)] shadow-2xl overflow-hidden"
        style={{ boxShadow: "0 40px 80px -20px rgba(0,0,0,0.9), 0 0 0 1px rgba(181,255,109,0.15)" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 p-5 pb-4 border-b border-[var(--border)]">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="grid h-9 w-9 flex-none place-items-center rounded-full"
              style={{ background: "rgba(181,255,109,0.12)", color: "#b5ff6d" }}
            >
              <BadgeCheck size={18} />
            </span>
            <div className="min-w-0">
              <h3 className="text-base font-semibold leading-snug text-[var(--foreground)] line-clamp-2">
                {item.title}
              </h3>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-1">
                {item.issuer && (
                  <span className="flex items-center gap-1 text-xs text-[var(--muted-foreground)]">
                    <Building2 size={11} />
                    {item.issuer}
                  </span>
                )}
                {item.date && (
                  <span className="flex items-center gap-1 text-xs text-[var(--muted-foreground)]">
                    <Calendar size={11} />
                    {item.date}
                  </span>
                )}
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="flex-none grid h-8 w-8 place-items-center rounded-full border border-[var(--border)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:border-[var(--highlight)] transition-colors"
            aria-label="Tutup"
          >
            <X size={15} />
          </button>
        </div>

        {/* Certificate image */}
        {item.image && (
          <div className="relative bg-[var(--surface)] mx-5 mt-4 rounded-xl overflow-hidden" style={{ aspectRatio: "16/10" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.image}
              alt={item.alt ?? item.title ?? ""}
              className="w-full h-full object-contain"
            />
          </div>
        )}

        {/* Footer actions */}
        <div className="flex items-center justify-between gap-3 p-5 pt-4">
          <p className="text-xs text-[var(--muted-foreground)]">
            Klik tombol Verifikasi untuk membuka kredensial resmi.
          </p>
          {item.link && item.link !== "#" ? (
            <a
              href={item.link}
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-none items-center gap-1.5 rounded-full bg-[#b5ff6d] px-4 py-2 text-xs font-semibold text-[#030303] hover:bg-[#c8ff8e] transition-colors shadow-sm"
            >
              <span>Verifikasi</span>
              <ExternalLink size={12} />
            </a>
          ) : (
            <span className="flex flex-none items-center gap-1.5 rounded-full border border-[var(--border)] px-4 py-2 text-xs text-[var(--muted-foreground)] opacity-60 cursor-not-allowed">
              Tidak tersedia
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export default function CertificatesList() {
  const data = useData();
  const rawCertificates = data.certificates || [];

  const [modalItem, setModalItem] = useState(null);

  const certificateItems = rawCertificates.map((cert) => ({
    id: cert.id,
    image: cert.imageUrl,
    title: cert.name,
    subtitle: `${cert.issuer} · ${formatDate(cert.date)}`,
    link: cert.verifyUrl || "#",
    alt: cert.name,
    issuer: cert.issuer,
    date: formatDate(cert.date),
  }));

  // Ketika kartu paling depan diklik → buka modal
  const handleCardClick = useCallback((index) => {
    // index = indeks dalam array deck CardSwap
    // kita butuh data item dari certificateItems[index]
    const item = certificateItems[index];
    if (item) setModalItem(item);
  }, [certificateItems]);

  const handleCloseModal = useCallback(() => setModalItem(null), []);

  return (
    <>
      {/* Modal detail sertifikat */}
      {modalItem && (
        <CertificateModal item={modalItem} onClose={handleCloseModal} />
      )}

      <section id="certificates" className="mx-auto w-full max-w-[1536px] px-6 md:px-12 border-t border-[var(--border)] pb-24 pt-24 md:pt-28">
        <div className="mb-10 flex flex-col items-center text-center">
          <div className="mb-4">
            <SectionBadge text="Recognition" icon={Trophy} />
          </div>
          <h2 className="font-display text-4xl font-medium md:text-6xl">
            Awards &amp; Certifications
          </h2>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-[var(--muted-foreground)]">
            Sertifikasi dan penghargaan yang saya raih. Geser atau klik kartu bertumpuk untuk melihat sertifikat.
          </p>
        </div>

        <div className="mx-auto max-w-6xl flex flex-col items-center">
          {certificateItems.length === 0 ? (
            <div className="rounded-3xl border border-[var(--border)] bg-[color-mix(in_srgb,var(--secondary)_35%,transparent)] p-12 text-center text-sm italic text-[var(--muted-foreground)]">
              Belum ada sertifikat.
            </div>
          ) : (
            <div className="flex w-full flex-col items-center gap-8">
              <div className="relative w-full max-w-4xl h-[480px] sm:h-[560px] md:h-[620px] lg:h-[660px] flex items-center justify-center overflow-visible">
                <CardSwap
                  items={certificateItems}
                  width={660}
                  height={440}
                  cardDistance={56}
                  verticalDistance={68}
                  depth={95}
                  skewAmount={3.5}
                  visibleCards={Math.min(4, certificateItems.length)}
                  autoplay={true}
                  delay={4200}
                  pauseOnHover={true}
                  draggable={true}
                  cardRadius={22}
                  onCardClick={handleCardClick}
                />
              </div>

              <p className="flex items-center justify-center gap-1.5 text-center text-xs text-[var(--muted-foreground)] opacity-85">
                <ExternalLink size={13} className="text-[var(--highlight)]" />
                <span>Klik kartu paling depan untuk melihat detail. Geser untuk menelusuri sertifikat.</span>
              </p>
            </div>
          )}
        </div>
      </section>
    </>
  );
}

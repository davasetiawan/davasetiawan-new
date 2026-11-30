"use client";

import { Trophy, ExternalLink } from "lucide-react";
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

export default function CertificatesList() {
  const data = useData();
  const rawCertificates = data.certificates || [];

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

  return (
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
              />
            </div>

            <p className="flex items-center justify-center gap-1.5 text-center text-xs text-[var(--muted-foreground)] opacity-85">
              <ExternalLink size={13} className="text-[var(--highlight)]" />
              <span>Geser atau klik kartu untuk menelusuri sertifikat. Klik tombol <b>Verifikasi</b> untuk membuka kredensial resmi.</span>
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

import { LockKey, Images } from '@phosphor-icons/react'
import bgSonraGorsel from '../assets/ornek-bg-sonra.png'

// Asimetrik bento: 1 büyük + 2 küçük hücre (DESIGN.md §mimari-5). Büyük hücre
// damalı .seffaf-zemin üstünde gerçek arka plan silme çıktısını gösterir.
export default function NedenRsize() {
  return (
    <section className="py-20 sm:py-28">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <h2 className="font-display text-2xl font-semibold tracking-tight text-heading sm:text-3xl">
          Neden Rsize
        </h2>
        <div className="mt-12 grid grid-cols-1 gap-5 lg:grid-cols-2 lg:grid-rows-2">
          <div className="rounded-base border border-default bg-neutral-primary-soft p-6 shadow-xs lg:row-span-2 lg:p-8">
            <h3 className="font-display text-lg font-semibold text-heading">Arka plan, tek dokunuşla</h3>
            <p className="mt-1.5 text-sm leading-6 text-body">
              Fotoğrafı işlerken arka planı da kaldırın; şeffaf PNG veya WebP olarak indirin.
            </p>
            <div className="seffaf-zemin mt-6 flex aspect-square items-center justify-center overflow-hidden rounded-base">
              <img
                src={bgSonraGorsel}
                alt="Arka planı kaldırılmış, şeffaf zeminde kare fotoğraf"
                className="h-full w-full object-contain"
                loading="lazy"
              />
            </div>
          </div>
          <div className="rounded-base border border-default bg-neutral-primary-soft p-6 shadow-xs">
            <LockKey weight="regular" size={20} className="text-brand" aria-hidden="true" />
            <h3 className="mt-3 font-display text-lg font-semibold text-heading">Sunucuda iz yok</h3>
            <p className="mt-1.5 text-sm leading-6 text-body">
              Yüklenen dosyalar en fazla bir saat sonra otomatik silinir, hesap veya oturum gerekmez.
            </p>
          </div>
          <div className="rounded-base border border-default bg-neutral-primary-soft p-6 shadow-xs">
            <Images weight="regular" size={20} className="text-brand" aria-hidden="true" />
            <h3 className="mt-3 font-display text-lg font-semibold text-heading">HEIC dahil her format</h3>
            <p className="mt-1.5 text-sm leading-6 text-body">
              JPEG, PNG, WebP, HEIC, AVIF, TIFF, BMP ve GIF girdilerini aynı akışta işleyin.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}

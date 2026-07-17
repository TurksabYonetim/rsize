import { useState } from 'react'
import { CloudArrowUp } from '@phosphor-icons/react'

export default function Dropzone({ onFiles }) {
  const [uzerinde, setUzerinde] = useState(false)

  const al = (files) => {
    if (files?.length) onFiles([...files])
  }

  return (
    <label
      onDragOver={(e) => { e.preventDefault(); setUzerinde(true) }}
      onDragLeave={() => setUzerinde(false)}
      onDrop={(e) => { e.preventDefault(); setUzerinde(false); al(e.dataTransfer.files) }}
      className={`surukleme-alani flex h-56 w-full cursor-pointer flex-col items-center justify-center rounded-base border border-dashed transition-[background-color,border-color,transform,box-shadow] duration-200 ease-out has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-brand-medium sm:h-64 ${
        uzerinde
          ? 'scale-[1.01] border-brand bg-brand-softer ring-4 ring-brand-medium'
          : 'border-default-strong bg-neutral-secondary-soft hover:bg-neutral-secondary-medium'
      }`}
    >
      <CloudArrowUp
        weight="regular"
        size={20}
        className={`mb-4 transition-colors duration-200 ease-out ${uzerinde ? 'text-brand' : 'text-body-subtle'}`}
        aria-hidden="true"
      />
      <p className="px-4 text-center text-sm font-semibold text-heading">
        Fotoğrafları buraya bırakın
      </p>
      <p className="mb-1.5 px-4 text-center text-sm text-body">
        veya seçmek için tıklayın
      </p>
      <p className="px-4 text-center text-xs text-body-subtle">
        JPEG, PNG, WebP, HEIC, AVIF, TIFF, BMP, GIF · dosya başına 50 MB, tek seferde 100 dosya
      </p>
      <input
        type="file"
        multiple
        accept="image/*,.heic,.heif,.avif"
        className="sr-only"
        onChange={(e) => { al(e.target.files); e.target.value = '' }}
      />
    </label>
  )
}

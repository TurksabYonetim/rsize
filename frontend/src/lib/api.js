export function bgParam(settings) {
  if (!settings.removeBg) return null
  return settings.bgMode === 'color' ? settings.bgColor : settings.bgMode
}

export function bgModelParam(settings) {
  if (!settings.removeBg) return null
  return settings.bgModel === 'quality' ? 'quality' : 'fast'
}

export function uploadFile(file, settings, onProgress, attempt = 0) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    const form = new FormData()
    form.append('file', file)
    const q = new URLSearchParams({
      size: settings.size,
      format: settings.format,
      quality: settings.quality,
    })
    const bg = bgParam(settings)
    if (bg) {
      q.set('remove_bg', 'true')
      q.set('bg', bg)
      q.set('bg_model', bgModelParam(settings))
    }
    xhr.open('POST', `/api/process?${q}`)
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100))
    }
    xhr.onload = () => {
      if (xhr.status === 200) {
        resolve(JSON.parse(xhr.responseText))
      } else {
        let mesaj = 'İşleme başarısız oldu'
        try { mesaj = JSON.parse(xhr.responseText).detail || mesaj } catch { /* gövde JSON değil */ }
        reject(new Error(mesaj))
      }
    }
    xhr.onerror = () => {
      // Ağ hatasında bir kez otomatik tekrar dene
      if (attempt === 0) resolve(uploadFile(file, settings, onProgress, 1))
      else reject(new Error('Ağ hatası: dosya yüklenemedi'))
    }
    xhr.send(form)
  })
}

export async function downloadZip(ids) {
  const res = await fetch('/api/zip', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ids }),
  })
  if (!res.ok) throw new Error('ZIP oluşturulamadı')
  const url = URL.createObjectURL(await res.blob())
  const a = document.createElement('a')
  a.href = url
  a.download = 'rsize-kare.zip'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

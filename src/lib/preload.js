/**
 * Download a file with byte progress and return an object URL, so the
 * intro video is fully buffered before it plays.
 * Falls back to the plain URL if streaming is unavailable or fails.
 */
export async function preloadFile(url, onProgress, signal, expectedBytes = 0) {
  try {
    const res = await fetch(url, { signal })
    if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`)
    // a missing file can come back as the SPA's index.html with status 200
    const type = res.headers.get('content-type') || ''
    if (!/^(video|application\/octet-stream)/.test(type)) throw new Error(`Unexpected type ${type}`)
    const total = Number(res.headers.get('content-length')) || expectedBytes
    const reader = res.body.getReader()
    const chunks = []
    let loaded = 0
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      chunks.push(value)
      loaded += value.length
      if (total) onProgress(Math.min(0.99, loaded / total))
    }
    onProgress(1)
    return URL.createObjectURL(new Blob(chunks, { type: type || 'video/mp4' }))
  } catch (err) {
    if (err?.name === 'AbortError') throw err
    console.warn('Preload failed, streaming instead:', url, err)
    onProgress(1)
    return url
  }
}

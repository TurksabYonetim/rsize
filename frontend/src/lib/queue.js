export function createQueue(concurrency = 6) {
  let aktif = 0
  const bekleyen = []

  const siradaki = () => {
    if (aktif >= concurrency || bekleyen.length === 0) return
    aktif++
    const { task, resolve, reject } = bekleyen.shift()
    Promise.resolve()
      .then(() => task())
      .then(resolve, reject)
      .finally(() => {
        aktif--
        siradaki()
      })
  }

  return (task) =>
    new Promise((resolve, reject) => {
      bekleyen.push({ task, resolve, reject })
      siradaki()
    })
}

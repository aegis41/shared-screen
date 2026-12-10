/**
 * Runs at most `max` async tasks at a time. Building a co-star list can mean 100+
 * cast requests; this keeps us well inside TMDB's rate limits.
 */
export function createLimiter(max: number) {
  let active = 0
  const queue: Array<() => void> = []

  const next = () => {
    if (active >= max) return
    const start = queue.shift()
    if (start) {
      active++
      start()
    }
  }

  return function limit<T>(task: () => Promise<T>): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      queue.push(() => {
        task()
          .then(resolve, reject)
          .finally(() => {
            active--
            next()
          })
      })
      next()
    })
  }
}

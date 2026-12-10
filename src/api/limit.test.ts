import { describe, expect, it } from 'vitest'
import { createLimiter } from './limit'

describe('createLimiter', () => {
  it('never runs more than max tasks at once and runs them all', async () => {
    const limit = createLimiter(2)
    let running = 0
    let peak = 0
    const task = (v: number) => () =>
      new Promise<number>((resolve) => {
        running++
        peak = Math.max(peak, running)
        setTimeout(() => {
          running--
          resolve(v)
        }, 5)
      })

    const results = await Promise.all([1, 2, 3, 4, 5].map((v) => limit(task(v))))
    expect(results).toEqual([1, 2, 3, 4, 5])
    expect(peak).toBe(2)
  })

  it('keeps going after a task fails', async () => {
    const limit = createLimiter(1)
    const failed = limit(() => Promise.reject(new Error('boom')))
    await expect(failed).rejects.toThrow('boom')
    await expect(limit(() => Promise.resolve('ok'))).resolves.toBe('ok')
  })
})

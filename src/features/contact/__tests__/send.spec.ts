import { afterEach, describe, expect, it, vi } from 'vitest'
import { notConnectedSender } from '../send'

afterEach(() => {
  vi.useRealTimers()
})

describe('notConnectedSender', () => {
  it('reports "not connected" after a short pause, without sending anything', async () => {
    vi.useFakeTimers()
    let settled = false
    const result = notConnectedSender({ email: 'a@b.co', subject: 's', message: 'message' }).then(
      (value) => {
        settled = true
        return value
      },
    )

    await vi.advanceTimersByTimeAsync(500)
    expect(settled).toBe(false)

    await vi.advanceTimersByTimeAsync(200)
    expect(await result).toEqual({ status: 'not-connected' })
  })
})

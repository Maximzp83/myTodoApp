import { describe, expect, it } from 'vitest'
import { hashToPath } from '@/router/hashToPath'

describe('hashToPath', () => {
  it('turns an old hash link into the path it stands for, keeping its query', () => {
    expect(hashToPath({ search: '', hash: '#/notes' })).toBe('/notes')
    expect(hashToPath({ search: '?email-confirmation=invalid', hash: '#/' })).toBe(
      '/?email-confirmation=invalid',
    )
  })

  it('leaves addresses without a hash route alone', () => {
    expect(hashToPath({ search: '', hash: '' })).toBeNull()
    expect(hashToPath({ search: '', hash: '#section' })).toBeNull()
  })
})

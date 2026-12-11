import { describe, expect, it } from 'vitest'
import { profileChangeWarnings, profileFromForm } from './profile'

const saved = { slug: 'jana', timezone: 'Europe/Bratislava' }

describe('profileChangeWarnings', () => {
  it('warns about nothing while the slug and the zone are unchanged', () => {
    expect(profileChangeWarnings(saved, { slug: ' Jana ', timezone: 'Europe/Bratislava' })).toEqual(
      { slug: undefined, timezone: undefined },
    )
  })

  it('names the old link when the slug changes', () => {
    expect(profileChangeWarnings(saved, { ...saved, slug: 'jana-n' }).slug).toContain('/u/jana ')
  })

  it('warns that the hours move when the zone changes', () => {
    const warnings = profileChangeWarnings(saved, { ...saved, timezone: 'Europe/London' })
    expect(warnings.timezone).toContain('move to the new zone')
    expect(warnings.slug).toBeUndefined()
  })
})

describe('profileFromForm', () => {
  it('trims and lowercases the slug and reads the duration as a number', () => {
    const form = new FormData()
    form.set('name', 'Jana')
    form.set('slug', ' Jana-N ')
    form.set('timezone', 'Europe/Bratislava')
    form.set('slotDurationMinutes', '45')
    expect(profileFromForm(form)).toEqual({
      name: 'Jana',
      slug: 'jana-n',
      timezone: 'Europe/Bratislava',
      slotDurationMinutes: 45,
    })
  })
})

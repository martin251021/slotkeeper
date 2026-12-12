import { describe, expect, it } from 'vitest'
import { profileFromForm, slugChangeWarning, timezoneChangeWarning } from './profile'

describe('slugChangeWarning', () => {
  it('warns about nothing while the slug is unchanged', () => {
    expect(slugChangeWarning('jana', ' Jana ')).toBeUndefined()
  })

  it('names the old link when the slug changes', () => {
    expect(slugChangeWarning('jana', 'jana-n')).toContain('/u/jana ')
  })
})

describe('timezoneChangeWarning', () => {
  it('warns about nothing while the zone is unchanged', () => {
    expect(timezoneChangeWarning('Europe/Bratislava', 'Europe/Bratislava')).toBeUndefined()
  })

  it('warns that the hours move when the zone changes', () => {
    expect(timezoneChangeWarning('Europe/Bratislava', 'Europe/London')).toContain(
      'move to the new zone',
    )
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
      locationKind: null,
      locationDetails: null,
    })
  })

  it('reads the meeting location, trimmed', () => {
    const form = new FormData()
    form.set('locationKind', 'in_person')
    form.set('locationDetails', '  Main St 1  ')
    expect(profileFromForm(form)).toMatchObject({
      locationKind: 'in_person',
      locationDetails: 'Main St 1',
    })
  })

  it('sends no link for a video call with an empty field', () => {
    const form = new FormData()
    form.set('locationKind', 'video')
    form.set('locationDetails', '  ')
    expect(profileFromForm(form)).toMatchObject({ locationKind: 'video', locationDetails: null })
  })

  it('drops the details when no location is chosen', () => {
    const form = new FormData()
    form.set('locationKind', '')
    form.set('locationDetails', 'https://meet.example.com/x')
    expect(profileFromForm(form)).toMatchObject({ locationKind: null, locationDetails: null })
  })
})

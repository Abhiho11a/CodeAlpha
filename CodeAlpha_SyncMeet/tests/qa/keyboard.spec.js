import { test, expect, person, button, shot } from './fixture.js'

test('S02 keyboard-only registration, room controls and logout', async ({
  page,
}) => {
  const keys = page.keyboard
  async function reach(target) {
    await expect(target).toBeVisible()
    for (let i = 0; i < 40; i++) {
      if (await target.evaluate((el) => el === document.activeElement)) return
      await keys.press('Tab')
    }
    await expect(target).toBeFocused()
  }
  async function activate(name) {
    await reach(button(page, name))
    await keys.press('Enter')
  }
  const user = person('Sam Reed')
  await page.goto('/register')
  for (const [label, value] of [
    ['Display name', user.name],
    ['Email', user.email],
    ['Password', user.password],
  ]) {
    await reach(page.getByLabel(label))
    await keys.type(value)
  }
  await keys.press('Enter')
  await page.waitForURL('**/dashboard')
  await reach(page.getByPlaceholder('Meeting title (optional)'))
  await keys.type('Keyboard review')
  await keys.press('Enter')
  await activate('Join now')
  await activate('Disable camera')
  await expect(button(page, 'Enable camera')).toBeVisible()
  await activate('Chat')
  await reach(page.getByPlaceholder('Message everyone'))
  await keys.type('Keyboard check')
  await activate('Send')
  await expect(page.getByText('Keyboard check', { exact: true })).toBeVisible()
  await reach(button(page, 'Leave'))
  await shot(page, 'keyboard')
  await keys.press('Enter')
  await page.waitForURL('**/dashboard')
  await activate('Sign out')
  await page.waitForURL('**/')
})

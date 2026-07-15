import { test, expect } from '@playwright/test'
import { goToResults } from './helpers'

test.describe('Input page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
  })

  test('address and consumption forms are visible by default', async ({ page }) => {
    await expect(page.getByPlaceholder('Søndergade 12, 8000 Aarhus')).toBeVisible()
    await expect(page.getByText('Husstandstype')).toBeVisible()
  })

  test('Calculate button is disabled without an address', async ({ page }) => {
    const calculateBtn = page.getByRole('button', { name: 'Beregn besparelse' })
    await expect(calculateBtn).toBeDisabled()
  })

  test('privacy page can be opened and closed', async ({ page }) => {
    await page.getByRole('button', { name: 'Privatliv' }).click()
    await expect(page.getByText('Privatliv & datasikkerhed')).toBeVisible()

    await page.getByRole('button', { name: 'Tilbage' }).click()
    await expect(page.getByText('Beregn din solcelleøkonomi')).toBeVisible()
  })
})

test.describe('Eloverblik upgrade panel', () => {
  test('is shown collapsed on the results page when using estimated consumption', async ({ page }) => {
    await goToResults(page)

    await expect(page.getByText('Præciser med dine faktiske forbrugsdata')).toBeVisible()
    await expect(page.getByText('Mere præcist')).toBeVisible()
    await expect(page.getByPlaceholder('Indsæt dit Eloverblik-token')).not.toBeVisible()
  })

  test('expands to show the Eloverblik token form', async ({ page }) => {
    await goToResults(page)

    await page.getByText('Præciser med dine faktiske forbrugsdata').click()
    await expect(page.getByPlaceholder('Indsæt dit Eloverblik-token')).toBeVisible()
  })

  test('collapses again when clicked a second time', async ({ page }) => {
    await goToResults(page)

    await page.getByText('Præciser med dine faktiske forbrugsdata').click()
    await expect(page.getByPlaceholder('Indsæt dit Eloverblik-token')).toBeVisible()

    await page.getByText('Præciser med dine faktiske forbrugsdata').click()
    await expect(page.getByPlaceholder('Indsæt dit Eloverblik-token')).not.toBeVisible()
  })
})

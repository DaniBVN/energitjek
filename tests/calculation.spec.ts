import { test, expect } from '@playwright/test'
import { makePVGISResponse } from './fixtures/pvgis'
import { mockExternalAPIs, geocodeAddress, makeSpotPricesResponse, makeGridTariffResponse } from './helpers'

// Re-export local mocks so the slow loading-state test can use them
export { makeSpotPricesResponse, makeGridTariffResponse }

/** Geocode an address — a successful geocode auto-triggers the calculation. */
async function goToResultsManual(page: import('@playwright/test').Page) {
  await geocodeAddress(page)
  await expect(page.getByText('Estimeret besparelse')).toBeVisible()
}

test.describe('Full calculation flow', () => {
  test('shows results panel after successful calculation', async ({ page }) => {
    await page.goto('/')
    await mockExternalAPIs(page)
    await goToResultsManual(page)

    await expect(page.getByText('Estimeret besparelse')).toBeVisible()
  })

  test('shows all four KPI cards in results', async ({ page }) => {
    await page.goto('/')
    await mockExternalAPIs(page)
    await goToResultsManual(page)

    await expect(page.getByText('Årlig produktion')).toBeVisible()
    await expect(page.getByText('Dækningsgrad')).toBeVisible()
    await expect(page.getByText('Egenforbrugspct.')).toBeVisible()
    await expect(page.getByText('Estimeret besparelse')).toBeVisible()
  })

  test('shows non-zero annual production in KPI card', async ({ page }) => {
    await page.goto('/')
    await mockExternalAPIs(page)
    await goToResultsManual(page)

    const productionCard = page.locator('text=/\\d+ kWh/').first()
    await expect(productionCard).toBeVisible()
  })

  test('shows monthly savings chart in results', async ({ page }) => {
    await page.goto('/')
    await mockExternalAPIs(page)
    await goToResultsManual(page)

    // Monthly savings breakdown is an Advanced-mode chart
    await page.getByRole('button', { name: 'Avanceret' }).click()
    await expect(page.getByText('Månedlig besparelse (DKK)')).toBeVisible()
  })

  test('shows data year badge in results', async ({ page }) => {
    await page.goto('/')
    await mockExternalAPIs(page)
    await goToResultsManual(page)

    await expect(page.getByText('Data: 2023')).toBeVisible()
  })

  test('calculate button is disabled without a geocoded address', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('button', { name: 'Beregn besparelse' })).toBeDisabled()
  })

  test('can navigate back to inputs from results', async ({ page }) => {
    await page.goto('/')
    await mockExternalAPIs(page)
    await goToResultsManual(page)

    await expect(page.getByText('Estimeret besparelse')).toBeVisible()
    await page.getByText('← Ny beregning').click()
    await expect(page.getByText('Beregn din solcelleøkonomi')).toBeVisible()
  })

  test('shows loading state while fetching', async ({ page }) => {
    await page.goto('/')
    await page.route('**/nominatim.openstreetmap.org/**', route =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([{ lat: '56.15', lon: '10.21', display_name: 'Rådhuspladsen 2, Aarhus', address: { postcode: '8000' } }]),
      }),
    )
    await page.route('**/api/pvgis/**', async route => {
      await new Promise(r => setTimeout(r, 500))
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(makePVGISResponse()),
      })
    })

    // Geocoding auto-triggers the calculation, which then hits the slow PVGIS mock above.
    await geocodeAddress(page)
    await expect(page.getByText('Henter soldata og beregner…')).toBeVisible()
    await expect(page.getByText('Estimeret besparelse')).toBeVisible()
  })
})

test.describe('Solar config form', () => {
  test('displays default values in results sidebar', async ({ page }) => {
    await page.goto('/')
    await mockExternalAPIs(page)
    await goToResultsManual(page)

    // SolarConfigForm is in the results sidebar — verify default values
    await expect(page.getByText('6 kWp').first()).toBeVisible()

    // Tilt/azimuth fields are Advanced-mode only
    await page.getByRole('button', { name: 'Avanceret' }).click()
    await expect(page.getByText('35 °', { exact: true })).toBeVisible()
    await expect(page.getByText('Syd (0°)')).toBeVisible()
  })
})

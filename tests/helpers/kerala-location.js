import { expect } from '@playwright/test';
export async function selectKeralaLocation(page) {
  await page.getByLabel('Location / Area').fill('Koannamkulam');
  await page.getByRole('option', { name: 'Kunnamkulam, Thrissur, Kerala · 680503', exact: true }).click();
  await expect(page.getByLabel('PIN Code')).toHaveValue('680503');
}

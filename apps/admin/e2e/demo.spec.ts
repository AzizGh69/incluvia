import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const observation = 'L’entrée a une rampe, mais une partie est bloquée. Le café est calme ce matin, et un employé accepte les commandes écrites.';
const audit = (n: number) => `40000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

async function logIn(page: Page, name: RegExp) {
  await page.goto('/login');
  await page.getByRole('button', { name }).click();
  await expect(page.getByRole('heading', { level: 1, name: /Tableau de bord|Mes missions/ })).toBeVisible();
}

async function logOut(page: Page) {
  const menu = page.getByRole('button', { name: 'Menu' });
  if (await menu.isVisible()) await menu.click();
  await page.getByRole('button', { name: 'Se déconnecter' }).click();
}

async function checkAccessibility(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(violations.map(({ id, nodes }) => ({ id, where: nodes.map((node) => node.target.join(' ')) }))).toEqual([]);
}

/** Nothing may be cut on the side of a phone. */
async function checkWidth(page: Page) {
  const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(extra).toBeLessThanOrEqual(0);
}

/** On a phone the assistant is a sheet, opened by a button. On a wide screen it is always there. */
async function openAssistant(page: Page) {
  await expect(page.getByRole('region', { name: 'Formulaire de visite' })).toBeVisible();
  const button = page.getByRole('button', { name: 'Assistant', exact: true });
  if (await button.isVisible()) await button.click();
}

async function closeAssistant(page: Page) {
  const button = page.getByRole('button', { name: 'Fermer l’assistant' });
  if (await button.isVisible()) await button.click();
}

async function evaluateByHand(page: Page, criterion: string, result: string) {
  const form = page.getByRole('region', { name: criterion, exact: true });
  await form.getByRole('button', { name: `Évaluer : ${criterion}` }).click();
  await form.getByRole('radio', { name: result, exact: true }).check();
  await form.getByRole('button', { name: 'Confirmer', exact: true }).click();
}

test('request, mission, audit with a cut, report, correction, publication', async ({ page }) => {
  test.setTimeout(120_000);
  await logIn(page, /^Administration/);
  await page.getByRole('link', { name: 'Demande : Café Exemple Médina' }).click();
  await page.getByRole('radio', { name: /Association Exemple Accès/ }).check();
  await page.getByRole('button', { name: 'Confier la mission' }).click();
  await expect(page.getByText('À accepter')).toBeVisible();
  await logOut(page);

  await logIn(page, /Association Exemple Accès/);
  await page.getByRole('link', { name: 'Café Exemple Médina' }).click();
  await page.getByRole('button', { name: 'Accepter la mission' }).click();
  await page.getByRole('button', { name: 'Commencer l’audit' }).click();

  // The connection drops during the visit, and the page is reloaded.
  const field = page.getByLabel(/Votre observation/);
  await expect(page.getByRole('region', { name: 'Formulaire de visite' })).toBeVisible();
  await page.getByLabel('Simuler une coupure de connexion').check();
  await openAssistant(page);
  await expect(field).toBeVisible();
  await field.fill(observation);
  await page.getByRole('button', { name: 'Garder' }).click();
  await expect(page.getByText('Pas encore envoyé')).toBeVisible();
  await page.reload();
  await openAssistant(page);
  await expect(page.getByText(observation)).toBeVisible();
  await checkAccessibility(page);
  await closeAssistant(page);
  const offline = page.getByLabel('Simuler une coupure de connexion');
  if (await offline.isChecked()) await offline.uncheck();
  await page.getByRole('button', { name: 'Envoyer maintenant' }).click();

  // The cards of the assistant: one corrected, two confirmed.
  const ramp = page.getByRole('region', { name: 'Rampes pour fauteuil roulant' });
  await ramp.getByRole('radio', { name: 'Non adapté' }).check();
  await ramp.getByRole('button', { name: 'Confirmer' }).click();
  await expect(page.getByText('1 critère vérifié sur 10')).toBeVisible();
  for (const name of ['Ambiance', 'Communication écrite']) {
    const card = page.getByRole('region', { name });
    await card.getByRole('button', { name: 'Confirmer' }).click();
    await expect(card.getByRole('button', { name: /^Modifier/ })).toBeVisible();
  }
  await expect(page.getByText('3 critères vérifiés sur 10')).toBeVisible();
  await checkAccessibility(page);
  await checkWidth(page);

  for (const button of await page.getByRole('button', { name: /^Évaluer : / }).all().then((all) => Promise.all(all.map((item) => item.getAttribute('aria-label'))))) {
    const name = button!.replace('Évaluer : ', '');
    await evaluateByHand(page, name, 'Adapté');
    await expect(page.getByRole('button', { name: button! })).toHaveCount(0);
  }
  await page.getByRole('link', { name: /résumé/i }).first().click();
  await page.getByRole('button', { name: 'Terminer la visite et demander les scores' }).click();
  await page.getByLabel(/J’ai relu/).check();
  await page.getByRole('button', { name: 'Envoyer à l’administration' }).click();
  await expect(page.getByText(/L’administration va l’examiner/)).toBeVisible();
  await logOut(page);

  await logIn(page, /^Administration/);
  await page.getByRole('link', { name: 'Rapport : Café Exemple Médina' }).click();
  await expect(page.getByText(/obstacle\(s\) relevé\(s\)/)).toBeVisible();
  await checkAccessibility(page);
  await checkWidth(page);
  await page.getByLabel('Score confirmé : Mobilité').fill('4');
  await page.getByRole('button', { name: 'Confirmer et publier' }).click();
  await expect(page.getByText('Expliquez pourquoi vous changez le score suggéré.')).toBeVisible();
  await page.getByLabel(/Motif de la correction : Mobilité/).fill('Rampe inutilisable le jour de la visite.');
  await page.getByRole('button', { name: 'Confirmer et publier' }).click();
  await expect(page.getByText('Évaluation publiée', { exact: true })).toBeVisible();
  await checkAccessibility(page);
});

test('every page passes the accessibility checks and fits the screen', async ({ page }) => {
  test.setTimeout(90_000);
  const visit = async (path: string) => {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByText('Chargement…')).toHaveCount(0);
    await checkAccessibility(page);
    await checkWidth(page);
  };
  await visit('/login');
  await logIn(page, /^Administration/);
  for (const path of ['', '/requests', '/requests/30000000-0000-4000-8000-000000000001', '/businesses', '/associations', '/reviews', '/reviews?show=all', '/reports', `/reports/${audit(2)}`]) {
    await visit(`/admin${path}`);
  }
  await logOut(page);
  await logIn(page, /Association Exemple Signes/);
  await visit('/association');
  await visit(`/association/audits/${audit(5)}`);
  await visit(`/association/audits/${audit(5)}/resume`);
});

test('a contradiction can be clarified with the keyboard only', async ({ page }) => {
  await logIn(page, /Association Exemple Signes/);
  await page.goto(`/association/audits/${audit(5)}`);
  const card = page.getByRole('region', { name: /Contradiction/ });
  await card.getByRole('radio').first().focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(card.getByRole('button', { name: 'Clarifier' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByText(/Contradiction clarifiée/)).toBeVisible();
});

test('the skip link is the first stop', async ({ page }) => {
  await logIn(page, /^Administration/);
  await page.goto('/admin');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Aller au contenu' })).toBeFocused();
});

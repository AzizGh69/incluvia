import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

/*
 * The normal build, without the fictional data. The answers are the examples of backend/openapi.json: this checks
 * the routes, the shapes and the screens, not a running backend.
 */
test.use({ baseURL: 'http://localhost:5185' });

const { paths } = JSON.parse(readFileSync('../../backend/openapi.json', 'utf8'));

async function answerWithExamples(page: Page) {
  const called: string[] = [];
  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    const method = route.request().method().toLowerCase();
    const path = Object.keys(paths).find(
      (item) => paths[item][method] && new RegExp(`^${item.replace(/\{\w+\}/g, '[^/]+')}$`).test(url.pathname),
    );
    called.push(`${method} ${path ?? `unknown: ${url.pathname}`}`);
    if (!path) return route.fulfill({ status: 404, json: { code: 'not_found', message: 'x' } });
    const [status, response] = Object.entries<any>(paths[path][method].responses).find(([code]) => code.startsWith('2'))!;
    return route.fulfill({ status: Number(status), json: response.content['application/json'].example });
  });
  return called;
}

test('an administrator works with the routes that exist today', async ({ page }) => {
  const called = await answerWithExamples(page);
  // The example of the login is not an administrator.
  await page.route('**/api/auth/login', (route) => {
    const { example } = paths['/api/auth/login'].post.responses['200'].content['application/json'];
    return route.fulfill({ json: { ...example, account: { ...example.account, role: 'admin' } } });
  });
  await page.goto('/login');
  await expect(page.getByText('Démo, données fictives.')).toHaveCount(0);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page.getByText('Entrez une adresse e-mail valide.')).toBeVisible();
  await page.getByLabel(/E-mail/).fill('admin@demo.example');
  await page.getByLabel(/Mot de passe/).fill('not-a-real-password');
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page.getByRole('heading', { name: 'Tableau de bord' })).toBeVisible();
  await expect(page.getByText(/ne sont pas encore disponibles sur ce serveur/)).toBeVisible();

  const id = '00000000-0000-4000-8000-000000000001';
  for (const path of ['requests', `requests/${id}`, 'businesses', `businesses/${id}`, 'associations', 'reviews', 'reports', `reports/${id}`, `audits/${id}`]) {
    await page.goto(`/admin/${path}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByText('Chargement…')).toHaveCount(0);
    await expect(page.getByText(/réponse.*(illisible|inattendue)/i)).toHaveCount(0);
  }
  await page.goto('/admin/associations');
  await expect(page.getByRole('alert')).toContainText(/serveur/);
  // No proposed route is ever called.
  expect(called.filter((item) => item.includes('unknown'))).toEqual([]);
  // The password stays nowhere in the browser.
  expect(await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))).not.toContain('not-a-real-password');
});

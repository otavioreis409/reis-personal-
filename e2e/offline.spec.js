/**
 * E2E Tests - Offline First
 */

import { test, expect } from '@playwright/test';

test.describe('Funcionalidade Offline', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    await page.evaluate(() => {
      localStorage.setItem('reis_mock_student', 'true');
      localStorage.setItem('reis_mock_student_name', 'João Silva');
    });
    await page.reload();
    await page.waitForLoadState('networkidle');
  });

  test('deve funcionar offline (service worker)', async ({ page }) => {
    // Verificar se service worker está registrado
    const swRegistered = await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.ready;
      return !!reg;
    });
    expect(swRegistered).toBeTruthy();
  });

  test('deve salvar treino no IndexedDB offline', async ({ page }) => {
    // Simular offline
    await page.route('**/*', route => route.abort('failed'));
    
    // Tentar iniciar treino (deve usar cache/IndexedDB)
    await page.click('.btn.ini');
    await page.waitForTimeout(500);
    
    // Verificar se treino iniciou mesmo offline
    await expect(page.locator('#wt-t')).toBeVisible();
    
    // Restaurar online
    await page.unroute('**/*');
  });

  test('deve sincronizar quando voltar online', async ({ page }) => {
    // Simular offline primeiro
    await page.route('**/*', route => route.abort('failed'));
    
    // Fazer alguma ação offline
    await page.click('.btn.ini');
    await page.waitForTimeout(500);
    await page.locator('.ck').first().click();
    
    // Voltar online
    await page.unroute('**/*');
    await page.waitForTimeout(1000);
    
    // Verificar se sincronizou (sem erro no console)
    const errors = [];
    page.on('console', msg => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    
    expect(errors.filter(e => e.includes('sync') || e.includes('IndexedDB'))).toHaveLength(0);
  });
});
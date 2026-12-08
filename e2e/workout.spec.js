/**
 * E2E Tests - Fluxo de Treino (Aluno)
 */

import { test, expect } from '@playwright/test';

test.describe('Fluxo de Treino', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    // Mock: simular aluno com treino ativo
    await page.evaluate(() => {
      localStorage.setItem('reis_mock_student', 'true');
      localStorage.setItem('reis_mock_student_name', 'João Silva');
      // Mock treino ativo no localStorage
      const workout = {
        id: 'test-workout-1',
        n: 'Treino A - Peito e Costas',
        diaSemana: 'Segunda-feira',
        ex: [
          { e: 'Supino Reto', s: [{ kg: 60, r: '10', rpe: '8' }, { kg: 60, r: '10', rpe: '8' }, { kg: 60, r: '8', rpe: '9' }], descanso: 90 },
          { e: 'Puxada Alta', s: [{ kg: 50, r: '10', rpe: '8' }, { kg: 50, r: '10', rpe: '8' }, { kg: 45, r: '10', rpe: '9' }], descanso: 90 },
        ],
        ini: Date.now() - 100000,
        dur: 100000,
      };
      localStorage.setItem('reis_supabase_treino_ativo_test-user', JSON.stringify(workout));
    });
    await page.reload();
    await page.waitForLoadState('networkidle');
  });

  test('deve mostrar treino ativo com botão iniciar', async ({ page }) => {
    await expect(page.locator('#w')).toBeVisible();
    await expect(page.locator('.wt-title')).toContainText('Treino A');
    await expect(page.locator('.btn.ini')).toContainText('Iniciar treino');
  });

  test('deve iniciar treino e mostrar timer', async ({ page }) => {
    await page.click('.btn.ini');
    await expect(page.locator('#wt-t')).toBeVisible();
    // Timer deve estar rodando
    await page.waitForTimeout(1000);
    const timerText = await page.locator('#wt-t').textContent();
    expect(timerText).toMatch(/\d+:\d+/);
  });

  test('deve concluir séries', async ({ page }) => {
    await page.click('.btn.ini');
    await page.waitForTimeout(500);
    
    // Clicar no checkbox da primeira série
    const firstCheckbox = page.locator('.ck').first();
    await firstCheckbox.click();
    
    // Série deve ficar marcada (verde)
    await expect(firstCheckbox.closest('.sr')).toHaveClass(/d/);
  });

  test('deve mostrar timer de descanso entre séries', async ({ page }) => {
    await page.click('.btn.ini');
    await page.waitForTimeout(500);
    
    // Concluir primeira série
    const firstCheckbox = page.locator('.ck').first();
    await firstCheckbox.click();
    
    // Timer de descanso deve aparecer
    await expect(page.locator('.rest')).toBeVisible({ timeout: 2000 });
  });

  test('deve finalizar treino', async ({ page }) => {
    await page.click('.btn.ini');
    await page.waitForTimeout(500);
    
    // Concluir todas as séries
    const checkboxes = page.locator('.ck');
    const count = await checkboxes.count();
    for (let i = 0; i < count; i++) {
      await checkboxes.nth(i).click();
      await page.waitForTimeout(200);
    }
    
    // Botão finalizar deve aparecer ou treino deve fechar
    await expect(page.locator('#w')).toBeHidden({ timeout: 5000 });
  });
});
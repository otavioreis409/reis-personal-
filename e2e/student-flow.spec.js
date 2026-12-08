/**
 * E2E Tests - Fluxo do Aluno
 */

import { test, expect } from '@playwright/test';

test.describe('Fluxo do Aluno', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    // Mock: simular aluno logado
    await page.evaluate(() => {
      localStorage.setItem('reis_mock_student', 'true');
      localStorage.setItem('reis_mock_student_name', 'João Silva');
    });
    await page.reload();
    await page.waitForLoadState('networkidle');
  });

  test('deve mostrar treino do dia na home', async ({ page }) => {
    await expect(page.locator('#tabTreino')).toHaveClass(/on/);
    // Verificar se há treino ou estado vazio
    const treinoSection = page.locator('#v0');
    await expect(treinoSection).toBeVisible();
  });

  test('deve navegar entre abas', async ({ page }) => {
    await page.click('#tabHistorico');
    await expect(page.locator('#v1')).toBeVisible();
    
    await page.click('#tabProgresso');
    await expect(page.locator('#v2')).toBeVisible();
    
    await page.click('#tabChat');
    await expect(page.locator('#v3')).toBeVisible();
    
    await page.click('#tabHabitos');
    await expect(page.locator('#v5')).toBeVisible();
    
    await page.click('#tabRanking');
    await expect(page.locator('#v4')).toBeVisible();
  });

  test('deve abrir chat e enviar mensagem', async ({ page }) => {
    await page.click('#tabChat');
    await expect(page.locator('#chatAlunoInput')).toBeVisible();
    
    await page.fill('#chatAlunoInput', 'Teste de mensagem E2E');
    await page.click('.chat-enviar');
    
    // Verificar se mensagem aparece (ou loading)
    await expect(page.locator('.chat-b.eu')).toBeVisible({ timeout: 5000 });
  });

  test('deve registrar hábitos', async ({ page }) => {
    await page.click('#tabHabitos');
    await expect(page.locator('#habAgua')).toBeVisible();
    
    await page.fill('#habAgua', '2.5');
    await page.click('[data-hab="salvar"]');
    
    await expect(page.locator('#habResumo')).toContainText('2.5');
  });
});
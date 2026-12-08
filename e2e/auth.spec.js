/**
 * E2E Tests - Autenticação
 */

import { test, expect } from '@playwright/test';

test.describe('Autenticação', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('deve mostrar tela de login', async ({ page }) => {
    // O título no login overlay
    await expect(page.locator('#loginOverlay h1')).toContainText('Reis Personal');
    await expect(page.locator('#loginEmail')).toBeVisible();
    await expect(page.locator('#loginSenha')).toBeVisible();
    await expect(page.locator('#btnEntrar')).toBeVisible();
  });

  test('deve alternar para modo criar conta', async ({ page }) => {
    await page.click('#btnAlternarCriar');
    await expect(page.locator('#loginNome')).toBeVisible();
    await expect(page.locator('#btnEntrar')).toContainText('Criar conta');
  });

  test('deve mostrar erro com credenciais inválidas', async ({ page }) => {
    await page.fill('#loginEmail', 'teste@invalido.com');
    await page.fill('#loginSenha', 'senhaerrada');
    await page.click('#btnEntrar');
    
    // Aguardar mensagem de erro
    await expect(page.locator('#loginErro')).toBeVisible({ timeout: 5000 });
  });
});

test.describe('Alternância Aluno/Treinador', () => {
  test('deve alternar para modo Treinador e mostrar login', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    // Verificar se o botão Treinador existe
    await expect(page.locator('#btnCoach')).toBeVisible();
    
    // Clicar em Treinador
    await page.click('#btnCoach');
    
    // Verificar se login overlay aparece (pode demorar um pouco)
    await page.waitForTimeout(1000);
    const loginVisible = await page.evaluate(() => {
      const overlay = document.getElementById('loginOverlay');
      return overlay && !overlay.hidden;
    });
    expect(loginVisible).toBeTruthy();
  });
});
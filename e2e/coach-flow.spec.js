/**
 * E2E Tests - Fluxo do Treinador
 */

import { test, expect } from '@playwright/test';

test.describe('Fluxo do Treinador', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    // Mock: simular coach logado
    await page.evaluate(() => {
      localStorage.setItem('reis_mock_coach', 'true');
    });
    await page.reload();
    await page.waitForLoadState('networkidle');
  });

  test('deve abrir painel do coach', async ({ page }) => {
    await expect(page.locator('#btnCoach')).toHaveClass(/on/);
    await expect(page.locator('#vt')).toBeVisible();
  });

  test('deve navegar entre tabs do coach', async ({ page }) => {
    // Tab Início
    await expect(page.locator('[data-coach-tab="inicio"]')).toHaveClass(/on/);
    
    // Tab Alunos
    await page.click('[data-coach-tab="alunos"]');
    await expect(page.locator('[data-coach-tab="alunos"]')).toHaveClass(/on/);
    await expect(page.locator('#listaAlunos')).toBeVisible();
    
    // Tab Treinos (Modelos)
    await page.click('[data-coach-tab="treinos"]');
    await expect(page.locator('[data-coach-tab="treinos"]')).toHaveClass(/on/);
    await expect(page.locator('.planner')).toBeVisible();
    
    // Tab Financeiro
    await page.click('[data-coach-tab="financeiro"]');
    await expect(page.locator('[data-coach-tab="financeiro"]')).toHaveClass(/on/);
    
    // Tab Ranking
    await page.click('[data-coach-tab="ranking"]');
    await expect(page.locator('[data-coach-tab="ranking"]')).toHaveClass(/on/);
    
    // Tab Dados
    await page.click('[data-coach-tab="dados"]');
    await expect(page.locator('[data-coach-tab="dados"]')).toHaveClass(/on/);
  });

  test('deve buscar alunos na lista', async ({ page }) => {
    await page.click('[data-coach-tab="alunos"]');
    await page.fill('#buscaAlunosInput', 'João');
    await expect(page.locator('#listaAlunos')).toBeVisible();
  });

  test('deve abrir catálogo de modelos', async ({ page }) => {
    await page.click('[data-coach-tab="treinos"]');
    await expect(page.locator('.plan-list')).toBeVisible();
    await expect(page.locator('.plan-card')).toHaveCountGreaterThan(0);
  });

  test('deve criar novo modelo', async ({ page }) => {
    await page.click('[data-coach-tab="treinos"]');
    await page.click('[data-plan="new-model"]');
    await expect(page.locator('.planner')).toBeVisible();
    await expect(page.locator('[data-plan-scope="simple-model"][data-plan-field="n"]')).toBeVisible();
  });
});
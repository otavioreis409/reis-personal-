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
    // Tab Equipe (default) - usar first() pois há 2 elementos (sidebar + mobile)
    await expect(page.locator('[data-coach-tab="equipe"]').first()).toHaveClass(/on/);
    await expect(page.locator('#coachStudentsGrid')).toBeVisible();
    
    // Tab Prescrição
    await page.click('[data-coach-tab="prescricao"]');
    await expect(page.locator('[data-coach-tab="prescricao"]').first()).toHaveClass(/on/);
    await expect(page.locator('.planner')).toBeVisible();
    
    // Tab Acompanha
    await page.click('[data-coach-tab="acompanha"]');
    await expect(page.locator('[data-coach-tab="acompanha"]').first()).toHaveClass(/on/);
    // Verifica se há pelo menos um painel visível - usar first() para evitar strict mode violation
    await expect(page.locator('.coach-ranking-panel').first()).toBeVisible();
    
    // Tab Gestão
    await page.click('[data-coach-tab="gestao"]');
    await expect(page.locator('[data-coach-tab="gestao"]').first()).toHaveClass(/on/);
    await expect(page.locator('.coach-finance-summary')).toBeVisible();
    
    // Voltar para Equipe
    await page.click('[data-coach-tab="equipe"]');
    await expect(page.locator('[data-coach-tab="equipe"]').first()).toHaveClass(/on/);
    await expect(page.locator('#coachStudentsGrid')).toBeVisible();
  });

  test('deve buscar alunos na lista', async ({ page }) => {
    await page.fill('#coachStudentsSearch', 'João');
    await expect(page.locator('#coachStudentsGrid')).toBeVisible();
  });

  test('deve filtrar alunos por status', async ({ page }) => {
    await page.selectOption('#coachStudentsFilter', 'semFicha');
    await expect(page.locator('#coachStudentsGrid')).toBeVisible();
  });

  test('deve abrir catálogo de modelos', async ({ page }) => {
    await page.click('[data-coach-tab="prescricao"]');
    await expect(page.locator('.plan-list')).toBeVisible();
    // O catálogo pode estar vazio no mock - verifica apenas se a lista existe
    await expect(page.locator('.plan-list')).toBeVisible();
  });

  test('deve criar novo modelo', async ({ page }) => {
    await page.click('[data-coach-tab="prescricao"]');
    await page.click('[data-plan="new-model"]');
    await expect(page.locator('.planner')).toBeVisible();
    await expect(page.locator('[data-plan-scope="simple-model"][data-plan-field="n"]')).toBeVisible();
  });

  test('deve sugerir exercicio do banco ao digitar e abrir a biblioteca pelo Buscar', async ({ page }) => {
    await page.click('[data-coach-tab="prescricao"]');
    await page.click('[data-plan="new-model"]');
    await page.click('[data-plan="add-ex"]');
    const campo = page.locator('.simple-ex-name input[data-plan-field="e"]').first();
    await campo.fill('supi');
    const sugestao = page.locator('[data-exercise-suggestion] button').first();
    await expect(sugestao).toBeVisible();
    await expect(sugestao).toContainText(/supino/i);
    await sugestao.click();
    await expect(campo).toHaveValue(/supino/i);
    await page.click('[data-plan="search-ex"]');
    await expect(page.locator('#modalBuscaEx')).toBeVisible();
  });

  test('sugere exercicio do banco na montagem complexa ao digitar', async ({ page }) => {
    await page.evaluate(() => {
      D.templates = { t1: { n: 'Modelo teste', objetivo: 'Força', nivel: 'Intermediário', equipamentos: 'Academia', dias: 3, rotinas: [{ n: 'Treino A', tipo: 'musculacao', diaSemana: 'Segunda-feira', ex: [{ e: 'Agachamento livre', m: 'Pernas', s: [{ kg: 20, r: '10' }] }] }] } };
      coachTab = 'prescricao';
      viewC();
    });
    await page.click('[data-plan="edit-model"]');
    await page.click('[data-plan="advanced-editor"]');
    const campo = page.locator('.plan-ex-main input[data-plan-field="e"]').first();
    await campo.fill('supi');
    const sugestao = page.locator('.plan-ex [data-exercise-suggestion] button').first();
    await expect(sugestao).toBeVisible();
    await expect(sugestao).toContainText(/supino/i);
    await sugestao.click();
    await expect(campo).toHaveValue(/supino/i);
  });

  test('montagem de treino esconde a aba lateral para ampliar a visao', async ({ page }) => {
    await page.evaluate(() => {
      D.templates = { t1: { n: 'Modelo teste', rotinas: [{ n: 'Treino A', tipo: 'musculacao', diaSemana: 'Segunda-feira', ex: [{ e: 'Agachamento livre', m: 'Pernas', s: [{ kg: 20, r: '10' }] }] }] } };
      coachTab = 'prescricao';
      viewC();
    });
    const temSidebar = page.viewportSize().width > 780;
    if (temSidebar) await expect(page.locator('.coach-sidebar')).toBeVisible();
    await page.click('[data-plan="edit-model"]');
    await expect(page.locator('.plan-editor, .simple-header').first()).toBeVisible();
    await expect(page.locator('.coach-app-layout')).toHaveClass(/coach-planning/);
    if (temSidebar) {
      await expect(page.locator('.coach-sidebar')).toBeHidden();
      const conteudo = await page.locator('.coach-content').boundingBox();
      const app = await page.locator('#app').boundingBox();
      expect(conteudo.width).toBeGreaterThan(app.width * 0.85);
    }
    await page.click('[data-plan="close"]');
    await expect(page.locator('.coach-app-layout')).not.toHaveClass(/coach-planning/);
    if (temSidebar) await expect(page.locator('.coach-sidebar')).toBeVisible();
  });

  test('painel de pendencias removido da tela do treinador', async ({ page }) => {
    await expect(page.locator('.coach-priority-panel')).toHaveCount(0);
    await expect(page.locator('.coach-priority-filters')).toHaveCount(0);
    await expect(page.locator('[data-c="filterPriority"]')).toHaveCount(0);
  });

  test('acoes do modelo ficam visiveis sem o menu Mais', async ({ page }) => {
    await page.evaluate(() => {
      D.templates = { t1: { n: 'Modelo teste', resumo: 'Modelo de teste', objetivo: 'Força', nivel: 'Intermediário', equipamentos: 'Academia', dias: 3, rt: [] } };
      coachTab = 'prescricao';
      viewC();
    });
    const card = page.locator('.plan-card').first();
    await expect(card).toBeVisible();
    await expect(card.locator('[data-plan="apply-model"]')).toBeVisible();
    await expect(card.locator('[data-plan="edit-model"]')).toBeVisible();
    await expect(card.locator('[data-plan="delete-model"]')).toBeVisible();
    await expect(card.locator('.plan-card-menu')).toHaveCount(0);
  });
});

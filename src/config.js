/**
 * Configuração central da aplicação
 * Centraliza URLs, chaves e constantes globais
 */

// Supabase
export const SUPABASE_URL = 'https://umiqeeapylvzuwxpdjtw.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_0sq330oSNF_gGj-3Aq3-Og_9wfnV9yj';

// App metadata
export const APP_NAME = 'Reis Personal';
export const APP_VERSION = '2.0.0';

// Storage keys
export const STORAGE_KEYS = {
  DRAFT_PREFIX: 'reis:planner:v1:',
  ACTIVE_WORKOUT_PREFIX: 'reis_supabase_treino_ativo_',
  PENDING_WORKOUT_PREFIX: 'reis_pend_',
  SOUND: 'reis_som',
  VIBRATION: 'reis_vibracao',
  LAST_BACKUP: 'reis_ultimo_backup',
  PRIORITY_DEFERRED: 'reis:acompanhamento:',
  CHAT_TEMPLATES: 'chatTemplates',
};

// Ranking constants
export const RANK_PESO_ADESAO = 0.6;
export const RANK_PESO_CARGA = 0.4;
export const RANK_TETO_AUMENTO = 10;
export const GRUPO_MIN = 2;
export const GRUPO_MAX = 10;

// UI constants
export const DIAS_SEMANA = [
  'Segunda-feira', 'Terça-feira', 'Quarta-feira', 
  'Quinta-feira', 'Sexta-feira', 'Sábado', 'Domingo', 'Livre / Outro'
];

export const ZONAS_CORRIDA = ['Z1', 'Z2', 'Z3', 'Z4', 'Z5'];

// Colors (CSS custom properties equivalents for JS use)
export const COLORS = {
  primary: '#FFD000',
  onPrimary: '#09090B',
  success: '#22C55E',
  warning: '#EAB308',
  danger: '#EF4444',
  accent: '#3B82F6',
  muted: '#A1A1AA',
};

// Default exercise bank (fallback)
export const BANCO_EXER_PADRAO = [
  { n: "Supino Reto com Barra", m: "Peitoral", v: "https://www.youtube.com/watch?v=rT7DgCr-3pg" },
  { n: "Supino Reto com Halteres", m: "Peitoral", v: "https://www.youtube.com/watch?v=VmB1G1K7v94" },
  { n: "Supino Inclinado com Barra", m: "Peitoral", v: "https://www.youtube.com/watch?v=DbFgADq_Gug" },
  { n: "Supino Inclinado com Halteres", m: "Peitoral", v: "https://www.youtube.com/watch?v=5xPuvmUnzZ8" },
  { n: "Crucifixo na Polia (Crossover)", m: "Peitoral", v: "https://www.youtube.com/watch?v=taI4XduLlvA" },
  { n: "Puxada Alta na Polia (Frente)", m: "Costas", v: "https://www.youtube.com/watch?v=CAwf7n6Luuc" },
  { n: "Remada Curvada com Barra", m: "Costas", v: "https://www.youtube.com/watch?v=vT2GjY_Umpw" },
  { n: "Remada Baixa na Polia", m: "Costas", v: "https://www.youtube.com/watch?v=GZbfZ033f74" },
  { n: "Levantamento Terra Tradicional", m: "Costas", v: "https://www.youtube.com/watch?v=op9kVnSso6Q" },
  { n: "Agachamento Livre com Barra", m: "Pernas", v: "https://www.youtube.com/watch?v=aclHkVaku9U" },
  { n: "Leg Press 45º", m: "Pernas", v: "https://www.youtube.com/watch?v=IZxyjW7MPJQ" },
  { n: "Cadeira Extensora", m: "Pernas", v: "https://www.youtube.com/watch?v=m0FOsZ5V6yA" },
  { n: "Mesa Flexora", m: "Pernas", v: "https://www.youtube.com/watch?v=ELOCsopsiUA" },
  { n: "Stiff com Barra", m: "Pernas", v: "https://www.youtube.com/watch?v=1uDiWbluSE0" },
  { n: "Búlgaro com Halteres", m: "Pernas", v: "https://www.youtube.com/watch?v=2C-4rj7v0v4" },
  { n: "Elevação Pélvica na Máquina", m: "Glúteos", v: "https://www.youtube.com/watch?v=SE_2rvL-4aA" },
  { n: "Elevação Lateral com Halteres", m: "Ombros", v: "https://www.youtube.com/watch?v=3VscugTfxzo" },
  { n: "Desenvolvimento com Halteres", m: "Ombros", v: "https://www.youtube.com/watch?v=qE_mksG3q9U" },
  { n: "Rosca Direta com Barra Reta", m: "Bíceps", v: "https://www.youtube.com/watch?v=ykJmrZ5v0Oo" },
  { n: "Rosca Martelo com Halteres", m: "Bíceps", v: "https://www.youtube.com/watch?v=7j6w0f64c6s" },
  { n: "Tríceps Testa com Barra W", m: "Tríceps", v: "https://www.youtube.com/watch?v=d_KZxkY_0cM" },
  { n: "Tríceps na Polia com Corda", m: "Tríceps", v: "https://www.youtube.com/watch?v=vB9X-4oU3L0" }
];

// Alias para compatibilidade
export const BANCO_EXER = BANCO_EXER_PADRAO;

// Default chat templates
export const DEFAULT_CHAT_TEMPLATES = [
  'Lembre de hidratar bem durante o treino!',
  'Alongue após a sessão para evitar dores.',
  'Vamos ajustar a carga na próxima ficha.',
  'Bom treino! Qualquer dúvida me avisa.',
  'Não esqueça do pós-treino (proteína + carbo).',
  'Se sentir dor, pare o exercício e me avise.'
];

// PDF Colors
export const PDF_COR = {
  pri: '#FFD000',
  dark: '#111111',
  gris: '#D1D5DB',
  mid: '#6B7280',
  linha: '#E5E7EB',
  claro: '#F3F4F6',
};

// Plan validation constants
export const PLAN_LIMITS = {
  MAX_WEEKS: 52,
  MAX_BLOCK_EXERCISES: 3,
  MAX_SERIES_QUICK: 30,
  MIN_REPS_QUICK: 1,
};
-- ==============================================================================
-- SCHEMA OFICIAL SUPABASE (POSTGRESQL) - SISTEMA DE FECHAMENTO DE PONTO NACIONAL
-- ==============================================================================

-- 1. TABELA DE CONFIGURAÇÃO DA EMPRESA
CREATE TABLE IF NOT EXISTS empresa (
    id TEXT PRIMARY KEY DEFAULT 'empresa-principal',
    nome TEXT NOT NULL DEFAULT 'Nacional Indústria',
    cnpj TEXT DEFAULT '42190391000102',
    responsavel TEXT DEFAULT 'Marcelo Esteves',
    cidade TEXT DEFAULT 'Serra - ES',
    chave_pix_padrao TEXT DEFAULT '',
    atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Inserir dados padrão da Nacional Indústria se não existir
INSERT INTO empresa (id, nome, cnpj, responsavel, cidade)
VALUES ('empresa-principal', 'Nacional Indústria', '42190391000102', 'Marcelo Esteves', 'Serra - ES')
ON CONFLICT (id) DO NOTHING;

-- 2. TABELA DE FUNCIONÁRIOS
CREATE TABLE IF NOT EXISTS funcionarios (
    id TEXT PRIMARY KEY,
    nome TEXT NOT NULL,
    cargo TEXT NOT NULL,
    tipo_remuneracao TEXT DEFAULT 'diaria',
    valor_diaria NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    valor_sabado NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    carga_horaria_padrao INTEGER DEFAULT 8,
    percentual_extra NUMERIC(5,2) DEFAULT 50.00,
    percentual_extra_semana NUMERIC(5,2) DEFAULT 50.00,
    percentual_extra_fim_semana NUMERIC(5,2) DEFAULT 50.00,
    pix TEXT DEFAULT '',
    ativo BOOLEAN DEFAULT true,
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Garantir colunas de percentual diferenciado caso a tabela já exista
ALTER TABLE funcionarios ADD COLUMN IF NOT EXISTS percentual_extra_semana NUMERIC(5,2) DEFAULT 50.00;
ALTER TABLE funcionarios ADD COLUMN IF NOT EXISTS percentual_extra_fim_semana NUMERIC(5,2) DEFAULT 50.00;

-- 3. TABELA DE FECHAMENTOS SEMANAIS
CREATE TABLE IF NOT EXISTS fechamentos (
    week_id TEXT PRIMARY KEY, -- Ex: 2026-W47
    data_inicio DATE NOT NULL,
    data_fim DATE NOT NULL,
    total_pago NUMERIC(12,2) DEFAULT 0.00,
    total_funcionarios INTEGER DEFAULT 0,
    pontos_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. ÍNDICES PARA BUSCA RÁPIDA
CREATE INDEX IF NOT EXISTS idx_funcionarios_ativo ON funcionarios(ativo);
CREATE INDEX IF NOT EXISTS idx_fechamentos_data_inicio ON fechamentos(data_inicio DESC);

-- 5. POLÍTICAS DE ACESSO (Permitir leitura e escrita via API)
ALTER TABLE empresa ENABLE ROW LEVEL SECURITY;
ALTER TABLE funcionarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE fechamentos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Acesso Total Empresa" ON empresa;
DROP POLICY IF EXISTS "Acesso Total Funcionarios" ON funcionarios;
DROP POLICY IF EXISTS "Acesso Total Fechamentos" ON fechamentos;

CREATE POLICY "Acesso Total Empresa" ON empresa FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Acesso Total Funcionarios" ON funcionarios FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Acesso Total Fechamentos" ON fechamentos FOR ALL USING (true) WITH CHECK (true);

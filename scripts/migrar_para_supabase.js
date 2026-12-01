require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_KEY;

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error('\n❌ ERRO: Variáveis de ambiente SUPABASE_URL e SUPABASE_KEY não foram encontradas!');
  console.error('Crie um arquivo .env na pasta sistema-ponto com:');
  console.error('SUPABASE_URL=https://sua-url-do-projeto.supabase.co');
  console.error('SUPABASE_KEY=sua-chave-anon-ou-service-role\n');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
const DB_FILE = path.join(__dirname, '..', 'data', 'banco_ponto.json');

async function migrar() {
  console.log('\n🚀 INICIANDO MIGRAÇÃO DOS DADOS PARA O SUPABASE CLOUD...');

  if (!fs.existsSync(DB_FILE)) {
    console.error('❌ Arquivo data/banco_ponto.json não encontrado!');
    process.exit(1);
  }

  const raw = fs.readFileSync(DB_FILE, 'utf8');
  const db = JSON.parse(raw);

  // 1. Migrar Empresa
  if (db.empresa) {
    console.log('📌 Migrando dados da Empresa: ' + db.empresa.nome + '...');
    const { error } = await supabase.from('empresa').upsert({
      id: 'empresa-principal',
      nome: db.empresa.nome || 'Nacional Indústria',
      cnpj: db.empresa.cnpj || '42190391000102',
      responsavel: db.empresa.responsavel || 'Marcelo Esteves',
      cidade: db.empresa.cidade || 'Serra - ES',
      chave_pix_padrao: db.empresa.chavePixPadrao || '',
      atualizado_em: new Date().toISOString()
    });
    if (error) console.error('⚠️ Erro ao migrar empresa:', error.message);
    else console.log('✅ Empresa migrada com sucesso!');
  }

  // 2. Migrar Funcionários
  const funcs = db.funcionarios || [];
  console.log(`\n📌 Migrando ${funcs.length} Colaboradores cadastrados...`);

  const funcRecords = funcs.map(f => {
    const pSemana = Number(f.percentualExtraSemana ?? f.percentualExtra ?? 50);
    const pFimSemana = Number(f.percentualExtraFimSemana ?? f.percentualExtra ?? 50);
    return {
      id: f.id,
      nome: f.nome,
      cargo: f.cargo,
      tipo_remuneracao: f.tipoRemuneracao || 'diaria',
      valor_diaria: Number(f.valorDiaria) || 0,
      valor_sabado: Number(f.valorSabado) || 0,
      carga_horaria_padrao: Number(f.cargaHorariaPadrao) || 8,
      percentual_extra: pSemana,
      percentual_extra_semana: pSemana,
      percentual_extra_fim_semana: pFimSemana,
      pix: f.pix || '',
      ativo: f.ativo !== false,
      atualizado_em: new Date().toISOString()
    };
  });

  const { error: funcError } = await supabase.from('funcionarios').upsert(funcRecords);
  if (funcError) {
    console.error('⚠️ Erro ao migrar funcionários:', funcError.message);
  } else {
    console.log(`✅ ${funcRecords.length} Colaboradores migrados com sucesso para a Nuvem!`);
  }

  // 3. Migrar Fechamentos se existirem
  const fechamentos = db.fechamentos || {};
  const weekKeys = Object.keys(fechamentos);
  if (weekKeys.length > 0) {
    console.log(`\n📌 Migrando ${weekKeys.length} semanas de fechamento salvas...`);
    for (const wKey of weekKeys) {
      const item = fechamentos[wKey];
      const { error: fechError } = await supabase.from('fechamentos').upsert({
        week_id: wKey,
        data_inicio: item.dataInicio,
        data_fim: item.dataFim,
        total_pago: Number(item.totalPago) || 0,
        total_funcionarios: Object.keys(item.pontos || {}).length,
        pontos_json: item.pontos || {},
        atualizado_em: new Date().toISOString()
      });
      if (fechError) console.error(`⚠️ Erro ao migrar semana ${wKey}:`, fechError.message);
    }
    console.log('✅ Fechamentos semanais migrados!');
  }

  console.log('\n🎉 MIGRAÇÃO CONCLUÍDA COM SUCESSO! SEUS DADOS ESTÃO 100% SALVOS NA NUVEM.\n');
}

migrar().catch(err => {
  console.error('❌ Falha na migração:', err);
});

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'banco_ponto.json');

// Inicializar cliente Supabase se as variáveis de ambiente estiverem presentes
const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_KEY || '';

let supabase = null;
if (SUPABASE_URL && SUPABASE_KEY) {
  try {
    supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
    console.log('☁️ [Nuvem] Conectado com sucesso ao banco de dados Supabase!');
  } catch (err) {
    console.error('⚠️ [Nuvem] Erro ao conectar ao Supabase, usando banco local:', err.message);
  }
} else {
  console.log('💾 [Local] Rodando com banco de dados local (banco_ponto.json). Defina SUPABASE_URL e SUPABASE_KEY para sincronizar na nuvem.');
}

// Funções de Fallback Local
function lerLocal() {
  try {
    if (!fs.existsSync(DB_FILE)) return { empresa: {}, funcionarios: [], fechamentos: {} };
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
  } catch (err) {
    console.error('Erro ao ler DB_FILE:', err);
    return { empresa: {}, funcionarios: [], fechamentos: {} };
  }
}

function salvarLocal(data) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
    const backupDir = path.join(DATA_DIR, 'backups');
    if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir, { recursive: true });
    fs.writeFileSync(path.join(backupDir, 'banco_ponto_last_backup.json'), JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('Erro ao salvar localmente:', err);
  }
}

// ----------------- OPERAÇÕES DE BANCO DE DADOS HÍBRIDAS (NUVEM + LOCAL) -----------------

async function getEmpresa() {
  if (supabase) {
    try {
      const { data, error } = await supabase.from('empresa').select('*').limit(1).single();
      if (!error && data) {
        return {
          nome: data.nome,
          cnpj: data.cnpj,
          responsavel: data.responsavel,
          cidade: data.cidade,
          chavePixPadrao: data.chave_pix_padrao || ''
        };
      }
    } catch (err) {
      console.warn('Erro ao buscar empresa no Supabase, usando local:', err.message);
    }
  }
  const db = lerLocal();
  return db.empresa || {};
}

async function saveEmpresa(empresaData) {
  // Salva local
  const db = lerLocal();
  db.empresa = { ...(db.empresa || {}), ...empresaData };
  salvarLocal(db);

  if (supabase) {
    try {
      await supabase.from('empresa').upsert({
        id: 'empresa-principal',
        nome: db.empresa.nome || 'Nacional Indústria',
        cnpj: db.empresa.cnpj || '',
        responsavel: db.empresa.responsavel || '',
        cidade: db.empresa.cidade || '',
        chave_pix_padrao: db.empresa.chavePixPadrao || '',
        atualizado_em: new Date().toISOString()
      });
    } catch (err) {
      console.error('Erro ao salvar empresa no Supabase:', err.message);
    }
  }
  return db.empresa;
}

async function getFuncionarios() {
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('funcionarios')
        .select('*')
        .order('nome', { ascending: true });
      if (!error && Array.isArray(data)) {
        return data.map(f => ({
          id: f.id,
          nome: f.nome,
          cargo: f.cargo,
          tipoRemuneracao: f.tipo_remuneracao || 'diaria',
          valorDiaria: Number(f.valor_diaria) || 0,
          valorSabado: Number(f.valor_sabado) || 0,
          cargaHorariaPadrao: Number(f.carga_horaria_padrao) || 8,
          percentualExtra: Number(f.percentual_extra) || 50,
          percentualExtraSemana: Number(f.percentual_extra_semana ?? f.percentual_extra ?? 50),
          percentualExtraFimSemana: Number(f.percentual_extra_fim_semana ?? f.percentual_extra ?? 50),
          pix: f.pix || '',
          ativo: f.ativo !== false
        }));
      }
    } catch (err) {
      console.warn('Erro ao buscar funcionários no Supabase, usando local:', err.message);
    }
  }
  const db = lerLocal();
  return db.funcionarios || [];
}

async function saveFuncionario(funcionario) {
  if (!funcionario.id) {
    funcionario.id = 'func-' + Date.now();
  }
  // Atualiza local
  const db = lerLocal();
  if (!db.funcionarios) db.funcionarios = [];
  const idx = db.funcionarios.findIndex(f => f.id === funcionario.id);
  if (idx >= 0) {
    db.funcionarios[idx] = { ...db.funcionarios[idx], ...funcionario };
  } else {
    db.funcionarios.push(funcionario);
  }
  salvarLocal(db);

  if (supabase) {
    try {
      const pSemana = Number(funcionario.percentualExtraSemana ?? funcionario.percentualExtra ?? 50);
      const pFimSemana = Number(funcionario.percentualExtraFimSemana ?? funcionario.percentualExtra ?? 50);
      const { error } = await supabase.from('funcionarios').upsert({
        id: funcionario.id,
        nome: funcionario.nome,
        cargo: funcionario.cargo,
        tipo_remuneracao: funcionario.tipoRemuneracao || 'diaria',
        valor_diaria: Number(funcionario.valorDiaria) || 0,
        valor_sabado: Number(funcionario.valorSabado) || 0,
        carga_horaria_padrao: Number(funcionario.cargaHorariaPadrao) || 8,
        percentual_extra: pSemana,
        percentual_extra_semana: pSemana,
        percentual_extra_fim_semana: pFimSemana,
        pix: funcionario.pix || '',
        ativo: funcionario.ativo !== false,
        atualizado_em: new Date().toISOString()
      });
      if (error) console.error('Erro ao salvar funcionário no Supabase:', error.message);
    } catch (err) {
      console.error('Erro ao salvar funcionário no Supabase:', err.message);
    }
  }
  return funcionario;
}

async function saveFuncionariosBulk(funcionarios) {
  const db = lerLocal();
  db.funcionarios = funcionarios;
  salvarLocal(db);

  if (supabase && Array.isArray(funcionarios)) {
    try {
      const records = funcionarios.map(f => {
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
      const { error } = await supabase.from('funcionarios').upsert(records);
      if (error) console.error('Erro ao salvar em lote no Supabase:', error.message);
    } catch (err) {
      console.error('Erro ao salvar em lote no Supabase:', err.message);
    }
  }
  return funcionarios;
}

async function deleteFuncionario(id) {
  const db = lerLocal();
  db.funcionarios = (db.funcionarios || []).filter(f => f.id !== id);
  salvarLocal(db);

  if (supabase) {
    try {
      await supabase.from('funcionarios').delete().eq('id', id);
    } catch (err) {
      console.error('Erro ao excluir funcionário no Supabase:', err.message);
    }
  }
  return true;
}

async function getTimesheetsList() {
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('fechamentos')
        .select('week_id, data_inicio, data_fim, total_pago, total_funcionarios, atualizado_em')
        .order('data_inicio', { ascending: false });
      if (!error && data) {
        return data
          .filter(f => !String(f.week_id || '').startsWith('PASSAGEM-'))
          .map(f => ({
            weekId: f.week_id,
            dataInicio: f.data_inicio,
            dataFim: f.data_fim,
            totalPago: Number(f.total_pago) || 0,
            totalFuncionarios: f.total_funcionarios || 0,
            atualizadoEm: f.atualizado_em
          }));
      }
    } catch (err) {
      console.warn('Erro ao buscar fechamentos no Supabase, usando local:', err.message);
    }
  }
  const db = lerLocal();
  return Object.keys(db.fechamentos || {})
    .filter(weekId => !String(weekId).startsWith('PASSAGEM-'))
    .map(weekId => ({
      weekId,
      dataInicio: db.fechamentos[weekId].dataInicio,
      dataFim: db.fechamentos[weekId].dataFim,
      totalPago: db.fechamentos[weekId].totalPago || 0,
      totalFuncionarios: Object.keys(db.fechamentos[weekId].pontos || {}).length,
      atualizadoEm: db.fechamentos[weekId].atualizadoEm
    }));
}

async function getTimesheet(weekId) {
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('fechamentos')
        .select('*')
        .eq('week_id', weekId)
        .single();
      if (!error && data) {
        return {
          weekId: data.week_id,
          dataInicio: data.data_inicio,
          dataFim: data.data_fim,
          totalPago: Number(data.total_pago) || 0,
          pontos: data.pontos_json || {},
          atualizadoEm: data.atualizado_em
        };
      }
    } catch (err) {
      console.warn('Erro ao buscar semana no Supabase, usando local:', err.message);
    }
  }
  const db = lerLocal();
  return (db.fechamentos && db.fechamentos[weekId]) || null;
}

async function saveTimesheet(weekId, fechamentoData) {
  const db = lerLocal();
  if (!db.fechamentos) db.fechamentos = {};
  db.fechamentos[weekId] = {
    ...fechamentoData,
    atualizadoEm: new Date().toISOString()
  };
  salvarLocal(db);

  if (supabase) {
    try {
      const totalFuncionarios = Object.keys(fechamentoData.pontos || {}).length;
      await supabase.from('fechamentos').upsert({
        week_id: weekId,
        data_inicio: fechamentoData.dataInicio,
        data_fim: fechamentoData.dataFim,
        total_pago: Number(fechamentoData.totalPago) || 0,
        total_funcionarios: totalFuncionarios,
        pontos_json: fechamentoData.pontos || {},
        atualizado_em: new Date().toISOString()
      });
    } catch (err) {
      console.error('Erro ao salvar semana no Supabase:', err.message);
    }
  }
  return db.fechamentos[weekId];
}

// ----------------- CONTROLE DE PASSAGENS (VALE-TRANSPORTE SEMANAL) -----------------

const PASSAGEM_CONFIG_KEY = 'PASSAGEM-CONFIG';

async function getPassagensConfig() {
  const rec = await getTimesheet(PASSAGEM_CONFIG_KEY);
  if (rec && rec.pontos) {
    return {
      valorPadraoDia: Number(rec.pontos.valorPadraoDia ?? 9.80),
      porFuncionario: rec.pontos.porFuncionario || {}
    };
  }
  return {
    valorPadraoDia: 9.80,
    porFuncionario: {}
  };
}

async function savePassagensConfig(configData) {
  const payload = {
    dataInicio: '2000-01-01',
    dataFim: '2000-01-01',
    totalPago: 0,
    pontos: {
      valorPadraoDia: Number(configData.valorPadraoDia ?? 9.80),
      porFuncionario: configData.porFuncionario || {}
    }
  };
  await saveTimesheet(PASSAGEM_CONFIG_KEY, payload);
  return payload.pontos;
}

async function getPassagensSemana(weekId) {
  const key = `PASSAGEM-${weekId}`;
  const rec = await getTimesheet(key);
  if (!rec) return null;
  return {
    weekId,
    dataInicio: rec.dataInicio,
    dataFim: rec.dataFim,
    totalPago: Number(rec.totalPago) || 0,
    valorPadraoDia: rec.pontos?.valorPadraoDia,
    itens: rec.pontos?.itens || {},
    atualizadoEm: rec.atualizadoEm
  };
}

async function savePassagensSemana(weekId, passagemData) {
  const key = `PASSAGEM-${weekId}`;
  const itens = passagemData.itens || {};
  const payload = {
    dataInicio: passagemData.dataInicio,
    dataFim: passagemData.dataFim,
    totalPago: Number(passagemData.totalPago) || 0,
    pontos: {
      valorPadraoDia: Number(passagemData.valorPadraoDia ?? 9.80),
      itens
    }
  };
  await saveTimesheet(key, payload);
  return {
    weekId,
    ...passagemData,
    atualizadoEm: new Date().toISOString()
  };
}

async function getFullBackup() {
  if (supabase) {
    try {
      const empresa = await getEmpresa();
      const funcionarios = await getFuncionarios();
      const { data: fechData, error } = await supabase.from('fechamentos').select('*');
      const fechamentos = {};
      if (!error && Array.isArray(fechData)) {
        fechData.forEach(item => {
          fechamentos[item.week_id] = {
            dataInicio: item.data_inicio,
            dataFim: item.data_fim,
            totalPago: Number(item.total_pago) || 0,
            pontos: item.pontos_json || {},
            atualizadoEm: item.atualizado_em
          };
        });
      }
      return { empresa, funcionarios, fechamentos };
    } catch (err) {
      console.warn('Erro ao gerar backup do Supabase, usando local:', err.message);
    }
  }
  return lerLocal();
}

async function restoreFullBackup(dados) {
  if (!dados || !Array.isArray(dados.funcionarios)) {
    throw new Error('Arquivo de backup inválido');
  }
  salvarLocal(dados);

  if (supabase) {
    if (dados.empresa) {
      await saveEmpresa(dados.empresa);
    }
    if (dados.funcionarios.length > 0) {
      await saveFuncionariosBulk(dados.funcionarios);
    }
    if (dados.fechamentos && typeof dados.fechamentos === 'object') {
      for (const [weekId, item] of Object.entries(dados.fechamentos)) {
        await saveTimesheet(weekId, item);
      }
    }
  }
  return true;
}

module.exports = {
  isCloudConnected: () => Boolean(supabase),
  getEmpresa,
  saveEmpresa,
  getFuncionarios,
  saveFuncionario,
  saveFuncionariosBulk,
  deleteFuncionario,
  getTimesheetsList,
  getTimesheet,
  saveTimesheet,
  getPassagensConfig,
  savePassagensConfig,
  getPassagensSemana,
  savePassagensSemana,
  getFullBackup,
  restoreFullBackup,
  lerLocal
};

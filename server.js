const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const database = require('./database');

const app = express();
const PORT = process.env.PORT || 3001;
const DATA_DIR = path.join(__dirname, 'data');

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Garantir que a pasta data exista
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DEFAULT_EMPRESA = {
  nome: 'Nacional Indústria',
  cnpj: '00.000.000/0001-00',
  responsavel: 'Administração',
  cidade: 'Serra - ES',
  chavePixPadrao: ''
};

// ----------------- ROTAS DA API -----------------

// Healthcheck para Render.com / Uptime monitors
app.get('/api/health', (req, res) => {
  res.status(200).json({ ok: true, cloud: database.isCloudConnected() });
});

// Status de Conexão (Nuvem ou Local)
app.get('/api/status', (req, res) => {
  res.json({
    status: 'online',
    cloud: database.isCloudConnected(),
    timestamp: new Date().toISOString()
  });
});

// Obter Configurações
app.get('/api/config', async (req, res) => {
  try {
    const empresa = await database.getEmpresa();
    res.json(empresa && Object.keys(empresa).length > 0 ? empresa : DEFAULT_EMPRESA);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Atualizar Configurações
app.post('/api/config', async (req, res) => {
  try {
    const empresa = await database.saveEmpresa(req.body);
    res.json({ success: true, empresa });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Listar Funcionários
app.get('/api/employees', async (req, res) => {
  try {
    const funcionarios = await database.getFuncionarios();
    res.json(funcionarios || []);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Salvar / Atualizar Funcionário
app.post('/api/employees', async (req, res) => {
  try {
    const funcionario = await database.saveFuncionario(req.body);
    res.json({ success: true, funcionario });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Salvar funcionários em lote
app.post('/api/employees/bulk', async (req, res) => {
  try {
    const { funcionarios } = req.body;
    if (Array.isArray(funcionarios)) {
      const saved = await database.saveFuncionariosBulk(funcionarios);
      return res.json({ success: true, count: saved.length });
    }
    res.status(400).json({ error: 'Formato inválido' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Excluir Funcionário
app.delete('/api/employees/:id', async (req, res) => {
  try {
    await database.deleteFuncionario(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Listar Semanas Fechadas
app.get('/api/timesheets', async (req, res) => {
  try {
    const lista = await database.getTimesheetsList();
    res.json(lista);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Obter dados de fechamento de uma semana
app.get('/api/timesheets/:weekId', async (req, res) => {
  try {
    const weekId = req.params.weekId;
    const fechamento = await database.getTimesheet(weekId);
    res.json({ weekId, fechamento });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Salvar fechamento de uma semana
app.post('/api/timesheets/:weekId', async (req, res) => {
  try {
    const weekId = req.params.weekId;
    await database.saveTimesheet(weekId, req.body);
    res.json({ success: true, weekId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ----------------- ROTAS DE PASSAGENS (VALE-TRANSPORTE) -----------------

// Obter configuração padrão de passagens (valor padrão + personalizado por colaborador)
app.get('/api/passagens-config', async (req, res) => {
  try {
    const config = await database.getPassagensConfig();
    res.json(config);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Salvar configuração padrão de passagens
app.post('/api/passagens-config', async (req, res) => {
  try {
    const config = await database.savePassagensConfig(req.body);
    res.json({ success: true, config });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Obter planilha de passagens de uma semana
app.get('/api/passagens/:weekId', async (req, res) => {
  try {
    const weekId = req.params.weekId;
    const passagem = await database.getPassagensSemana(weekId);
    res.json({ weekId, passagem });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Salvar planilha de passagens de uma semana
app.post('/api/passagens/:weekId', async (req, res) => {
  try {
    const weekId = req.params.weekId;
    const saved = await database.savePassagensSemana(weekId, req.body);
    res.json({ success: true, weekId, passagem: saved });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Backup total (compatível com Nuvem Supabase e Local)
app.get('/api/backup', async (req, res) => {
  try {
    const db = await database.getFullBackup();
    res.setHeader('Content-disposition', `attachment; filename=backup_ponto_${Date.now()}.json`);
    res.setHeader('Content-type', 'application/json');
    res.send(JSON.stringify(db, null, 2));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Restaurar backup (grava no Supabase e Local)
app.post('/api/restore', async (req, res) => {
  try {
    const dados = req.body;
    if (dados && Array.isArray(dados.funcionarios)) {
      await database.restoreFullBackup(dados);
      return res.json({ success: true });
    }
    res.status(400).json({ error: 'Arquivo de backup inválido' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Se houver pasta dist (build do React), servir estáticos
const distPath = path.join(__dirname, 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.use((req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[Servidor de Ponto & Folha Semanal] Rodando com sucesso na porta ${PORT}`);
});

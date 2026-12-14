import React, { useState, useEffect, useCallback } from 'react';
import Navbar from './components/Navbar';
import FechamentoSemanaView from './components/FechamentoSemanaView';
import FolhaGeralView from './components/FolhaGeralView';
import ReciboIndividualView from './components/ReciboIndividualView';
import FuncionariosView from './components/FuncionariosView';
import ConfiguracoesView from './components/ConfiguracoesView';
import PassagensView from './components/PassagensView';
import { getDiasDaSemana, getWeekId } from './utils/calculator';

export default function App() {
  const [activeTab, setActiveTab] = useState('fechamento');
  const [empresa, setEmpresa] = useState({
    nome: 'Construtora & Serviços Gerais',
    cnpj: '12.345.678/0001-90',
    responsavel: 'Administração / Mestre de Obras',
    chavePixPadrao: ''
  });
  const [funcionarios, setFuncionarios] = useState([]);
  const [currentWeekOffset, setCurrentWeekOffset] = useState(0);
  const [weekInfo, setWeekInfo] = useState(() => {
    const hoje = new Date();
    return {
      weekId: getWeekId(hoje),
      dias: getDiasDaSemana(hoje)
    };
  });
  const [pontosSemana, setPontosSemana] = useState({});
  const [passagensConfig, setPassagensConfig] = useState({ valorPadraoDia: 9.8, porFuncionario: {} });
  const [passagensSemana, setPassagensSemana] = useState({});
  const [statusSalvo, setStatusSalvo] = useState(true);
  const [carregando, setCarregando] = useState(false);
  const [funcionarioSelecionadoId, setFuncionarioSelecionadoId] = useState(null);
  const [cloudStatus, setCloudStatus] = useState({ cloud: false, checked: false });

  // Verificar status de conexão da nuvem
  useEffect(() => {
    fetch('/api/status')
      .then(res => res.json())
      .then(data => setCloudStatus({ cloud: Boolean(data.cloud), checked: true }))
      .catch(() => setCloudStatus({ cloud: false, checked: true }));
  }, []);

  // Calcular dias e ID da semana baseado no offset
  const mudarSemana = (delta) => {
    const novoOffset = delta === 0 ? 0 : currentWeekOffset + delta;
    setCurrentWeekOffset(novoOffset);

    const ref = new Date();
    ref.setDate(ref.getDate() + (novoOffset * 7));
    setWeekInfo({
      weekId: getWeekId(ref),
      dias: getDiasDaSemana(ref)
    });
  };

  // Carregar dados iniciais (empresa e funcionários)
  useEffect(() => {
    fetch('/api/config')
      .then(res => res.json())
      .then(data => setEmpresa(data))
      .catch(err => console.error("Erro ao carregar empresa:", err));

    fetch('/api/employees')
      .then(res => res.json())
      .then(data => {
        setFuncionarios(data);
        if (data.length > 0 && !funcionarioSelecionadoId) {
          setFuncionarioSelecionadoId(data[0].id);
        }
      })
      .catch(err => console.error("Erro ao carregar funcionários:", err));

    fetch('/api/passagens-config')
      .then(res => res.json())
      .then(data => {
        if (data && data.valorPadraoDia !== undefined) {
          setPassagensConfig(data);
        }
      })
      .catch(err => console.error("Erro ao carregar configuração de passagens:", err));
  }, []);

  // Carregar fechamento e passagens da semana sempre que weekInfo.weekId mudar
  useEffect(() => {
    if (!weekInfo.weekId) return;
    setCarregando(true);
    Promise.all([
      fetch(`/api/timesheets/${weekInfo.weekId}`).then(res => res.json()),
      fetch(`/api/passagens/${weekInfo.weekId}`).then(res => res.json())
    ])
      .then(([tsData, passData]) => {
        if (tsData.fechamento && tsData.fechamento.pontos) {
          setPontosSemana(tsData.fechamento.pontos);
        } else {
          setPontosSemana({});
        }
        if (passData.passagem && passData.passagem.itens) {
          setPassagensSemana(passData.passagem.itens);
        } else {
          setPassagensSemana({});
        }
        setStatusSalvo(true);
        setCarregando(false);
      })
      .catch(err => {
        console.error("Erro ao carregar semana:", err);
        setCarregando(false);
      });
  }, [weekInfo.weekId]);

  // Salvar Fechamento da Semana no backend
  const salvarSemana = useCallback(async () => {
    setCarregando(true);
    try {
      const res = await fetch(`/api/timesheets/${weekInfo.weekId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dataInicio: weekInfo.dias[0].dataIso,
          dataFim: weekInfo.dias[6]?.dataIso || weekInfo.dias[weekInfo.dias.length - 1].dataIso,
          pontos: pontosSemana
        })
      });
      if (res.ok) {
        setStatusSalvo(true);
      } else {
        alert("Erro ao salvar semana.");
      }
    } catch (err) {
      alert("Erro na conexão ao salvar semana.");
    } finally {
      setCarregando(false);
    }
  }, [weekInfo, pontosSemana]);

  // Salvar Controle de Passagens da Semana + Preferências por Colaborador
  const salvarPassagens = useCallback(async (dadosSemana, dadosConfig) => {
    setCarregando(true);
    try {
      const [resSemana, resConfig] = await Promise.all([
        fetch(`/api/passagens/${weekInfo.weekId}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(dadosSemana)
        }),
        fetch('/api/passagens-config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(dadosConfig)
        })
      ]);
      if (resSemana.ok && resConfig.ok) {
        setPassagensConfig(dadosConfig);
        setPassagensSemana(dadosSemana.itens || {});
        setStatusSalvo(true);
      } else {
        alert("Erro ao salvar passagens da semana.");
      }
    } catch (err) {
      alert("Erro na conexão ao salvar passagens.");
    } finally {
      setCarregando(false);
    }
  }, [weekInfo]);

  // Salvar / atualizar colaborador
  const salvarFuncionario = async (func) => {
    try {
      const res = await fetch('/api/employees', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(func)
      });
      const data = await res.json();
      if (data.success) {
        setFuncionarios(prev => {
          const index = prev.findIndex(f => f.id === data.funcionario.id);
          if (index >= 0) {
            const copia = [...prev];
            copia[index] = data.funcionario;
            return copia;
          }
          return [...prev, data.funcionario];
        });
      }
    } catch (err) {
      alert("Erro ao salvar funcionário.");
    }
  };

  // Excluir colaborador
  const excluirFuncionario = async (id) => {
    try {
      const res = await fetch(`/api/employees/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setFuncionarios(prev => prev.filter(f => f.id !== id));
      }
    } catch (err) {
      alert("Erro ao excluir colaborador.");
    }
  };

  // Salvar dados da empresa
  const salvarConfiguracaoEmpresa = async (novosDados) => {
    try {
      const res = await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(novosDados)
      });
      const data = await res.json();
      if (data.success) {
        setEmpresa(data.empresa);
      }
    } catch (err) {
      alert("Erro ao salvar dados da empresa.");
    }
  };

  // Abrir recibo de um funcionário específico
  const abrirReciboIndividual = (funcId) => {
    setFuncionarioSelecionadoId(funcId);
    setActiveTab('recibos');
  };

  const abrirFolhaGeral = () => {
    setActiveTab('folha');
  };

  // Atalho de teclado Ctrl+S para salvar (apenas na aba fechamento; Passagens tem o seu próprio)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's' && activeTab === 'fechamento') {
        e.preventDefault();
        salvarSemana();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [salvarSemana, activeTab]);

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans">
      <Navbar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        empresa={empresa} 
        statusSalvo={statusSalvo}
        cloudStatus={cloudStatus}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        {activeTab === 'fechamento' && (
          <FechamentoSemanaView
            weekInfo={weekInfo}
            mudarSemana={mudarSemana}
            funcionarios={funcionarios}
            pontosSemana={pontosSemana}
            setPontosSemana={(val) => {
              setStatusSalvo(false);
              setPontosSemana(val);
            }}
            salvarSemana={salvarSemana}
            carregando={carregando}
            abrirReciboIndividual={abrirReciboIndividual}
            abrirFolhaGeral={abrirFolhaGeral}
            salvarFuncionario={salvarFuncionario}
          />
        )}

        {activeTab === 'passagens' && (
          <PassagensView
            empresa={empresa}
            weekInfo={weekInfo}
            mudarSemana={mudarSemana}
            funcionarios={funcionarios}
            pontosSemana={pontosSemana}
            passagensConfig={passagensConfig}
            passagensSemana={passagensSemana}
            setPassagensSemana={(val) => {
              setStatusSalvo(false);
              setPassagensSemana(val);
            }}
            setPassagensConfig={(val) => {
              setStatusSalvo(false);
              setPassagensConfig(val);
            }}
            salvarPassagens={salvarPassagens}
            carregando={carregando}
          />
        )}

        {activeTab === 'folha' && (
          <FolhaGeralView
            empresa={empresa}
            weekInfo={weekInfo}
            funcionarios={funcionarios}
            pontosSemana={pontosSemana}
            voltarParaFechamento={() => setActiveTab('fechamento')}
          />
        )}

        {activeTab === 'recibos' && (
          <ReciboIndividualView
            empresa={empresa}
            weekInfo={weekInfo}
            funcionarios={funcionarios}
            pontosSemana={pontosSemana}
            funcionarioSelecionadoId={funcionarioSelecionadoId}
            setFuncionarioSelecionadoId={setFuncionarioSelecionadoId}
            voltarParaFechamento={() => setActiveTab('fechamento')}
          />
        )}

        {activeTab === 'funcionarios' && (
          <FuncionariosView
            funcionarios={funcionarios}
            salvarFuncionario={salvarFuncionario}
            excluirFuncionario={excluirFuncionario}
          />
        )}

        {activeTab === 'configuracoes' && (
          <ConfiguracoesView
            empresa={empresa}
            salvarConfiguracaoEmpresa={salvarConfiguracaoEmpresa}
            cloudStatus={cloudStatus}
          />
        )}
      </main>

      {/* Rodapé informativo */}
      <footer className="no-print bg-slate-900 text-slate-400 text-xs py-4 border-t border-slate-800 text-center">
        <p>Sistema Automatizado de Ponto & Folha Semanal • Pronto para +30 Colaboradores • Diárias Diferenciadas & Horas Extras (50%, 70%, 100%)</p>
      </footer>
    </div>
  );
}

import React, { useState, useEffect, useCallback } from 'react';
import Navbar from './components/Navbar';
import FechamentoSemanaView from './components/FechamentoSemanaView';
import FolhaGeralView from './components/FolhaGeralView';
import ReciboIndividualView from './components/ReciboIndividualView';
import FuncionariosView from './components/FuncionariosView';
import ConfiguracoesView from './components/ConfiguracoesView';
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
  }, []);

  // Carregar fechamento da semana sempre que weekInfo.weekId mudar
  useEffect(() => {
    if (!weekInfo.weekId) return;
    setCarregando(true);
    fetch(`/api/timesheets/${weekInfo.weekId}`)
      .then(res => res.json())
      .then(data => {
        if (data.fechamento && data.fechamento.pontos) {
          setPontosSemana(data.fechamento.pontos);
        } else {
          // Semana sem lançamento ainda
          setPontosSemana({});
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

  // Atalho de teclado Ctrl+S para salvar
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        salvarSemana();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [salvarSemana]);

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

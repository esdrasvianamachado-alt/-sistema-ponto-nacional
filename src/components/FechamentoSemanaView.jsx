import React, { useState } from 'react';
import SmartTimeInput from './SmartTimeInput';
import { 
  DIAS_SEMANA, 
  HORARIO_PADRAO_EMPRESA,
  formatarMoeda, 
  calcularPontoFuncionario, 
  calcularJornadaDia,
  calcularDiariaAjustada,
  formatarMinutos 
} from '../utils/calculator';
import { 
  Calendar, 
  Clock, 
  DollarSign, 
  Users, 
  Save, 
  FileSpreadsheet, 
  Zap, 
  Search, 
  FileText, 
  ChevronLeft, 
  ChevronRight, 
  TrendingUp, 
  AlertCircle, 
  Copy, 
  Trash2, 
  MapPin, 
  Sparkles, 
  X
} from 'lucide-react';
import * as XLSX from 'xlsx';

export default function FechamentoSemanaView({
  weekInfo,
  mudarSemana,
  funcionarios,
  pontosSemana,
  setPontosSemana,
  salvarSemana,
  carregando,
  abrirReciboIndividual,
  abrirFolhaGeral,
  salvarFuncionario
}) {
  const [busca, setBusca] = useState('');
  const [filtroCargo, setFiltroCargo] = useState('todos');

  // Modal de Edição Rápida de Porcentagens de Hora Extra
  const [modalPercentualAberto, setModalPercentualAberto] = useState(false);
  const [funcEditandoPerc, setFuncEditandoPerc] = useState(null);
  const [editPercSemana, setEditPercSemana] = useState(50);
  const [editPercFimSemana, setEditPercFimSemana] = useState(50);

  const abrirEdicaoPorcentagens = (func) => {
    setFuncEditandoPerc(func);
    setEditPercSemana(Number(func.percentualExtraSemana) || Number(func.percentualExtra) || 50);
    setEditPercFimSemana(Number(func.percentualExtraFimSemana) || Number(func.percentualExtra) || 50);
    setModalPercentualAberto(true);
  };

  const salvarEdicaoPorcentagens = async (e) => {
    e.preventDefault();
    if (!funcEditandoPerc || !salvarFuncionario) return;

    const pSemana = parseFloat(editPercSemana) || 50;
    const pFimSemana = parseFloat(editPercFimSemana) || 50;
    const vDiaria = parseFloat(funcEditandoPerc.valorDiaria) || 0;
    const vSabado = calcularDiariaAjustada(vDiaria, pFimSemana);

    await salvarFuncionario({
      ...funcEditandoPerc,
      percentualExtraSemana: pSemana,
      percentualExtraFimSemana: pFimSemana,
      percentualExtra: pSemana,
      valorSabado: vSabado
    });

    setModalPercentualAberto(false);
  };

  // Modal de Preencher Padrão (Todos ou Escolher Selecionados)
  const [modalPadraoAberto, setModalPadraoAberto] = useState(false);
  const [padraoModo, setPadraoModo] = useState('todos'); // 'todos' | 'selecionar'
  const [selecionadosPadrao, setSelecionadosPadrao] = useState({});
  const [buscaPadraoModal, setBuscaPadraoModal] = useState('');

  // Modal de Horário Especial
  const [modalEspecialAberto, setModalEspecialAberto] = useState(false);
  const [especialConfig, setEspecialConfig] = useState({
    diaKey: 'sab',
    entrada: '07:00',
    saida: '16:00',
    descontoHoras: '0' // Sex, Sáb, Dom = sem desconto de 1h
  });

  const feriadosNaSemana = weekInfo.dias.filter(d => d.feriado);

  const funcionariosFiltrados = funcionarios.filter(func => {
    if (func.ativo === false) return false;
    const matchBusca = func.nome.toLowerCase().includes(busca.toLowerCase()) || 
                       func.cargo.toLowerCase().includes(busca.toLowerCase());
    const matchCargo = filtroCargo === 'todos' || func.cargo === filtroCargo;
    return matchBusca && matchCargo;
  });

  const cargosUnicos = Array.from(new Set(funcionarios.map(f => f.cargo))).filter(Boolean);

  // Atualizar entrada, saída ou desconto de um colaborador em um dia
  const handleHorarioChange = (funcId, diaKey, campo, valor) => {
    setPontosSemana(prev => {
      const funcAtual = prev[funcId] || { dias: {}, adicional: 0, descontoVale: 0 };
      const diasAtual = funcAtual.dias || {};
      const diaEspecifico = diasAtual[diaKey] || { entrada: '', saida: '', intervaloMinutos: '' };

      return {
        ...prev,
        [funcId]: {
          ...funcAtual,
          dias: {
            ...diasAtual,
            [diaKey]: {
              ...diaEspecifico,
              [campo]: valor === '1h' ? '' : valor
            }
          }
        }
      };
    });
  };

  // Atualizar valores financeiros (Vales ou Bônus)
  const handleFinanceiroChange = (funcId, campo, valor) => {
    const num = parseFloat(valor) || 0;
    setPontosSemana(prev => {
      const funcAtual = prev[funcId] || { dias: {}, adicional: 0, descontoVale: 0 };
      return {
        ...prev,
        [funcId]: {
          ...funcAtual,
          [campo]: num
        }
      };
    });
  };

  // Preenchimento do Horário Padrão Oficial:
  // Seg-Qui: 07:00 às 17:00 (1h almoço = 9h)
  // Sex: 07:00 às 16:00 (dia completo sem desconto de 1h)
  // Sábado e Domingo: em branco
  const aplicarHorarioPadraoFuncionario = (funcId) => {
    setPontosSemana(prev => {
      const atual = prev[funcId] || { dias: {}, adicional: 0, descontoVale: 0 };
      const novosDias = { ...(atual.dias || {}) };

      weekInfo.dias.forEach(d => {
        if (d.isSabado || d.isDomingo || d.feriado) {
          novosDias[d.key] = { entrada: '', saida: '', intervaloMinutos: '' };
          return;
        }

        const isSexta = d.key === 'sex';
        novosDias[d.key] = {
          entrada: '07:00',
          saida: isSexta ? '16:00' : '17:00',
          intervaloMinutos: '' // Vazio por padrão (sem desconto)
        };
      });

      return {
        ...prev,
        [funcId]: { ...atual, dias: novosDias }
      };
    });
  };

  // Abrir Modal de Preenchimento Padrão
  const abrirModalPadrao = () => {
    const mapa = {};
    funcionarios.forEach(f => {
      if (f.ativo !== false) mapa[f.id] = true;
    });
    setSelecionadosPadrao(mapa);
    setPadraoModo('todos');
    setBuscaPadraoModal('');
    setModalPadraoAberto(true);
  };

  const alternarSelecionadoPadrao = (funcId) => {
    setSelecionadosPadrao(prev => ({
      ...prev,
      [funcId]: !prev[funcId]
    }));
  };

  const marcarTodosPadrao = (marcar) => {
    const mapa = {};
    funcionarios.forEach(f => {
      if (f.ativo !== false) mapa[f.id] = marcar;
    });
    setSelecionadosPadrao(mapa);
  };

  // Preenchimento Padrão com opção para Todos ou Selecionados
  const aplicarHorarioPadraoComSelecao = () => {
    const idsAlvo = padraoModo === 'todos'
      ? funcionarios.filter(f => f.ativo !== false).map(f => f.id)
      : Object.keys(selecionadosPadrao).filter(id => selecionadosPadrao[id]);

    if (idsAlvo.length === 0) {
      alert("Nenhum colaborador foi selecionado para preenchimento.");
      return;
    }

    setPontosSemana(prev => {
      const novo = { ...prev };

      idsAlvo.forEach(funcId => {
        const atual = novo[funcId] || { dias: {}, adicional: 0, descontoVale: 0 };
        const novosDias = { ...(atual.dias || {}) };

        weekInfo.dias.forEach(d => {
          if (d.isSabado || d.isDomingo || d.feriado) {
            novosDias[d.key] = { entrada: '', saida: '', intervaloMinutos: '' };
            return;
          }

          const isSexta = d.key === 'sex';
          novosDias[d.key] = {
            entrada: '07:00',
            saida: isSexta ? '16:00' : '17:00',
            intervaloMinutos: '' // Vazio (sem desconto)
          };
        });

        novo[funcId] = { ...atual, dias: novosDias };
      });

      return novo;
    });

    setModalPadraoAberto(false);
  };

  // Aplicar Horário Especial em Massa (ex: Sábado 07:00 às 16:00 ou 13:00, Quarta 09:00 às 17:00)
  const aplicarHorarioEspecialMassa = () => {
    setPontosSemana(prev => {
      const novo = { ...prev };
      const diasAlvo = especialConfig.diaKey === 'todos' 
        ? ['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom']
        : [especialConfig.diaKey];

      funcionarios.forEach(func => {
        if (func.ativo === false) return;
        const atual = novo[func.id] || { dias: {}, adicional: 0, descontoVale: 0 };
        const novosDias = { ...(atual.dias || {}) };

        diasAlvo.forEach(dKey => {
          novosDias[dKey] = {
            entrada: especialConfig.entrada,
            saida: especialConfig.saida,
            intervaloMinutos: especialConfig.descontoHoras || ''
          };
        });

        novo[func.id] = { ...atual, dias: novosDias };
      });

      return novo;
    });

    setModalEspecialAberto(false);
  };

  // Abrir modal de horário especial rápido para um dia específico (clicando no cabeçalho do dia)
  const abrirEspecialParaDia = (diaKey) => {
    const isSexSabDom = diaKey === 'sex' || diaKey === 'sab' || diaKey === 'dom';
    setEspecialConfig({
      diaKey,
      entrada: '07:00',
      saida: isSexSabDom ? '16:00' : '17:00',
      descontoHoras: ''
    });
    setModalEspecialAberto(true);
  };

  // Copiar o horário de Segunda para Terça a Quinta e Sexta
  const copiarSegundaParaSemana = (funcId) => {
    const funcAtual = pontosSemana[funcId] || { dias: {} };
    const seg = (funcAtual.dias && funcAtual.dias.seg) || { entrada: '07:00', saida: '17:00', intervaloMinutos: '' };
    const entrada = seg.entrada || '07:00';
    const saida = seg.saida || '17:00';
    const desc = seg.intervaloMinutos || '';

    setPontosSemana(prev => {
      const atual = prev[funcId] || { dias: {}, adicional: 0, descontoVale: 0 };
      const novosDias = { ...(atual.dias || {}) };

      ['seg', 'ter', 'qua', 'qui'].forEach(d => {
        novosDias[d] = { entrada, saida, intervaloMinutos: desc };
      });
      // Sexta: 07:00 às 16:00
      novosDias['sex'] = { entrada, saida: saida === '17:00' ? '16:00' : saida, intervaloMinutos: desc };

      return {
        ...prev,
        [funcId]: { ...atual, dias: novosDias }
      };
    });
  };

  // Limpar semana do colaborador
  const limparColaborador = (funcId) => {
    setPontosSemana(prev => {
      const novo = { ...prev };
      delete novo[funcId];
      return novo;
    });
  };

  // Navegação no estilo planilha com Setas do teclado (Cima, Baixo, Esquerda, Direita)
  // Cada colaborador possui 23 colunas editáveis:
  // 0..20 = 7 dias * 3 inputs (Entrada, Saída, Desconto)
  // 21 = Vales
  // 22 = Bônus
  const totalCols = 23;

  const handleGridNavigation = (direction, rowIndex, colIndex) => {
    const totalRows = funcionariosFiltrados.length;
    let targetRow = rowIndex;
    let targetCol = colIndex;

    if (direction === 'up') {
      targetRow = Math.max(0, rowIndex - 1);
    } else if (direction === 'down') {
      targetRow = Math.min(totalRows - 1, rowIndex + 1);
    } else if (direction === 'right') {
      if (colIndex < totalCols - 1) {
        targetCol = colIndex + 1;
      } else if (rowIndex < totalRows - 1) {
        targetRow = rowIndex + 1;
        targetCol = 0;
      }
    } else if (direction === 'left') {
      if (colIndex > 0) {
        targetCol = colIndex - 1;
      } else if (rowIndex > 0) {
        targetRow = rowIndex - 1;
        targetCol = totalCols - 1;
      }
    }

    setTimeout(() => {
      const targetElem = document.getElementById(`cell-${targetRow}-${targetCol}`);
      if (targetElem) {
        targetElem.focus();
        if (typeof targetElem.select === 'function') {
          targetElem.select();
        }
      }
    }, 10);
  };

  // Totais consolidados em tempo real
  let totalFolhaGeral = 0;
  let totalMinutosGeral = 0;
  let totalMinutosNormaisGeral = 0;
  let totalMinutosExtrasGeral = 0;
  let totalValesGeral = 0;
  let contagemAtivos = 0;

  funcionarios.forEach(func => {
    if (func.ativo === false) return;
    const calc = calcularPontoFuncionario(func, pontosSemana[func.id] || {}, weekInfo.dias);
    totalFolhaGeral += calc.totalLiquido;
    totalMinutosGeral += calc.totalMinutosSemana;
    totalMinutosNormaisGeral += calc.totalMinutosNormais;
    totalMinutosExtrasGeral += calc.totalMinutosExtras;
    totalValesGeral += calc.descontoVale;
    if (calc.totalDiasTrabalhados > 0) contagemAtivos++;
  });

  // Exportar Excel (.xlsx) com Domingo incluso
  const exportarExcel = () => {
    const dados = funcionarios.map((func, idx) => {
      const calc = calcularPontoFuncionario(func, pontosSemana[func.id] || {}, weekInfo.dias);
      const reg = pontosSemana[func.id] || { dias: {} };
      const dias = reg.dias || {};

      const formatDiaExcel = (dKey) => {
        const d = dias[dKey];
        if (!d || !d.entrada || !d.saida) return '-';
        const dCalendario = weekInfo.dias.find(item => item.key === dKey);
        const isFeriado = Boolean(
          dCalendario?.feriado || 
          (dKey === 'sex' && (dCalendario?.dataIso?.endsWith('-11-20') || dCalendario?.dataFormatada?.startsWith('20/11')))
        );
        const pSemana = Number(func.percentualExtraSemana) || Number(func.percentualExtra) || 50;
        const pFimSemana = Number(func.percentualExtraFimSemana) || Number(func.percentualExtra) || 50;
        const percExtraDia = (dKey === 'sab' || dKey === 'dom' || isFeriado) ? pFimSemana : pSemana;
        const j = calcularJornadaDia(
          d.entrada, 
          d.saida, 
          d.intervaloMinutos, 
          dKey, 
          func.valorDiaria, 
          percExtraDia,
          func.valorSabado,
          isFeriado
        );
        return `${d.entrada} às ${d.saida} (Desc: ${d.intervaloMinutos || '0'} | ${j.horasFormatadas} | ${formatarMoeda(j.valorDia)})`;
      };

      return {
        'Nº': idx + 1,
        'Nome': func.nome,
        'Cargo': func.cargo,
        'Diária Seg-Sex (R$)': func.valorDiaria,
        'Diária Sáb/Dom (R$)': func.valorSabado || func.valorDiaria,
        'Sábado': formatDiaExcel('sab'),
        'Domingo': formatDiaExcel('dom'),
        'Segunda': formatDiaExcel('seg'),
        'Terça': formatDiaExcel('ter'),
        'Quarta': formatDiaExcel('qua'),
        'Quinta': formatDiaExcel('qui'),
        'Sexta': formatDiaExcel('sex'),
        'Total Horas': calc.totalHorasSemanaFormatada,
        'Horas Normais': calc.totalHorasNormaisFormatada,
        'Horas Extras': calc.totalHorasExtrasFormatada,
        'Subtotal Diárias (R$)': calc.subtotalDiasNormais + calc.subtotalSabado + calc.subtotalDomingo,
        'Subtotal Extras (R$)': calc.subtotalHorasExtras,
        'Vales Descontados (R$)': calc.descontoVale,
        'TOTAL A PAGAR (R$)': calc.totalLiquido,
        'Chave PIX': func.pix || ''
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(dados);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Fechamento Semanal');
    XLSX.writeFile(workbook, `Ponto_Nacional_${weekInfo.weekId}.xlsx`);
  };

  return (
    <div className="space-y-4 w-full">
      {/* Barra de Seleção de Semana & Localização */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-3.5 sm:p-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200 flex items-center gap-1">
                <MapPin className="w-3 h-3 text-red-500" /> Nacional Indústria • Serra / ES
              </span>
              <span className="text-xs text-slate-400 font-bold">({weekInfo.weekId})</span>
              <span className="text-[11px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded border border-emerald-300">
                💰 Ciclo: Sábado a Sexta (Pagamento na Sexta)
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-800 mt-0.5 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-blue-600" />
              {weekInfo.dias[0]?.dataFormatada} ({weekInfo.dias[0]?.label}) até {weekInfo.dias[6]?.dataFormatada} ({weekInfo.dias[6]?.label})
            </h2>
            <div className="text-[11px] text-slate-600 mt-0.5 flex flex-wrap gap-x-2 gap-y-0.5">
              <span>Sáb e Dom: <strong>07:00 - 16:00</strong></span>
              <span>•</span>
              <span>Seg-Qui: <strong>07:00 - 17:00</strong></span>
              <span>•</span>
              <span className="text-blue-900 font-bold">Sex: <strong>07:00 - 16:00</strong> (Fechamento & Pagamento)</span>
            </div>
          </div>

          {/* Navegador de Semanas */}
          <div className="flex items-center space-x-1.5">
            <button
              onClick={() => mudarSemana(-1)}
              className="p-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-700 flex items-center text-xs font-medium transition"
              title="Semana Anterior"
            >
              <ChevronLeft className="w-4 h-4 mr-0.5" />
              Anterior
            </button>
            <button
              onClick={() => mudarSemana(0)}
              className="px-2.5 py-1.5 border border-blue-200 bg-blue-50 text-blue-700 rounded-lg text-xs font-medium hover:bg-blue-100 transition"
            >
              Semana Atual
            </button>
            <button
              onClick={() => mudarSemana(1)}
              className="p-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-700 flex items-center text-xs font-medium transition"
              title="Próxima Semana"
            >
              Próxima
              <ChevronRight className="w-4 h-4 ml-0.5" />
            </button>
          </div>
        </div>

        {/* ALERTA DE FERIADOS EM SERRA / ES */}
        {feriadosNaSemana.length > 0 && (
          <div className="mt-3 p-2.5 bg-amber-50 border border-amber-300 rounded-lg flex items-center gap-2 text-xs">
            <Calendar className="w-4 h-4 text-amber-800 flex-shrink-0" />
            <div className="flex-1 flex flex-wrap gap-2 text-amber-950 font-medium">
              <span>🔔 <strong>Feriado nesta semana:</strong></span>
              {feriadosNaSemana.map(d => (
                <span key={d.key} className="bg-amber-100 px-1.5 py-0.2 rounded font-bold">
                  {d.label} ({d.dataFormatada}): {d.feriado.nome}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Indicadores Consolidados */}
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 pt-3">
          <div className="bg-gradient-to-br from-emerald-50 to-emerald-100/60 border border-emerald-200/80 rounded-lg p-2.5">
            <span className="text-[10px] font-semibold text-emerald-700 uppercase tracking-wide flex items-center gap-1">
              <DollarSign className="w-3.5 h-3.5" /> Total da Semana
            </span>
            <div className="text-lg font-black text-emerald-800 mt-0.5">
              {formatarMoeda(totalFolhaGeral)}
            </div>
            <span className="text-[10px] text-emerald-600">Líquido a pagar</span>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
            <span className="text-[10px] font-semibold text-slate-600 uppercase tracking-wide flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> Total Horas
            </span>
            <div className="text-lg font-bold text-slate-900 mt-0.5">
              {formatarMinutos(totalMinutosGeral)}
            </div>
            <span className="text-[10px] text-slate-500">{contagemAtivos} colaboradores</span>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-2.5">
            <span className="text-[10px] font-semibold text-blue-700 uppercase tracking-wide flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> Horas Normais
            </span>
            <div className="text-lg font-bold text-blue-800 mt-0.5">
              {formatarMinutos(totalMinutosNormaisGeral)}
            </div>
            <span className="text-[10px] text-blue-600">Base contratual</span>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-lg p-2.5">
            <span className="text-[10px] font-semibold text-amber-700 uppercase tracking-wide flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" /> Horas Extras
            </span>
            <div className="text-lg font-bold text-amber-800 mt-0.5">
              {formatarMinutos(totalMinutosExtrasGeral)}
            </div>
            <span className="text-[10px] text-amber-700">Após 17h / após 16h</span>
          </div>

          <div className="bg-rose-50 border border-rose-200 rounded-lg p-2.5 col-span-2 sm:col-span-1">
            <span className="text-[10px] font-semibold text-rose-700 uppercase tracking-wide flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" /> Vales Descontados
            </span>
            <div className="text-lg font-bold text-rose-800 mt-0.5">
              {formatarMoeda(totalValesGeral)}
            </div>
            <span className="text-[10px] text-rose-600">Deduzidos</span>
          </div>
        </div>
      </div>

      {/* Barra de Ações: Preenchimento Padrão OU Horário Especial */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-3 flex flex-col md:flex-row md:items-center justify-between gap-2.5">
        {/* Busca e Filtros */}
        <div className="flex flex-1 items-center space-x-2">
          <div className="relative flex-1 max-w-xs">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar colaborador..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="w-full pl-8 pr-2.5 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <select
            value={filtroCargo}
            onChange={(e) => setFiltroCargo(e.target.value)}
            className="text-xs border border-slate-200 rounded-lg px-2 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="todos">Todos os Cargos</option>
            {cargosUnicos.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        {/* Botões de Preenchimento Padrão e Especial */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={abrirModalPadrao}
            className="flex items-center space-x-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow transition"
            title="Preencher horário padrão (para todos ou escolher funcionários específicos)"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>Preencher Padrão</span>
          </button>

          <button
            onClick={() => {
              setEspecialConfig({
                diaKey: 'sab',
                entrada: '07:00',
                saida: '16:00',
                descontoHoras: '0'
              });
              setModalEspecialAberto(true);
            }}
            className="flex items-center space-x-1 px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-xs font-bold shadow transition"
            title="Preencher horário especial em massa (ex: Sábado saída às 16h ou 13h, Quarta entrada às 09h)"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Horário Especial</span>
          </button>

          <button
            onClick={exportarExcel}
            className="flex items-center space-x-1 px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-lg text-xs font-semibold transition"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            <span>Excel</span>
          </button>

          <button
            onClick={abrirFolhaGeral}
            className="flex items-center space-x-1 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-semibold transition"
          >
            <FileText className="w-3.5 h-3.5 text-slate-600" />
            <span>Folha</span>
          </button>

          <button
            onClick={salvarSemana}
            disabled={carregando}
            className="flex items-center space-x-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-sm transition disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{carregando ? 'Salvando...' : 'Salvar'}</span>
          </button>
        </div>
      </div>

      {/* Grade de Apontamento 100% NA TELA COM CABEÇALHO FIXADO (STICKY HEADER) */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-y-auto max-h-[calc(100vh-210px)] min-h-[460px] w-full relative">
        <table className="w-full text-left text-[11px] border-collapse table-fixed">
          <thead className="sticky top-0 z-30 shadow-md">
            <tr className="uppercase font-bold text-[10px] tracking-wider">
              <th className="sticky top-0 z-30 bg-slate-100 py-2 px-1 text-center w-[3%] border-b-2 border-slate-300 text-slate-800">Nº</th>
              <th className="sticky top-0 z-30 bg-slate-100 py-2 px-1 w-[16%] border-b-2 border-slate-300 text-slate-800">Colaborador / Diária</th>
              {weekInfo.dias.map(dia => {
                const isFeriado = Boolean(
                  dia.feriado || 
                  (dia.key === 'sex' && (dia.dataIso?.endsWith('-11-20') || dia.dataFormatada?.startsWith('20/11')))
                );
                const isSexSabDom = dia.key === 'sex' || dia.key === 'sab' || dia.key === 'dom';

                let bgTh = 'bg-slate-100 text-slate-800 border-b-2 border-slate-300';
                if (isFeriado) {
                  bgTh = 'bg-rose-100 text-rose-950 border-b-2 border-rose-300';
                } else if (dia.isDomingo) {
                  bgTh = 'bg-purple-100 text-purple-950 border-b-2 border-purple-300';
                } else if (dia.isSabado) {
                  bgTh = 'bg-amber-100 text-amber-950 border-b-2 border-amber-300';
                } else if (dia.key === 'sex') {
                  bgTh = 'bg-blue-100 text-blue-950 border-b-2 border-blue-300';
                }

                return (
                  <th 
                    key={dia.key} 
                    className={`sticky top-0 z-30 py-1.5 px-0.5 text-center w-[10%] border-l border-slate-200 ${bgTh}`}
                  >
                    <div className="flex items-center justify-center gap-0.5">
                      <span className="font-bold text-[11px]">{dia.label}</span>
                      <button
                        type="button"
                        onClick={() => abrirEspecialParaDia(dia.key)}
                        className="text-[8px] bg-white hover:bg-slate-200 border border-slate-300 px-0.5 rounded text-slate-600 transition"
                        title={`Preencher todos em ${dia.label}`}
                      >
                        ⚡
                      </button>
                    </div>
                    <div className="text-[9px] font-normal text-slate-600">{dia.dataFormatada}</div>
                    <div className="text-[8px] font-mono mt-0.2">
                      {isSexSabDom ? '07:00 - 16:00' : '07:00 - 17:00'}
                    </div>
                  </th>
                );
              })}
              <th className="sticky top-0 z-30 bg-slate-100 py-2 px-0.5 text-center w-[5%] border-l border-slate-200 border-b-2 border-slate-300 text-slate-800">Vales</th>
              <th className="sticky top-0 z-30 bg-slate-100 py-2 px-0.5 text-center w-[5%] border-b-2 border-slate-300 text-slate-800">Bônus</th>
              <th className="sticky top-0 z-30 bg-slate-200 py-2 px-1 text-right w-[9%] font-bold border-b-2 border-slate-300 text-slate-900">Total</th>
              <th className="sticky top-0 z-30 bg-slate-100 py-2 px-0.5 text-center w-[2%] border-b-2 border-slate-300 text-slate-800">Rec</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-[10px]">
            {funcionariosFiltrados.map((func, index) => {
              const reg = pontosSemana[func.id] || { dias: {}, adicional: 0, descontoVale: 0 };
              const calc = calcularPontoFuncionario(func, reg, weekInfo.dias);
              const dias = reg.dias || {};
              const isEven = index % 2 === 0;

              return (
                <tr 
                  key={func.id} 
                  className={`border-b border-slate-200 transition-colors ${
                    isEven 
                      ? 'bg-white hover:bg-amber-50/50' 
                      : 'bg-slate-50/90 hover:bg-amber-50/50'
                  } focus-within:bg-amber-100/70 focus-within:ring-2 focus-within:ring-amber-400 focus-within:z-10`}
                >
                  {/* Número com destaque de linha alternada */}
                  <td className="py-1 px-0.5 text-center font-mono text-[9px]">
                    <span className={`inline-flex items-center justify-center w-4 h-4 rounded text-center font-bold text-[9px] ${
                      isEven 
                        ? 'bg-slate-200 text-slate-700 border border-slate-300' 
                        : 'bg-blue-200 text-blue-900 border border-blue-300 font-extrabold'
                    }`}>
                      {index + 1}
                    </span>
                  </td>

                  {/* Colaborador & Informações */}
                  <td className="py-1 px-1 overflow-hidden">
                    {(() => {
                      const pSemana = Number(func.percentualExtraSemana) || Number(func.percentualExtra) || 50;
                      const pFimSemana = Number(func.percentualExtraFimSemana) || Number(func.percentualExtra) || 50;
                      return (
                        <>
                          <div className="font-bold text-slate-900 text-[11px] truncate leading-tight" title={func.nome}>
                            {func.nome}
                          </div>
                          <div className="text-slate-500 text-[9px] truncate">
                            {func.cargo}
                          </div>
                          <div className="flex items-center gap-1 text-[9px] mt-0.5">
                            <span className="font-bold text-slate-800">
                              {formatarMoeda(func.valorDiaria)}
                            </span>
                            <span className="text-amber-800 font-semibold" title="Diária de Sábado / Domingo / Feriado">
                              (S: {formatarMoeda(calcularDiariaAjustada(func.valorDiaria, pFimSemana))})
                            </span>
                            <button
                              type="button"
                              onClick={() => abrirEdicaoPorcentagens(func)}
                              className="text-[8px] bg-amber-50 hover:bg-amber-100 text-amber-900 px-1 py-0.2 rounded font-mono font-bold border border-amber-300 hover:border-amber-400 transition cursor-pointer flex items-center gap-0.5"
                              title="Clique para editar as porcentagens de hora extra deste colaborador"
                            >
                              <span>+{pSemana}% / +{pFimSemana}%</span>
                              <span className="text-[8px]">✏️</span>
                            </button>
                          </div>
                        </>
                      );
                    })()}

                    {/* Botões Rápidos */}
                    <div className="flex items-center gap-1 mt-0.5">
                      <button
                        type="button"
                        onClick={() => aplicarHorarioPadraoFuncionario(func.id)}
                        className="text-[8px] bg-blue-50 hover:bg-blue-100 text-blue-700 px-1 py-0.2 rounded border border-blue-200"
                        title="Preenche o padrão Seg-Sex"
                      >
                        Padrão
                      </button>
                      <button
                        type="button"
                        onClick={() => copiarSegundaParaSemana(func.id)}
                        className="text-[8px] bg-slate-100 hover:bg-slate-200 text-slate-700 px-1 py-0.2 rounded"
                        title="Copia Segunda para os outros dias"
                      >
                        Copiar Seg
                      </button>
                      <button
                        type="button"
                        onClick={() => limparColaborador(func.id)}
                        className="text-[8px] text-slate-400 hover:text-rose-600"
                        title="Limpar semana"
                      >
                        <Trash2 className="w-2.5 h-2.5 inline" />
                      </button>
                    </div>
                  </td>

                  {/* Colunas dos 7 Dias (Segunda a Domingo) com Navegação por Setinhas no teclado */}
                  {weekInfo.dias.map((dia, diaIdx) => {
                    const isSexSabDom = dia.key === 'sex' || dia.key === 'sab' || dia.key === 'dom';
                    const dInfo = dias[dia.key] || { entrada: '', saida: '', intervaloMinutos: '' };
                    const isFeriado = Boolean(
                      dia.feriado || 
                      (dia.key === 'sex' && (dia.dataIso?.endsWith('-11-20') || dia.dataFormatada?.startsWith('20/11')))
                    );

                    // Sanitizar qualquer resquício de '1h' para vazio
                    const intervaloMinutosSanitizado = (dInfo.intervaloMinutos === '1h' || dInfo.intervaloMinutos === '0') 
                      ? '' 
                      : (dInfo.intervaloMinutos || '');

                    const pSemana = Number(func.percentualExtraSemana) || Number(func.percentualExtra) || 50;
                    const pFimSemana = Number(func.percentualExtraFimSemana) || Number(func.percentualExtra) || 50;
                    const percExtraDia = (dia.isSabado || dia.isDomingo || isFeriado) ? pFimSemana : pSemana;

                    const jornada = calcularJornadaDia(
                      dInfo.entrada, 
                      dInfo.saida, 
                      intervaloMinutosSanitizado, 
                      dia.key, 
                      func.valorDiaria, 
                      percExtraDia,
                      func.valorSabado,
                      isFeriado
                    );

                    // Índices de coluna para navegação no grid por setinhas (0 a 20 nos dias)
                    const entColIdx = diaIdx * 3;
                    const saiColIdx = diaIdx * 3 + 1;
                    const descColIdx = diaIdx * 3 + 2;

                    const entCellId = `cell-${index}-${entColIdx}`;
                    const saiCellId = `cell-${index}-${saiColIdx}`;
                    const descCellId = `cell-${index}-${descColIdx}`;

                    return (
                      <td 
                        key={dia.key} 
                        className={`py-1 px-0.5 border-l border-slate-200 align-top ${
                          isFeriado 
                            ? 'bg-rose-50/40' 
                            : dia.isDomingo
                            ? 'bg-purple-50/20'
                            : dia.isSabado 
                            ? 'bg-amber-50/30' 
                            : dia.key === 'sex'
                            ? 'bg-blue-50/20'
                            : ''
                        }`}
                      >
                        <div className="flex flex-col gap-0.5">
                          {/* Entrada, Saída e Desconto com Setinhas (Cima, Baixo, Esquerda, Direita) */}
                          <div className="flex items-center gap-0.5">
                            <SmartTimeInput
                              id={entCellId}
                              onNavigate={(dir) => handleGridNavigation(dir, index, entColIdx)}
                              placeholder={isSexSabDom && dia.key !== 'sex' ? "--" : "07:00"}
                              value={dInfo.entrada || ''}
                              onChange={(val) => handleHorarioChange(func.id, dia.key, 'entrada', val)}
                              className="w-[38%] text-center py-0.5 px-0 rounded border border-slate-300 text-[10px] font-mono focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
                              title="Hora de entrada (Navegue com setinhas ↑ ↓ ← →)"
                            />
                            <span className="text-slate-300 text-[8px]">-</span>
                            <SmartTimeInput
                              id={saiCellId}
                              onNavigate={(dir) => handleGridNavigation(dir, index, saiColIdx)}
                              placeholder={isSexSabDom ? "16:00" : "17:00"}
                              value={dInfo.saida || ''}
                              onChange={(val) => handleHorarioChange(func.id, dia.key, 'saida', val)}
                              className="w-[38%] text-center py-0.5 px-0 rounded border border-slate-300 text-[10px] font-mono focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
                              title="Hora de saída (Navegue com setinhas ↑ ↓ ← →)"
                            />
                            <SmartTimeInput
                              id={descCellId}
                              onNavigate={(dir) => handleGridNavigation(dir, index, descColIdx)}
                              isDesconto={true}
                              placeholder="00:00"
                              value={intervaloMinutosSanitizado}
                              onChange={(val) => handleHorarioChange(func.id, dia.key, 'intervaloMinutos', val)}
                              className={`w-[24%] text-center py-0.5 px-0 rounded border text-[9px] font-mono focus:outline-none focus:ring-1 focus:ring-blue-500 ${
                                intervaloMinutosSanitizado && intervaloMinutosSanitizado !== '0' && intervaloMinutosSanitizado !== '00:00'
                                  ? 'bg-amber-50 border-amber-400 font-bold text-amber-900'
                                  : 'bg-white border-slate-300 text-slate-400 placeholder:text-slate-300'
                              }`}
                              title="Desconto de horas (ex: 00:30 desconta automaticamente; vazio = diária cheia)"
                            />
                          </div>

                          {/* Resultado Calculado */}
                          {jornada.trabalhou ? (
                            <div className="rounded px-1 py-0.5 bg-slate-100 border border-slate-200 flex justify-between items-center text-[9px] leading-tight">
                              <div className="flex items-center gap-0.5 overflow-hidden">
                                <span className="font-bold text-slate-800">
                                  {jornada.horasFormatadas}
                                </span>
                                {jornada.minutosExtras > 0 && (
                                  <span className="text-amber-700 font-bold" title="Horas Extras">
                                    (+{jornada.horasExtrasFormatadas})
                                  </span>
                                )}
                                {jornada.descontoMinutos > 0 && (
                                  <span className="text-rose-600 font-bold text-[8px]" title="Desconto de horas aplicado no valor">
                                    (-{formatarMinutos(jornada.descontoMinutos)})
                                  </span>
                                )}
                              </div>
                              <span className="text-emerald-700 font-extrabold whitespace-nowrap ml-1">
                                {formatarMoeda(jornada.valorDia)}
                              </span>
                            </div>
                          ) : (
                            <div className="text-center text-[9px] text-slate-300 py-0.5">
                              {isFeriado ? (
                                <span className="text-rose-600 font-semibold">Folga</span>
                              ) : (
                                '-'
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                    );
                  })}

                  {/* Vales (Coluna 21 no Grid de Setas) */}
                  <td className="py-1 px-0.5 text-center border-l border-slate-200 align-top">
                    <input
                      id={`cell-${index}-21`}
                      type="number"
                      step="10"
                      min="0"
                      placeholder="0"
                      value={reg.descontoVale || ''}
                      onChange={(e) => handleFinanceiroChange(func.id, 'descontoVale', e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'ArrowUp') { e.preventDefault(); handleGridNavigation('up', index, 21); }
                        else if (e.key === 'ArrowDown') { e.preventDefault(); handleGridNavigation('down', index, 21); }
                        else if (e.key === 'ArrowLeft') { e.preventDefault(); handleGridNavigation('left', index, 21); }
                        else if (e.key === 'ArrowRight') { e.preventDefault(); handleGridNavigation('right', index, 21); }
                      }}
                      className={`w-full text-center py-0.5 rounded border text-[10px] font-mono focus:outline-none focus:ring-1 focus:ring-rose-500 ${
                        Number(reg.descontoVale) > 0
                          ? 'bg-rose-50 border-rose-400 font-bold text-rose-800'
                          : 'border-slate-300 text-slate-600 bg-white'
                      }`}
                      title="Desconto de vales (Navegue com setinhas ↑ ↓ ← →)"
                    />
                  </td>

                  {/* Bônus (Coluna 22 no Grid de Setas) */}
                  <td className="py-1 px-0.5 text-center align-top">
                    <input
                      id={`cell-${index}-22`}
                      type="number"
                      step="10"
                      min="0"
                      placeholder="0"
                      value={reg.adicional || ''}
                      onChange={(e) => handleFinanceiroChange(func.id, 'adicional', e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'ArrowUp') { e.preventDefault(); handleGridNavigation('up', index, 22); }
                        else if (e.key === 'ArrowDown') { e.preventDefault(); handleGridNavigation('down', index, 22); }
                        else if (e.key === 'ArrowLeft') { e.preventDefault(); handleGridNavigation('left', index, 22); }
                        else if (e.key === 'ArrowRight') { e.preventDefault(); handleGridNavigation('right', index, 22); }
                      }}
                      className={`w-full text-center py-0.5 rounded border text-[10px] font-mono focus:outline-none focus:ring-1 focus:ring-emerald-500 ${
                        Number(reg.adicional) > 0
                          ? 'bg-emerald-50 border-emerald-400 font-bold text-emerald-800'
                          : 'border-slate-300 text-slate-600 bg-white'
                      }`}
                      title="Adicional semanal (Navegue com setinhas ↑ ↓ ← →)"
                    />
                  </td>

                  {/* Total a Pagar da Linha */}
                  <td className="py-1.5 px-1 text-right bg-slate-50/70 font-mono align-top overflow-hidden">
                    <div className="font-black text-slate-900 text-[11px] truncate">
                      {formatarMoeda(calc.totalLiquido)}
                    </div>
                    <div className="text-[9px] text-slate-600 font-sans mt-0.2 truncate">
                      {calc.totalHorasSemanaFormatada}
                    </div>
                  </td>

                  {/* Botão de Ver Recibo Individual */}
                  <td className="py-1.5 px-0.5 text-center align-top">
                    <button
                      type="button"
                      onClick={() => abrirReciboIndividual(func.id)}
                      className="p-1 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded transition"
                      title="Visualizar e imprimir recibo (1 folha)"
                    >
                      <FileText className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Modal de Horário Especial em Massa */}
      {modalEspecialAberto && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-md w-full overflow-hidden animate-in fade-in zoom-in-95">
            <div className="p-3.5 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="font-bold text-sm flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-amber-400" />
                Preenchimento de Horário Especial em Massa
              </h3>
              <button
                onClick={() => setModalEspecialAberto(false)}
                className="text-slate-400 hover:text-white transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3.5 text-xs">
              <p className="text-slate-600">
                Preencha um horário específico para todos em um determinado dia. Exemplos: <em>"no sábado todos trabalharam das 07:00 às 16:00 (ou até às 13:00)"</em> ou <em>"na quarta todos entraram às 09:00"</em>.
              </p>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Escolha o Dia:</label>
                <select
                  value={especialConfig.diaKey}
                  onChange={(e) => {
                    const dKey = e.target.value;
                    const isSexSabDom = dKey === 'sex' || dKey === 'sab' || dKey === 'dom';
                    setEspecialConfig({
                      ...especialConfig,
                      diaKey: dKey,
                      saida: isSexSabDom ? '16:00' : '17:00',
                      descontoHoras: ''
                    });
                  }}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white font-bold"
                >
                  <option value="sab">Sábado (07:00 às 16:00 = Dia Completo)</option>
                  <option value="dom">Domingo (07:00 às 16:00 = Dia Completo)</option>
                  <option value="sex">Sexta-feira (07:00 às 16:00 = Dia Completo)</option>
                  <option value="seg">Segunda-feira (07:00 às 17:00 = Dia Completo)</option>
                  <option value="ter">Terça-feira</option>
                  <option value="qua">Quarta-feira</option>
                  <option value="qui">Quinta-feira</option>
                  <option value="todos">Todos os dias</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Hora de Entrada:</label>
                  <input
                    type="text"
                    value={especialConfig.entrada}
                    onChange={(e) => setEspecialConfig({ ...especialConfig, entrada: e.target.value })}
                    placeholder="07:00"
                    className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg text-center font-mono font-bold focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Hora de Saída:</label>
                  <input
                    type="text"
                    value={especialConfig.saida}
                    onChange={(e) => setEspecialConfig({ ...especialConfig, saida: e.target.value })}
                    placeholder="16:00"
                    className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg text-center font-mono font-bold focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Desconto de Horas (Opcional):</label>
                <input
                  type="text"
                  value={especialConfig.descontoHoras}
                  onChange={(e) => setEspecialConfig({ ...especialConfig, descontoHoras: e.target.value })}
                  placeholder="00:00 (vazio = diária completa)"
                  className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
                <span className="text-[10px] text-slate-500 mt-0.5 block">
                  Deixe vazio ou 00:00 para diária completa. Preencha apenas se houver desconto (ex: <strong>00:30</strong>).
                </span>
              </div>

              <div className="pt-3 flex justify-end space-x-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalEspecialAberto(false)}
                  className="px-3.5 py-1.5 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={aplicarHorarioEspecialMassa}
                  className="px-4 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-lg font-bold shadow-sm transition"
                >
                  Aplicar Horário Especial
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Modal de Preenchimento Padrão (Todos ou Escolher Selecionados) */}
      {modalPadraoAberto && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-lg w-full overflow-hidden animate-in fade-in zoom-in-95">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-300" />
                Preenchimento de Horário Padrão
              </h3>
              <button
                onClick={() => setModalPadraoAberto(false)}
                className="text-slate-400 hover:text-white transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              {/* Regra do Horário Padrão */}
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-blue-950">
                <div className="font-bold text-xs mb-1">Horários que serão aplicados:</div>
                <ul className="space-y-0.5 text-[11px] text-blue-900 list-disc list-inside">
                  <li><strong>Segunda a Quinta:</strong> 07:00 às 17:00 (dia completo)</li>
                  <li><strong>Sexta-feira:</strong> 07:00 às 16:00 (dia completo)</li>
                  <li><strong>Sábado e Domingo:</strong> Em branco (folga)</li>
                  {feriadosNaSemana.length > 0 && (
                    <li className="text-rose-700 font-semibold">Feriados na semana são mantidos em folga</li>
                  )}
                </ul>
              </div>

              {/* Opções: Todos vs Escolher Específicos */}
              <div>
                <label className="block font-bold text-slate-800 mb-2">Para quem deseja aplicar?</label>
                <div className="grid grid-cols-2 gap-2">
                  <label 
                    className={`flex items-center gap-2 p-2.5 rounded-lg border cursor-pointer transition ${
                      padraoModo === 'todos'
                        ? 'bg-blue-50/80 border-blue-400 text-blue-950 font-bold shadow-sm'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <input
                      type="radio"
                      name="padraoModo"
                      checked={padraoModo === 'todos'}
                      onChange={() => setPadraoModo('todos')}
                      className="text-blue-600 focus:ring-blue-500"
                    />
                    <span>Todos os Funcionários ({funcionarios.filter(f => f.ativo !== false).length})</span>
                  </label>

                  <label 
                    className={`flex items-center gap-2 p-2.5 rounded-lg border cursor-pointer transition ${
                      padraoModo === 'selecionar'
                        ? 'bg-blue-50/80 border-blue-400 text-blue-950 font-bold shadow-sm'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <input
                      type="radio"
                      name="padraoModo"
                      checked={padraoModo === 'selecionar'}
                      onChange={() => setPadraoModo('selecionar')}
                      className="text-blue-600 focus:ring-blue-500"
                    />
                    <span>Escolher Específicos</span>
                  </label>
                </div>
              </div>

              {/* Lista de Seleção Específica (caso escolhido) */}
              {padraoModo === 'selecionar' && (
                <div className="space-y-2 border border-slate-200 rounded-xl p-3 bg-slate-50">
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      placeholder="Buscar por nome ou cargo..."
                      value={buscaPadraoModal}
                      onChange={(e) => setBuscaPadraoModal(e.target.value)}
                      className="flex-1 px-2.5 py-1 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
                    />
                    <div className="flex items-center space-x-1">
                      <button
                        type="button"
                        onClick={() => marcarTodosPadrao(true)}
                        className="text-[10px] px-2 py-1 bg-white border border-slate-300 hover:bg-slate-100 rounded text-slate-700 font-semibold"
                      >
                        Marcar Todos
                      </button>
                      <button
                        type="button"
                        onClick={() => marcarTodosPadrao(false)}
                        className="text-[10px] px-2 py-1 bg-white border border-slate-300 hover:bg-slate-100 rounded text-slate-700 font-semibold"
                      >
                        Desmarcar
                      </button>
                    </div>
                  </div>

                  <div className="max-h-52 overflow-y-auto divide-y divide-slate-200 border border-slate-200 rounded-lg bg-white">
                    {funcionarios
                      .filter(f => f.ativo !== false)
                      .filter(f => 
                        !buscaPadraoModal || 
                        f.nome.toLowerCase().includes(buscaPadraoModal.toLowerCase()) || 
                        f.cargo.toLowerCase().includes(buscaPadraoModal.toLowerCase())
                      )
                      .map((func) => {
                        const isChecked = Boolean(selecionadosPadrao[func.id]);
                        return (
                          <label
                            key={func.id}
                            className={`flex items-center justify-between p-2 hover:bg-blue-50/50 cursor-pointer text-xs transition ${
                              isChecked ? 'bg-blue-50/30' : ''
                            }`}
                          >
                            <div className="flex items-center space-x-2">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => alternarSelecionadoPadrao(func.id)}
                                className="w-3.5 h-3.5 text-blue-600 rounded focus:ring-blue-500"
                              />
                              <div>
                                <span className="font-bold text-slate-900 block">{func.nome}</span>
                                <span className="text-[10px] text-slate-500">{func.cargo}</span>
                              </div>
                            </div>
                            <span className="text-[11px] font-mono text-slate-700">
                              {formatarMoeda(func.valorDiaria)}
                            </span>
                          </label>
                        );
                      })}
                  </div>

                  <div className="text-[11px] text-slate-500 flex justify-between items-center px-1">
                    <span>
                      Selecionados: <strong>{Object.keys(selecionadosPadrao).filter(id => selecionadosPadrao[id]).length}</strong> de {funcionarios.filter(f => f.ativo !== false).length}
                    </span>
                  </div>
                </div>
              )}

              {/* Botões do Rodapé */}
              <div className="pt-3 flex justify-end space-x-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalPadraoAberto(false)}
                  className="px-3.5 py-1.5 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={aplicarHorarioPadraoComSelecao}
                  className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold shadow-sm transition flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span>
                    Aplicar Horário Padrão ({padraoModo === 'todos' ? 'Todos' : Object.keys(selecionadosPadrao).filter(id => selecionadosPadrao[id]).length})
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE EDIÇÃO RÁPIDA DE PORCENTAGEM DE HORA EXTRA */}
      {modalPercentualAberto && funcEditandoPerc && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm flex items-center gap-2">
                  <span className="text-amber-400">⚡</span>
                  Editar Porcentagens de Hora Extra
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {funcEditandoPerc.nome} • {funcEditandoPerc.cargo}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalPercentualAberto(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={salvarEdicaoPorcentagens} className="p-5 space-y-4 text-xs">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                <div>
                  <span className="text-slate-500 block text-[10px]">Diária Normal:</span>
                  <span className="font-extrabold text-sm text-slate-900 font-mono">
                    {formatarMoeda(funcEditandoPerc.valorDiaria)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-slate-500 block text-[10px]">Valor da Hora Base (÷9):</span>
                  <span className="font-bold text-xs text-blue-900 font-mono">
                    {formatarMoeda((Number(funcEditandoPerc.valorDiaria) || 0) / 9)}/h
                  </span>
                </div>
              </div>

              {/* CAMPOS DE PORCENTAGEM TOTALMENTE EDITÁVEIS */}
              <div className="space-y-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-bold text-slate-700">
                      % Hora Extra Dia de Semana (Seg-Sex):
                    </label>
                    <span className="text-[10px] text-blue-700 font-bold bg-blue-50 px-1 rounded">
                      Digitável
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      type="number"
                      min="0"
                      max="300"
                      step="1"
                      required
                      value={editPercSemana}
                      onChange={(e) => setEditPercSemana(e.target.value)}
                      placeholder="Ex: 50"
                      className="w-full px-3 py-2 pr-8 text-sm border border-blue-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white font-mono font-bold text-blue-900"
                    />
                    <span className="absolute right-3 top-2 text-xs font-bold text-blue-600">%</span>
                  </div>
                  <div className="flex items-center gap-1 mt-1.5 flex-wrap">
                    {[50, 60, 70, 100].map(val => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setEditPercSemana(val)}
                        className={`text-[10px] px-2 py-0.5 rounded font-bold border transition ${
                          Number(editPercSemana) === val
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        +{val}%
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-bold text-slate-700">
                      % Hora Extra Fim de Semana & Feriado:
                    </label>
                    <span className="text-[10px] text-amber-700 font-bold bg-amber-50 px-1 rounded">
                      Digitável
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      type="number"
                      min="0"
                      max="300"
                      step="1"
                      required
                      value={editPercFimSemana}
                      onChange={(e) => setEditPercFimSemana(e.target.value)}
                      placeholder="Ex: 50"
                      className="w-full px-3 py-2 pr-8 text-sm border border-amber-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 bg-white font-mono font-bold text-amber-900"
                    />
                    <span className="absolute right-3 top-2 text-xs font-bold text-amber-600">%</span>
                  </div>
                  <div className="flex items-center gap-1 mt-1.5 flex-wrap">
                    {[50, 70, 80, 100].map(val => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setEditPercFimSemana(val)}
                        className={`text-[10px] px-2 py-0.5 rounded font-bold border transition ${
                          Number(editPercFimSemana) === val
                            ? 'bg-amber-600 text-white border-amber-600'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        +{val}%
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* RESUMO CALCULADO EM TEMPO REAL */}
              <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl space-y-1.5 text-[11px] text-amber-950">
                <div className="flex justify-between">
                  <span>Hora Extra Semana (+{editPercSemana}%):</span>
                  <strong className="font-mono">
                    {formatarMoeda(((Number(funcEditandoPerc.valorDiaria) || 0) / 9) * (1 + (Number(editPercSemana) || 50) / 100))}/h
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span>Hora Extra Sáb/Dom/Fer (+{editPercFimSemana}%):</span>
                  <strong className="font-mono text-amber-800">
                    {formatarMoeda(((Number(funcEditandoPerc.valorDiaria) || 0) / 9) * (1 + (Number(editPercFimSemana) || 50) / 100))}/h
                  </strong>
                </div>
                <div className="flex justify-between pt-1 border-t border-amber-200 font-bold">
                  <span>Diária Sáb/Dom (+{editPercFimSemana}%):</span>
                  <span className="font-mono text-emerald-800 font-extrabold text-xs">
                    {formatarMoeda(calcularDiariaAjustada(funcEditandoPerc.valorDiaria, editPercFimSemana))}
                  </span>
                </div>
              </div>

              <div className="pt-3 flex justify-end space-x-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalPercentualAberto(false)}
                  className="px-3.5 py-1.5 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold shadow-sm transition"
                >
                  Salvar e Recalcular Folha
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

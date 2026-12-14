import React, { useState, useMemo, useEffect } from 'react';
import { formatarMoeda } from '../utils/calculator';
import {
  Bus,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Search,
  Save,
  FileSpreadsheet,
  Printer,
  Plus,
  Minus,
  RotateCcw,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  DollarSign,
  Users
} from 'lucide-react';
import * as XLSX from 'xlsx';

const DIAS_BASE_PADRAO = 5; // Segunda a Sexta

export default function PassagensView({
  empresa,
  weekInfo,
  mudarSemana,
  funcionarios,
  pontosSemana,
  passagensConfig,
  passagensSemana,
  setPassagensSemana,
  setPassagensConfig,
  salvarPassagens,
  carregando
}) {
  const [busca, setBusca] = useState('');
  const [filtroStatus, setFiltroStatus] = useState('todos'); // 'todos' | 'recebem' | 'ajustados' | 'nao_recebem'
  const [valorPadraoInput, setValorPadraoInput] = useState(
    String(passagensConfig?.valorPadraoDia ?? 9.8).replace('.', ',')
  );

  // Sincronizar input quando o valor padrão vier do servidor
  const valorPadraoAtual = Number(passagensConfig?.valorPadraoDia ?? 9.8);
  useEffect(() => {
    if (passagensConfig?.valorPadraoDia !== undefined) {
      setValorPadraoInput(String(passagensConfig.valorPadraoDia).replace('.', ','));
    }
  }, [passagensConfig?.valorPadraoDia]);

  const funcionariosAtivos = useMemo(
    () => funcionarios.filter(f => f.ativo !== false),
    [funcionarios]
  );

  // Período de Segunda a Sexta da semana atual
  const diaSegunda = weekInfo.dias.find(d => d.key === 'seg') || weekInfo.dias[2] || weekInfo.dias[0];
  const diaSexta = weekInfo.dias.find(d => d.key === 'sex') || weekInfo.dias[6] || weekInfo.dias[weekInfo.dias.length - 1];
  const feriadosUteis = weekInfo.dias.filter(d => !d.isSabado && !d.isDomingo && d.feriado);

  // Obter estado efetivo de passagem para um colaborador
  const getItemPassagem = (funcId) => {
    const salvoSemana = passagensSemana?.[funcId];
    const salvoConfig = passagensConfig?.porFuncionario?.[funcId];

    const recebe = salvoSemana?.recebe !== undefined
      ? Boolean(salvoSemana.recebe)
      : (salvoConfig?.recebe !== undefined ? Boolean(salvoConfig.recebe) : true);

    const valorDia = salvoSemana?.valorDia !== undefined
      ? Number(salvoSemana.valorDia)
      : (salvoConfig?.valorDia !== undefined ? Number(salvoConfig.valorDia) : valorPadraoAtual);

    const diasBase = salvoSemana?.diasBase !== undefined ? Number(salvoSemana.diasBase) : DIAS_BASE_PADRAO;
    const ajusteDias = salvoSemana?.ajusteDias !== undefined ? Number(salvoSemana.ajusteDias) : 0;
    const obs = salvoSemana?.obs || '';

    const totalDias = recebe ? Math.max(0, diasBase + ajusteDias) : 0;
    const totalPagar = Math.round(totalDias * valorDia * 100) / 100;

    return {
      recebe,
      valorDia,
      diasBase,
      ajusteDias,
      totalDias,
      totalPagar,
      obs
    };
  };

  // Verificar no ponto da semana se o colaborador trabalhou no sábado/domingo
  const getInfoFdsPonto = (funcId) => {
    const reg = pontosSemana?.[funcId]?.dias || {};
    const trabalhouSab = Boolean(reg.sab?.entrada && reg.sab?.saida);
    const trabalhouDom = Boolean(reg.dom?.entrada && reg.dom?.saida);
    return {
      trabalhouSab,
      trabalhouDom,
      diasFds: (trabalhouSab ? 1 : 0) + (trabalhouDom ? 1 : 0)
    };
  };

  // Atualizar um campo de passagem de um colaborador
  const atualizarItem = (funcId, patch, atualizarConfigPadrao = false) => {
    const atual = getItemPassagem(funcId);
    const proximo = {
      recebe: patch.recebe !== undefined ? patch.recebe : atual.recebe,
      valorDia: patch.valorDia !== undefined ? patch.valorDia : atual.valorDia,
      diasBase: patch.diasBase !== undefined ? patch.diasBase : atual.diasBase,
      ajusteDias: patch.ajusteDias !== undefined ? patch.ajusteDias : atual.ajusteDias,
      obs: patch.obs !== undefined ? patch.obs : atual.obs
    };

    setPassagensSemana(prev => ({
      ...prev,
      [funcId]: proximo
    }));

    if (atualizarConfigPadrao) {
      setPassagensConfig(prev => ({
        ...prev,
        porFuncionario: {
          ...(prev.porFuncionario || {}),
          [funcId]: {
            ...(prev.porFuncionario?.[funcId] || {}),
            recebe: proximo.recebe,
            valorDia: proximo.valorDia
          }
        }
      }));
    }
  };

  // Alterar ajuste em +1 ou -1 dia (com 1 clique!)
  const alterarAjuste = (funcId, delta) => {
    const atual = getItemPassagem(funcId);
    const novoAjuste = Math.max(-atual.diasBase, Math.min(7, atual.ajusteDias + delta));

    let novaObs = atual.obs;
    if (novoAjuste > 0 && (!novaObs || novaObs === 'Falta semana anterior')) {
      novaObs = novoAjuste === 1 ? 'Trabalhou FDS (+1d)' : `Trabalhou FDS (+${novoAjuste}d)`;
    } else if (novoAjuste < 0 && (!novaObs || novaObs.startsWith('Trabalhou FDS'))) {
      novaObs = novoAjuste === -1 ? 'Falta semana anterior (-1d)' : `Faltas semana anterior (${novoAjuste}d)`;
    } else if (novoAjuste === 0 && (novaObs.startsWith('Trabalhou FDS') || novaObs.startsWith('Falta'))) {
      novaObs = '';
    }

    atualizarItem(funcId, {
      recebe: true,
      ajusteDias: novoAjuste,
      obs: novaObs
    });
  };

  // Aplicar novo valor padrão para todos que usam o padrão (ou forçar todos)
  const aplicarValorPadraoTodos = () => {
    const parsed = parseFloat(String(valorPadraoInput).replace(',', '.'));
    if (isNaN(parsed) || parsed < 0) {
      alert('Informe um valor válido por dia (ex: 9,80 ou 10,00).');
      return;
    }

    const confirmar = window.confirm(
      `Aplicar o valor de ${formatarMoeda(parsed)} por dia para todos os ${funcionariosAtivos.length} colaboradores ativos desta semana?\n\n(Você ainda pode editar individualmente quem recebe um valor diferente.)`
    );
    if (!confirmar) return;

    const novoPorFunc = { ...(passagensConfig?.porFuncionario || {}) };
    const novaSemana = { ...passagensSemana };

    funcionariosAtivos.forEach(func => {
      const atual = getItemPassagem(func.id);
      novaSemana[func.id] = {
        ...atual,
        valorDia: parsed
      };
      novoPorFunc[func.id] = {
        recebe: atual.recebe,
        valorDia: parsed
      };
    });

    setPassagensConfig({
      valorPadraoDia: parsed,
      porFuncionario: novoPorFunc
    });
    setPassagensSemana(novaSemana);
  };

  // Resetar todos os ativos recebendo para 5 dias (Seg-Sex)
  const preencherPadrao5Dias = () => {
    const novaSemana = { ...passagensSemana };
    funcionariosAtivos.forEach(func => {
      const atual = getItemPassagem(func.id);
      novaSemana[func.id] = {
        recebe: atual.recebe,
        valorDia: atual.valorDia,
        diasBase: DIAS_BASE_PADRAO,
        ajusteDias: 0,
        obs: ''
      };
    });
    setPassagensSemana(novaSemana);
  };

  // Puxar automaticamente +1 ou +2 dias para quem trabalhou Sábado/Domingo no Ponto desta semana
  const puxarFdsDoPonto = () => {
    let contagem = 0;
    const novaSemana = { ...passagensSemana };

    funcionariosAtivos.forEach(func => {
      const fds = getInfoFdsPonto(func.id);
      if (fds.diasFds > 0) {
        const atual = getItemPassagem(func.id);
        if (!atual.recebe) return;
        const labelFds = fds.trabalhouSab && fds.trabalhouDom
          ? 'Trabalhou Sáb e Dom (+2d)'
          : fds.trabalhouSab
          ? 'Trabalhou Sábado (+1d)'
          : 'Trabalhou Domingo (+1d)';
        novaSemana[func.id] = {
          ...atual,
          ajusteDias: fds.diasFds,
          obs: labelFds
        };
        contagem++;
      }
    });

    if (contagem === 0) {
      alert('Nenhum colaborador tem horário lançado no Sábado ou Domingo na aba Fechamento Semanal desta semana.');
      return;
    }

    setPassagensSemana(novaSemana);
  };

  // Aplicar desconto de feriado (-1 dia) para todos que recebem
  const aplicarDescontoFeriado = (qtdFeriados) => {
    if (!window.confirm(`Descontar ${qtdFeriados} dia(s) de feriado para todos os colaboradores que recebem passagem nesta semana?`)) {
      return;
    }
    const novaSemana = { ...passagensSemana };
    funcionariosAtivos.forEach(func => {
      const atual = getItemPassagem(func.id);
      if (!atual.recebe) return;
      novaSemana[func.id] = {
        ...atual,
        ajusteDias: Math.max(-atual.diasBase, atual.ajusteDias - qtdFeriados),
        obs: atual.obs ? `${atual.obs} | Feriado (-${qtdFeriados}d)` : `Feriado na semana (-${qtdFeriados}d)`
      };
    });
    setPassagensSemana(novaSemana);
  };

  // Lista calculada de todos os ativos
  const linhasCalculadas = useMemo(() => {
    return funcionariosAtivos.map(func => ({
      func,
      item: getItemPassagem(func.id),
      fds: getInfoFdsPonto(func.id)
    }));
  }, [funcionariosAtivos, passagensSemana, passagensConfig, pontosSemana]);

  // Totais consolidados
  const resumo = useMemo(() => {
    return linhasCalculadas.reduce(
      (acc, { item }) => {
        if (item.recebe && item.totalDias > 0) {
          acc.colaboradoresRecebendo += 1;
          acc.totalDias += item.totalDias;
          acc.totalPagar += item.totalPagar;
        }
        if (item.ajusteDias > 0) acc.totalExtrasDias += item.ajusteDias;
        if (item.ajusteDias < 0) acc.totalDescontosDias += Math.abs(item.ajusteDias);
        return acc;
      },
      {
        colaboradoresRecebendo: 0,
        totalDias: 0,
        totalPagar: 0,
        totalExtrasDias: 0,
        totalDescontosDias: 0
      }
    );
  }, [linhasCalculadas]);

  // Filtragem na tela
  const linhasFiltradas = useMemo(() => {
    return linhasCalculadas.filter(({ func, item }) => {
      const matchBusca =
        !busca ||
        func.nome.toLowerCase().includes(busca.toLowerCase()) ||
        (func.cargo || '').toLowerCase().includes(busca.toLowerCase());

      if (!matchBusca) return false;
      if (filtroStatus === 'recebem') return item.recebe && item.totalDias > 0;
      if (filtroStatus === 'ajustados') return item.ajusteDias !== 0;
      if (filtroStatus === 'nao_recebem') return !item.recebe || item.totalDias === 0;
      return true;
    });
  }, [linhasCalculadas, busca, filtroStatus]);

  // Linhas para impressão / pagamento (somente quem tem valor > 0)
  const linhasPagamento = useMemo(
    () => linhasCalculadas.filter(({ item }) => item.recebe && item.totalDias > 0 && item.totalPagar > 0),
    [linhasCalculadas]
  );

  // Salvar na nuvem
  const handleSalvar = () => {
    const parsedPadrao = parseFloat(String(valorPadraoInput).replace(',', '.'));
    const valorPadraoFinal = !isNaN(parsedPadrao) && parsedPadrao >= 0 ? parsedPadrao : valorPadraoAtual;

    const itensCompletos = {};
    const porFuncAtualizado = { ...(passagensConfig?.porFuncionario || {}) };

    linhasCalculadas.forEach(({ func, item }) => {
      itensCompletos[func.id] = {
        recebe: item.recebe,
        valorDia: item.valorDia,
        diasBase: item.diasBase,
        ajusteDias: item.ajusteDias,
        obs: item.obs
      };
      porFuncAtualizado[func.id] = {
        recebe: item.recebe,
        valorDia: item.valorDia
      };
    });

    salvarPassagens(
      {
        dataInicio: diaSegunda?.dataIso || weekInfo.dias[0].dataIso,
        dataFim: diaSexta?.dataIso || weekInfo.dias[weekInfo.dias.length - 1].dataIso,
        totalPago: Math.round(resumo.totalPagar * 100) / 100,
        valorPadraoDia: valorPadraoFinal,
        itens: itensCompletos
      },
      {
        valorPadraoDia: valorPadraoFinal,
        porFuncionario: porFuncAtualizado
      }
    );
  };

  // Exportar Excel (.xlsx)
  const exportarExcel = () => {
    const dados = linhasPagamento.map(({ func, item }, idx) => ({
      'Nº': idx + 1,
      'Colaborador': func.nome,
      'Cargo': func.cargo,
      'Valor/Dia (R$)': item.valorDia,
      'Dias Base (Seg-Sex)': item.diasBase,
      'Ajuste (+/-)': item.ajusteDias,
      'Total Dias': item.totalDias,
      'Observação / Motivo': item.obs || '-',
      'TOTAL PASSAGEM (R$)': item.totalPagar,
      'Chave PIX': func.pix || '',
      'Assinatura (De Acordo)': ''
    }));

    dados.push({
      'Nº': '',
      'Colaborador': 'TOTAL GERAL DE PASSAGENS',
      'Cargo': `${linhasPagamento.length} colaboradores`,
      'Valor/Dia (R$)': '',
      'Dias Base (Seg-Sex)': '',
      'Ajuste (+/-)': '',
      'Total Dias': resumo.totalDias,
      'Observação / Motivo': '',
      'TOTAL PASSAGEM (R$)': Math.round(resumo.totalPagar * 100) / 100,
      'Chave PIX': '',
      'Assinatura (De Acordo)': ''
    });

    const worksheet = XLSX.utils.json_to_sheet(dados);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Passagens Semanais');
    XLSX.writeFile(workbook, `Passagens_Nacional_${weekInfo.weekId}.xlsx`);
  };

  const handlePrint = () => {
    window.print();
  };

  // Atalho Ctrl+S para salvar Passagens rapidamente
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        handleSalvar();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div className="space-y-4">
      {/* Estilo exclusivo para impressão em modo Paisagem */}
      <style>{`
        @media print {
          @page {
            size: A4 landscape;
            margin: 8mm 8mm;
          }
          body {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .passagem-print-table {
            width: 100% !important;
            border-collapse: collapse !important;
          }
          .passagem-print-table thead {
            display: table-header-group !important;
          }
          .passagem-print-table tr {
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
        }
      `}</style>

      {/* ==================== TELA INTERATIVA (NO-PRINT) ==================== */}
      <div className="no-print space-y-4">
        {/* Cabeçalho e Navegador de Semanas */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <div className="flex items-center flex-wrap gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200 flex items-center gap-1">
                  <Bus className="w-3.5 h-3.5 text-indigo-600" /> Controle de Passagens Semanal
                </span>
                <span className="text-xs text-slate-400 font-bold">({weekInfo.weekId})</span>
                <span className="text-[11px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded border border-emerald-300">
                  📅 Base: 5 dias (Segunda a Sexta)
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-800 mt-1 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-indigo-600" />
                {diaSegunda?.dataFormatada} (Seg) até {diaSexta?.dataFormatada} (Sex)
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Use os botões <strong>+</strong> (trabalhou no fim de semana) ou <strong>-</strong> (faltou na semana anterior) para ajustar rapidamente cada colaborador.
              </p>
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
                className="px-2.5 py-1.5 border border-indigo-200 bg-indigo-50 text-indigo-700 rounded-lg text-xs font-medium hover:bg-indigo-100 transition"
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

          {/* Alerta de feriados nos dias úteis (Seg-Sex) */}
          {feriadosUteis.length > 0 && (
            <div className="mt-3 p-2.5 bg-amber-50 border border-amber-300 rounded-lg flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-amber-950 font-medium">
                <AlertCircle className="w-4 h-4 text-amber-700 flex-shrink-0" />
                <span>
                  🔔 <strong>Feriado entre Seg e Sex:</strong>{' '}
                  {feriadosUteis.map(d => `${d.label} (${d.dataFormatada} - ${d.feriado.nome})`).join(', ')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => aplicarDescontoFeriado(feriadosUteis.length)}
                className="px-2.5 py-1 bg-amber-200 hover:bg-amber-300 text-amber-950 rounded-md font-bold text-[11px] transition"
              >
                Descontar -{feriadosUteis.length}d de Todos
              </button>
            </div>
          )}

          {/* Cards de Resumo + Config Valor Padrão */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
              <div className="flex items-center justify-between text-slate-500 text-[11px] font-semibold">
                <span>Recebendo Passagem</span>
                <Users className="w-4 h-4 text-indigo-500" />
              </div>
              <div className="text-lg font-extrabold text-slate-800 mt-1">
                {resumo.colaboradoresRecebendo}{' '}
                <span className="text-xs font-medium text-slate-500">/ {funcionariosAtivos.length} ativos</span>
              </div>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
              <div className="flex items-center justify-between text-slate-500 text-[11px] font-semibold">
                <span>Total de Dias Pagos</span>
                <Calendar className="w-4 h-4 text-blue-500" />
              </div>
              <div className="text-lg font-extrabold text-slate-800 mt-1 flex items-baseline gap-2">
                <span>{resumo.totalDias} dias</span>
                {(resumo.totalExtrasDias > 0 || resumo.totalDescontosDias > 0) && (
                  <span className="text-[10px] font-mono font-bold">
                    {resumo.totalExtrasDias > 0 && <span className="text-emerald-700 mr-1">+{resumo.totalExtrasDias}d</span>}
                    {resumo.totalDescontosDias > 0 && <span className="text-rose-700">-{resumo.totalDescontosDias}d</span>}
                  </span>
                )}
              </div>
            </div>

            <div className="bg-indigo-50/70 p-3 rounded-xl border border-indigo-200">
              <div className="flex items-center justify-between text-indigo-900 text-[11px] font-bold">
                <span>Valor Padrão / Dia (Ida+Volta)</span>
                <Bus className="w-4 h-4 text-indigo-600" />
              </div>
              <div className="flex items-center gap-1.5 mt-1">
                <span className="text-xs font-bold text-indigo-700">R$</span>
                <input
                  type="text"
                  value={valorPadraoInput}
                  onChange={(e) => setValorPadraoInput(e.target.value)}
                  className="w-20 px-2 py-1 text-xs font-mono font-bold border border-indigo-300 rounded-md bg-white text-indigo-950 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="9,80"
                />
                <button
                  type="button"
                  onClick={aplicarValorPadraoTodos}
                  className="px-2 py-1 bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold rounded-md transition whitespace-nowrap"
                  title="Define esse valor diário para todos os colaboradores ativos"
                >
                  Aplicar a Todos
                </button>
              </div>
            </div>

            <div className="bg-emerald-50 p-3 rounded-xl border-2 border-emerald-400">
              <div className="flex items-center justify-between text-emerald-900 text-[11px] font-bold uppercase">
                <span>Total a Pagar (Semana)</span>
                <DollarSign className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-xl font-black text-emerald-800 mt-0.5 font-mono">
                {formatarMoeda(resumo.totalPagar)}
              </div>
            </div>
          </div>
        </div>

        {/* Barra de Ferramentas / Ações */}
        <div className="bg-white p-3 rounded-xl shadow-sm border border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
            <div className="relative flex-1 max-w-xs">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Buscar colaborador..."
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                className="w-full pl-8 pr-2 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <select
              value={filtroStatus}
              onChange={(e) => setFiltroStatus(e.target.value)}
              className="py-1.5 px-2.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="todos">Todos os Ativos ({funcionariosAtivos.length})</option>
              <option value="recebem">Recebendo Passagem ({resumo.colaboradoresRecebendo})</option>
              <option value="ajustados">Com Ajuste (+/-)</option>
              <option value="nao_recebem">Não Recebem (0 dias)</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={preencherPadrao5Dias}
              className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 rounded-lg text-xs font-semibold transition"
              title="Zera todos os ajustes e volta todos os ativos para 5 dias (Seg-Sex)"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Resetar 5 dias</span>
            </button>

            <button
              type="button"
              onClick={puxarFdsDoPonto}
              className="flex items-center gap-1 px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-lg text-xs font-bold transition"
              title="Soma automaticamente +1 ou +2 dias para quem lançou Sábado/Domingo na aba Fechamento Semanal"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              <span>Puxar FDS do Ponto</span>
            </button>

            <button
              type="button"
              onClick={exportarExcel}
              className="flex items-center gap-1 px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-lg text-xs font-semibold transition"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              <span>Excel</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-1 px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-300 rounded-lg text-xs font-bold transition"
            >
              <Printer className="w-3.5 h-3.5 text-blue-600" />
              <span>Imprimir</span>
            </button>

            <button
              type="button"
              onClick={handleSalvar}
              disabled={carregando}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-sm transition disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{carregando ? 'Salvando...' : 'Salvar Passagens'}</span>
            </button>
          </div>
        </div>

        {/* Grade Rápida com Cabeçalho Fixado */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-y-auto max-h-[calc(100vh-260px)] min-h-[420px]">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-900 text-white text-[10px] uppercase tracking-wider font-bold">
                <th className="sticky top-0 z-20 bg-slate-900 py-2.5 px-2 text-center w-9">Nº</th>
                <th className="sticky top-0 z-20 bg-slate-900 py-2.5 px-2 text-center w-14">Recebe</th>
                <th className="sticky top-0 z-20 bg-slate-900 py-2.5 px-2.5 min-w-[180px]">Colaborador</th>
                <th className="sticky top-0 z-20 bg-slate-900 py-2.5 px-2 text-center w-28">Valor / Dia (R$)</th>
                <th className="sticky top-0 z-20 bg-slate-900 py-2.5 px-2 text-center w-16">Base</th>
                <th className="sticky top-0 z-20 bg-slate-900 py-2.5 px-2 text-center w-36">Ajuste (+/- dias)</th>
                <th className="sticky top-0 z-20 bg-slate-900 py-2.5 px-2 text-center w-20">Total Dias</th>
                <th className="sticky top-0 z-20 bg-slate-900 py-2.5 px-2 min-w-[160px]">Observação / Motivo</th>
                <th className="sticky top-0 z-20 bg-slate-900 py-2.5 px-2.5 text-right w-28">Total a Pagar</th>
                <th className="sticky top-0 z-20 bg-slate-900 py-2.5 px-2.5 min-w-[140px]">Chave PIX</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {linhasFiltradas.length === 0 ? (
                <tr>
                  <td colSpan="10" className="py-10 text-center text-slate-400">
                    Nenhum colaborador encontrado para este filtro.
                  </td>
                </tr>
              ) : (
                linhasFiltradas.map(({ func, item, fds }, idx) => {
                  const rowBg = !item.recebe
                    ? 'bg-slate-100/70 opacity-65'
                    : item.ajusteDias > 0
                    ? 'bg-emerald-50/40 hover:bg-emerald-50/70'
                    : item.ajusteDias < 0
                    ? 'bg-rose-50/40 hover:bg-rose-50/70'
                    : idx % 2 === 0
                    ? 'bg-white hover:bg-indigo-50/30'
                    : 'bg-slate-50/60 hover:bg-indigo-50/30';

                  return (
                    <tr key={func.id} className={`transition-colors ${rowBg}`}>
                      {/* Nº */}
                      <td className="py-2 px-2 text-center font-mono text-[11px] font-bold text-slate-400">
                        {idx + 1}
                      </td>

                      {/* Toggle Recebe */}
                      <td className="py-2 px-2 text-center">
                        <input
                          type="checkbox"
                          checked={item.recebe}
                          onChange={(e) =>
                            atualizarItem(func.id, { recebe: e.target.checked }, true)
                          }
                          className="w-4 h-4 text-indigo-600 rounded cursor-pointer focus:ring-indigo-500"
                          title={item.recebe ? 'Desmarcar se não recebe passagem' : 'Marcar para receber passagem'}
                        />
                      </td>

                      {/* Nome & Cargo */}
                      <td className="py-2 px-2.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-slate-900 text-xs">{func.nome}</span>
                          {fds.diasFds > 0 && (
                            <span
                              className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300"
                              title="Possui registro de trabalho no fim de semana na aba Fechamento Semanal"
                            >
                              {fds.trabalhouSab && fds.trabalhouDom ? 'Ponto: Sáb+Dom' : fds.trabalhouSab ? 'Ponto: Sáb' : 'Ponto: Dom'}
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-500">{func.cargo}</div>
                      </td>

                      {/* Valor / Dia editável */}
                      <td className="py-2 px-2 text-center">
                        <input
                          type="number"
                          step="0.10"
                          min="0"
                          disabled={!item.recebe}
                          value={item.valorDia}
                          onChange={(e) =>
                            atualizarItem(
                              func.id,
                              { valorDia: parseFloat(e.target.value) || 0 },
                              true
                            )
                          }
                          className="w-20 px-2 py-1 text-center font-mono font-bold text-xs border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-slate-100"
                        />
                      </td>

                      {/* Base 5d */}
                      <td className="py-2 px-2 text-center font-mono font-semibold text-slate-500">
                        {item.recebe ? `${item.diasBase}d` : '-'}
                      </td>

                      {/* Ajuste Rápido - / + */}
                      <td className="py-2 px-2">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            disabled={!item.recebe || item.totalDias <= 0}
                            onClick={() => alterarAjuste(func.id, -1)}
                            className="w-7 h-7 flex items-center justify-center rounded-lg border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold transition disabled:opacity-40"
                            title="Retirar 1 dia (ex: falta na semana anterior)"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>

                          <span
                            className={`min-w-[38px] text-center font-mono font-extrabold text-xs px-1.5 py-1 rounded ${
                              item.ajusteDias > 0
                                ? 'bg-emerald-100 text-emerald-800'
                                : item.ajusteDias < 0
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {item.ajusteDias > 0 ? `+${item.ajusteDias}` : item.ajusteDias}
                          </span>

                          <button
                            type="button"
                            disabled={!item.recebe}
                            onClick={() => alterarAjuste(func.id, 1)}
                            className="w-7 h-7 flex items-center justify-center rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold transition disabled:opacity-40"
                            title="Adicionar 1 dia (ex: trabalhou no fim de semana)"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>

                          {item.ajusteDias !== 0 && (
                            <button
                              type="button"
                              onClick={() => atualizarItem(func.id, { ajusteDias: 0, obs: '' })}
                              className="p-1 text-slate-400 hover:text-slate-700"
                              title="Voltar para 5 dias"
                            >
                              <RotateCcw className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </td>

                      {/* Total Dias */}
                      <td className="py-2 px-2 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full font-mono font-extrabold text-xs ${
                            !item.recebe || item.totalDias === 0
                              ? 'bg-slate-200 text-slate-500'
                              : item.totalDias > 5
                              ? 'bg-emerald-600 text-white'
                              : item.totalDias < 5
                              ? 'bg-rose-600 text-white'
                              : 'bg-indigo-100 text-indigo-900'
                          }`}
                        >
                          {item.totalDias}d
                        </span>
                      </td>

                      {/* Motivo / Observação */}
                      <td className="py-2 px-2">
                        <input
                          type="text"
                          disabled={!item.recebe}
                          value={item.obs}
                          onChange={(e) => atualizarItem(func.id, { obs: e.target.value })}
                          placeholder={item.recebe ? 'Ex: FDS / Falta qua...' : 'Não recebe'}
                          className="w-full px-2 py-1 text-[11px] border border-slate-200 rounded-md bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:bg-slate-100"
                        />
                      </td>

                      {/* Total a Pagar */}
                      <td className="py-2 px-2.5 text-right font-mono font-black text-sm text-emerald-800">
                        {formatarMoeda(item.totalPagar)}
                      </td>

                      {/* Chave PIX */}
                      <td className="py-2 px-2.5 font-mono text-[11px] text-slate-600 truncate max-w-[180px]" title={func.pix || ''}>
                        {func.pix || <span className="text-slate-300 italic">Sem PIX</span>}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            <tfoot>
              <tr className="bg-slate-900 text-white font-bold text-xs">
                <td colSpan="6" className="py-2.5 px-3 text-right uppercase tracking-wider">
                  Total Geral ({resumo.colaboradoresRecebendo} colaboradores):
                </td>
                <td className="py-2.5 px-2 text-center font-mono text-amber-300">
                  {resumo.totalDias}d
                </td>
                <td className="py-2.5 px-2"></td>
                <td className="py-2.5 px-2.5 text-right font-mono text-sm font-black text-emerald-300">
                  {formatarMoeda(resumo.totalPagar)}
                </td>
                <td className="py-2.5 px-2.5"></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* ==================== VERSÃO PARA IMPRESSÃO (PAISAGEM COM ASSINATURA) ==================== */}
      <div className="print-only bg-white p-3">
        <div className="border-b-2 border-slate-900 pb-2 mb-2 flex items-end justify-between">
          <div>
            <h1 className="text-base font-black text-slate-900 uppercase">
              {empresa.nome || 'Nacional Indústria'} — Recibo Coletivo de Pagamento de Passagens
            </h1>
            <p className="text-[10px] text-slate-600">
              CNPJ: {empresa.cnpj || '-'} • Responsável: {empresa.responsavel || '-'}
            </p>
          </div>
          <div className="text-right text-[11px]">
            <div className="font-bold text-slate-900">
              Período: {diaSegunda?.dataCompleta} (Seg) a {diaSexta?.dataCompleta} (Sex)
            </div>
            <div className="text-slate-600 text-[10px]">
              Semana: {weekInfo.weekId} • Emitido em: {new Date().toLocaleDateString('pt-BR')}
            </div>
          </div>
        </div>

        <p className="text-[10px] text-slate-700 bg-slate-50 border border-slate-300 rounded px-2.5 py-1.5 mb-2.5">
          <strong>Declaração de Recebimento:</strong> Declaro ter recebido da empresa acima o valor discriminado em minha linha referente às passagens / vale-transporte do período informado, assinando ao lado em sinal de ciência e <strong>de acordo</strong>.
        </p>

        <table className="passagem-print-table w-full text-left text-[11px] border border-slate-500">
          <thead>
            <tr className="bg-slate-900 text-white text-[10px] uppercase font-bold">
              <th className="py-1.5 px-1 text-center border-r border-slate-700 w-[3%]">Nº</th>
              <th className="py-1.5 px-2 border-r border-slate-700 w-[20%]">Colaborador / Função</th>
              <th className="py-1.5 px-1.5 text-right border-r border-slate-700 w-[7%]">Vlr/Dia</th>
              <th className="py-1.5 px-1 text-center border-r border-slate-700 w-[4%]">Base</th>
              <th className="py-1.5 px-1 text-center border-r border-slate-700 w-[5%]">Ajuste</th>
              <th className="py-1.5 px-1 text-center border-r border-slate-700 w-[5%]">Dias</th>
              <th className="py-1.5 px-1.5 border-r border-slate-700 w-[12%]">Obs. / Motivo</th>
              <th className="py-1.5 px-1.5 text-right border-r border-slate-700 w-[8%]">Total (R$)</th>
              <th className="py-1.5 px-1.5 border-r border-slate-700 w-[15%]">Chave PIX</th>
              <th className="py-1.5 px-2 text-center w-[21%]">Assinatura (De acordo / Recebido)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-400">
            {linhasPagamento.map(({ func, item }, idx) => (
              <tr key={func.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/70'}>
                <td className="py-2.5 px-1 text-center font-mono text-[10px] border-r border-slate-400">{idx + 1}</td>
                <td className="py-2.5 px-2 border-r border-slate-400 leading-tight">
                  <div className="font-bold text-slate-900 text-[11px]">{func.nome}</div>
                  <div className="text-[9px] text-slate-600">{func.cargo}</div>
                </td>
                <td className="py-2.5 px-1.5 text-right font-mono text-[10px] border-r border-slate-400">{formatarMoeda(item.valorDia)}</td>
                <td className="py-2.5 px-1 text-center font-mono text-[10px] border-r border-slate-400">{item.diasBase}d</td>
                <td className="py-2.5 px-1 text-center font-mono text-[10px] font-bold border-r border-slate-400">
                  {item.ajusteDias > 0 ? `+${item.ajusteDias}` : item.ajusteDias === 0 ? '-' : item.ajusteDias}
                </td>
                <td className="py-2.5 px-1 text-center font-mono font-black text-[11px] border-r border-slate-400">{item.totalDias}d</td>
                <td className="py-2.5 px-1.5 text-[9.5px] text-slate-700 border-r border-slate-400">{item.obs || '-'}</td>
                <td className="py-2.5 px-1.5 text-right font-mono font-black text-[11px] text-slate-900 border-r border-slate-400">
                  {formatarMoeda(item.totalPagar)}
                </td>
                <td className="py-2.5 px-1.5 font-mono text-[9.5px] text-slate-800 border-r border-slate-400 break-all">
                  {func.pix || '-'}
                </td>
                <td className="py-2.5 px-3 align-bottom">
                  <div className="border-b border-slate-500 h-5 w-full"></div>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-slate-900 text-white font-bold">
              <td colSpan="5" className="py-2 px-2 text-right uppercase text-[10px]">
                Total Geral ({linhasPagamento.length} colaboradores):
              </td>
              <td className="py-2 px-1 text-center font-mono">{resumo.totalDias}d</td>
              <td className="py-2 px-1.5"></td>
              <td className="py-2 px-1.5 text-right font-mono font-black">{formatarMoeda(resumo.totalPagar)}</td>
              <td colSpan="2" className="py-2 px-2 text-center text-[10px] font-normal text-slate-300">
                Conferido / Pago
              </td>
            </tr>
          </tfoot>
        </table>

        <div className="mt-7 flex justify-around text-xs text-slate-700">
          <div className="w-64 text-center">
            <div className="border-t border-slate-700 pt-1 font-bold">Responsável pela Entrega / Conferência</div>
          </div>
          <div className="w-64 text-center">
            <div className="border-t border-slate-700 pt-1 font-bold">Autorização / Financeiro</div>
          </div>
        </div>
      </div>
    </div>
  );
}

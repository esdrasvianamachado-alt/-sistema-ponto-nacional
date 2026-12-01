import React, { useState } from 'react';
import { 
  formatarMoeda, 
  calcularPontoFuncionario, 
  formatarMinutos,
  DIAS_SEMANA 
} from '../utils/calculator';
import { 
  Printer, 
  ArrowLeft, 
  Users, 
  FileText
} from 'lucide-react';

export default function ReciboIndividualView({
  empresa,
  weekInfo,
  funcionarios,
  pontosSemana,
  funcionarioSelecionadoId,
  setFuncionarioSelecionadoId,
  voltarParaFechamento
}) {
  const [modoTodos, setModoTodos] = useState(false);

  const funcionariosAtivos = funcionarios.filter(f => f.ativo !== false);
  const funcionarioAtual = funcionariosAtivos.find(f => f.id === funcionarioSelecionadoId) || funcionariosAtivos[0];

  const handlePrint = (imprimirTodos = false) => {
    if (imprimirTodos) {
      setModoTodos(true);
      setTimeout(() => {
        window.print();
      }, 150);
    } else {
      setModoTodos(false);
      setTimeout(() => {
        window.print();
      }, 150);
    }
  };

  const renderReciboCard = (func, isPrintAll = false) => {
    const reg = pontosSemana[func.id] || { dias: {}, adicional: 0, descontoVale: 0 };
    const calc = calcularPontoFuncionario(func, reg, weekInfo.dias);

    return (
      <div 
        key={func.id} 
        className={`bg-white rounded-lg shadow-sm border border-slate-300 p-5 max-w-3xl mx-auto text-slate-800 text-xs ${
          isPrintAll ? 'page-break mb-6 print:mb-0 print:border-none print:shadow-none print:p-0' : 'print:border-none print:shadow-none print:p-0'
        }`}
      >
        {/* Cabeçalho Compacto */}
        <div className="border-b-2 border-slate-900 pb-2 mb-3">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-blue-800 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200">
                Espelho de Ponto & Recibo de Pagamento Semanal
              </span>
              <h2 className="text-lg font-black text-slate-900 uppercase mt-0.5 leading-tight">
                {empresa.nome || 'NACIONAL INDÚSTRIA'}
              </h2>
              <p className="text-[10px] text-slate-500">
                CNPJ: {empresa.cnpj || '00.000.000/0001-00'} • {empresa.cidade || 'Serra - ES'} • Resp: {empresa.responsavel || 'Administração'}
              </p>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-slate-500 block">Semana: {weekInfo.weekId}</span>
              <span className="text-xs font-black text-slate-900">
                {weekInfo.dias[0].dataFormatada} a {weekInfo.dias[6].dataFormatada}
              </span>
            </div>
          </div>
        </div>

        {/* Dados do Colaborador (Sem exibir taxa ou cálculo de hora extra) */}
        <div className="bg-slate-50 rounded border border-slate-200 p-2.5 mb-3 grid grid-cols-3 gap-2 text-[11px]">
          <div>
            <span className="text-slate-500 block text-[10px]">Colaborador:</span>
            <span className="font-bold text-slate-900 text-xs">{func.nome}</span>
          </div>
          <div>
            <span className="text-slate-500 block text-[10px]">Função:</span>
            <span className="font-semibold text-slate-800">{func.cargo}</span>
          </div>
          <div>
            <span className="text-slate-500 block text-[10px]">Chave PIX:</span>
            <span className="font-mono font-bold text-slate-800">{func.pix || 'Em dinheiro / Cheque'}</span>
          </div>
        </div>

        {/* Tabela do Espelho de Ponto (Segunda a Domingo - Altura Otimizada para Caber em 1 Folha) */}
        <div className="mb-3">
          <table className="w-full text-left text-[11px] border border-slate-300 border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-800 font-bold border-b border-slate-300 text-[10px] uppercase">
                <th className="py-1 px-2">Dia</th>
                <th className="py-1 px-2">Data</th>
                <th className="py-1 px-2 text-center">Entrada</th>
                <th className="py-1 px-2 text-center">Saída</th>
                <th className="py-1 px-2 text-center">Desconto</th>
                <th className="py-1 px-2 text-center font-bold">Horas Trabalhadas</th>
                <th className="py-1 px-2 text-right">Valor do Dia</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {calc.detalheDias.map((d) => {
                const diaInfo = weekInfo.dias.find(item => item.key === d.diaKey) || {};
                const isFeriado = Boolean(diaInfo.feriado);
                const isFimDeSemana = d.isSabado || d.isDomingo;

                return (
                  <tr key={d.diaKey} className={isFeriado ? 'bg-rose-50/40' : isFimDeSemana ? 'bg-amber-50/30' : ''}>
                    <td className="py-1 px-2 font-bold text-slate-900">
                      {diaInfo.label || d.diaKey}
                      {isFeriado && <span className="text-[9px] text-rose-700 ml-1">({diaInfo.feriado.nome})</span>}
                    </td>
                    <td className="py-1 px-2 text-slate-600 font-mono text-[10px]">
                      {diaInfo.dataFormatada || '-'}
                    </td>
                    <td className="py-1 px-2 text-center font-mono font-bold text-slate-800">
                      {d.entrada || '-'}
                    </td>
                    <td className="py-1 px-2 text-center font-mono font-bold text-slate-800">
                      {d.saida || '-'}
                    </td>
                    <td className="py-1 px-2 text-center font-mono text-slate-500">
                      {d.trabalhou && d.descontoMinutos > 0 ? `-${formatarMinutos(d.descontoMinutos)}` : '-'}
                    </td>
                    <td className="py-1 px-2 text-center font-mono font-bold text-blue-900">
                      {d.trabalhou ? d.horasFormatadas : '-'}
                    </td>
                    <td className="py-1 px-2 text-right font-mono font-bold text-slate-900">
                      {d.trabalhou ? formatarMoeda(d.valorDia) : 'R$ 0,00'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-slate-100 font-bold text-slate-900 border-t border-slate-300">
                <td colSpan="5" className="py-1 px-2 uppercase text-[10px]">Totais de Horas na Semana:</td>
                <td className="py-1 px-2 text-center font-mono text-blue-900 font-black">{calc.totalHorasSemanaFormatada}</td>
                <td className="py-1 px-2 text-right font-mono text-slate-900 font-black">
                  {formatarMoeda(calc.subtotalBruto)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Resumo Financeiro Compacto */}
        <div className="bg-slate-50 rounded border border-slate-200 p-2.5 mb-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
            <div>
              <span className="text-slate-500 block text-[10px]">Subtotal Bruto:</span>
              <span className="font-mono font-bold text-slate-900">{formatarMoeda(calc.subtotalBruto)}</span>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px]">Adicionais / Bônus:</span>
              <span className="font-mono font-semibold text-emerald-700">
                {calc.adicionalBonificacao > 0 ? `+ ${formatarMoeda(calc.adicionalBonificacao)}` : 'R$ 0,00'}
              </span>
            </div>
            <div>
              <span className="text-rose-700 block text-[10px] font-bold">(-) Vales / Adiantamentos:</span>
              <span className="font-mono font-bold text-rose-700">
                {calc.descontoVale > 0 ? `- ${formatarMoeda(calc.descontoVale)}` : 'R$ 0,00'}
              </span>
            </div>
            <div className="bg-emerald-100/90 border border-emerald-300 rounded px-2 py-1 text-right">
              <span className="text-[10px] font-extrabold text-emerald-950 uppercase block">LÍQUIDO A PAGAR:</span>
              <span className="font-mono font-black text-sm text-emerald-950">{formatarMoeda(calc.totalLiquido)}</span>
            </div>
          </div>
        </div>

        {/* Termo de Quitação & Assinatura (Fica na mesma folha perfeitamente) */}
        <div className="border border-slate-200 rounded p-2.5 bg-white text-[10px] text-slate-600 space-y-3">
          <p className="leading-snug text-justify">
            Declaro ter recebido de <strong className="text-slate-900">{empresa.nome || 'NACIONAL INDÚSTRIA'}</strong> a quantia líquida de <strong className="text-slate-900 font-mono">{formatarMoeda(calc.totalLiquido)}</strong> referente aos serviços prestados e horas apuradas no espelho acima durante o período de <strong>{weekInfo.dias[0].dataFormatada}</strong> a <strong>{weekInfo.dias[6].dataFormatada}</strong>, dando plena quitação da semana.
          </p>

          <div className="pt-3 flex justify-between items-end">
            <div className="text-slate-500 text-[10px]">
              Data: ____/____/________
            </div>
            <div className="text-center w-60">
              <div className="border-t border-slate-800 pt-0.5 font-bold text-slate-900 text-[11px]">
                {func.nome}
              </div>
              <div className="text-[9px] text-slate-500">Assinatura do Colaborador</div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Barra de Ações (Oculta na impressão) */}
      <div className="no-print bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center space-x-3 w-full md:w-auto">
          <button
            onClick={voltarParaFechamento}
            className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-700 transition"
            title="Voltar ao Apontamento"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-lg font-bold text-slate-800">Recibo & Espelho de Ponto Individual</h2>
            <p className="text-xs text-slate-500">
              Formatado para caber estritamente em <strong>1 única folha A4</strong> por funcionário.
            </p>
          </div>
        </div>

        {/* Seletor e Impressão */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end">
          <select
            value={funcionarioAtual?.id || ''}
            onChange={(e) => {
              setModoTodos(false);
              setFuncionarioSelecionadoId(e.target.value);
            }}
            className="text-xs font-medium border border-slate-300 rounded-lg px-3 py-2 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 max-w-xs"
          >
            {funcionariosAtivos.map((f, i) => (
              <option key={f.id} value={f.id}>
                {i + 1}. {f.nome} ({f.cargo})
              </option>
            ))}
          </select>

          <button
            onClick={() => handlePrint(false)}
            className="flex items-center space-x-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-semibold transition"
          >
            <Printer className="w-4 h-4 text-slate-600" />
            <span>Imprimir Este Recibo (1 Folha)</span>
          </button>

          <button
            onClick={() => handlePrint(true)}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-sm transition"
            title="Imprime cada recibo em 1 página individual para TODOS os colaboradores"
          >
            <Users className="w-4 h-4" />
            <span>Imprimir TODOS ({funcionariosAtivos.length})</span>
          </button>
        </div>
      </div>

      {modoTodos ? (
        <div className="space-y-6">
          <div className="no-print bg-blue-50 border border-blue-200 p-3 rounded-lg text-xs text-blue-800 flex items-center justify-between">
            <span>Visualizando todos os {funcionariosAtivos.length} recibos configurados para 1 folha cada.</span>
            <button
              onClick={() => setModoTodos(false)}
              className="text-blue-600 hover:underline font-bold"
            >
              Voltar para visualização individual
            </button>
          </div>
          {funcionariosAtivos.map(func => renderReciboCard(func, true))}
        </div>
      ) : (
        funcionarioAtual && renderReciboCard(funcionarioAtual, false)
      )}
    </div>
  );
}

import React from 'react';
import { 
  formatarMoeda, 
  calcularPontoFuncionario, 
  consolidarFolhaSemanal 
} from '../utils/calculator';
import { 
  Printer, 
  FileSpreadsheet, 
  ArrowLeft,
  LayoutTemplate,
  Users,
  Clock,
  DollarSign,
  TrendingUp,
  Receipt
} from 'lucide-react';
import * as XLSX from 'xlsx';

export default function FolhaGeralView({
  empresa,
  weekInfo,
  funcionarios,
  pontosSemana,
  voltarParaFechamento
}) {
  const { listaCalculada, resumo } = consolidarFolhaSemanal(funcionarios, pontosSemana, weekInfo.dias);

  const funcionariosFolha = listaCalculada.filter(item => item.totalDiasTrabalhados > 0 || item.totalLiquido > 0);

  const handlePrint = () => {
    window.print();
  };

  const exportarExcel = () => {
    const dados = funcionariosFolha.map((item, index) => ({
      'Nº': index + 1,
      'Nome do Funcionário': item.nome,
      'Cargo / Função': item.cargo,
      'Dias Normais': item.diasNormaisTrabalhados,
      'Sábado': item.trabalhouSabado ? 'Sim' : 'Não',
      'Domingo': item.trabalhouDomingo ? 'Sim' : 'Não',
      'Total Dias': item.totalDiasTrabalhados,
      'Total Horas': item.totalHorasSemanaFormatada,
      'Horas Normais': item.totalHorasNormaisFormatada,
      'Horas Extras': item.totalHorasExtrasFormatada,
      'Valor Diárias Normais (R$)': item.subtotalDiasNormais,
      'Valor Sábado/Dom (R$)': item.subtotalSabado + item.subtotalDomingo,
      'Valor Horas Extras (R$)': item.subtotalHorasExtras,
      'Bônus / Adicional (R$)': item.adicionalBonificacao,
      'Vales Descontados (R$)': item.descontoVale,
      'VALOR TOTAL A PAGAR (R$)': item.totalLiquido,
      'Chave PIX': item.pix || ''
    }));

    // Linha de total
    dados.push({
      'Nº': '',
      'Nome do Funcionário': 'TOTAL GERAL',
      'Cargo / Função': '',
      'Dias Normais': '',
      'Sábado': '',
      'Domingo': '',
      'Total Dias': resumo.totalDiasTrabalhados,
      'Total Horas': resumo.totalHorasFormatadas,
      'Horas Normais': resumo.totalHorasNormaisFormatadas,
      'Horas Extras': resumo.totalHorasExtrasFormatadas,
      'Valor Diárias Normais (R$)': '',
      'Valor Sábado/Dom (R$)': '',
      'Valor Horas Extras (R$)': resumo.totalHorasExtrasValor,
      'Bônus / Adicional (R$)': resumo.totalAdicionais,
      'Vales Descontados (R$)': resumo.totalValesDescontos,
      'VALOR TOTAL A PAGAR (R$)': resumo.totalLiquidoFolha,
      'Chave PIX': ''
    });

    const ws = XLSX.utils.json_to_sheet(dados);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Folha_Semanal');
    XLSX.writeFile(wb, `Folha_Semanal_${weekInfo.weekId}.xlsx`);
  };

  return (
    <div className="space-y-6">
      {/* Estilos específicos para Impressão em Modo Paisagem (A4 Landscape) */}
      <style dangerouslySetInnerHTML={{ __html: `
        @page {
          size: A4 landscape;
          margin: 8mm 6mm 8mm 6mm;
        }
        @media print {
          html, body {
            background: #ffffff !important;
            color: #0f172a !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          .no-print {
            display: none !important;
          }
          .print-paisagem {
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            background: transparent !important;
            box-shadow: none !important;
            border: none !important;
          }
          table {
            page-break-inside: auto;
            border-collapse: collapse !important;
            width: 100% !important;
          }
          thead {
            display: table-header-group !important;
          }
          tfoot {
            display: table-footer-group !important;
          }
          tr {
            page-break-inside: avoid !important;
            page-break-after: auto !important;
          }
          td, th {
            border: 1px solid #cbd5e1 !important;
          }
        }
      `}} />

      {/* Barra de Ações Superior (Não sai na impressão) */}
      <div className="no-print bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <button
            onClick={voltarParaFechamento}
            className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-700 transition"
            title="Voltar ao Apontamento"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <span>Folha Geral de Pagamento Semanal</span>
              <span className="text-xs bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full border border-emerald-300 flex items-center gap-1">
                <LayoutTemplate className="w-3.5 h-3.5" />
                Modo Paisagem (A4 Deitado)
              </span>
            </h2>
            <p className="text-xs text-slate-500">
              Formatada e otimizada para impressão em folha horizontal com todos os valores, horas e chaves PIX.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={exportarExcel}
            className="flex items-center space-x-1.5 px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-lg text-xs font-semibold transition"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Exportar Excel</span>
          </button>

          <button
            onClick={handlePrint}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow transition"
          >
            <Printer className="w-4 h-4" />
            <span>Imprimir em Modo Paisagem</span>
          </button>
        </div>
      </div>

      {/* Relatório Impresso / Visual da Folha em Modo Paisagem */}
      <div className="print-paisagem bg-white rounded-xl shadow-sm border border-slate-200 p-6 sm:p-8 print:p-0 print:border-none print:shadow-none">
        
        {/* Cabeçalho Oficial da Empresa */}
        <div className="border-b-2 border-slate-900 pb-3 mb-4">
          <div className="flex justify-between items-start">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] bg-slate-900 text-white font-extrabold px-2 py-0.5 rounded uppercase tracking-wider">
                  Folha Semanal Oficial
                </span>
                <span className="text-xs font-mono font-bold text-slate-500">
                  Semana: {weekInfo.weekId}
                </span>
              </div>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight uppercase mt-1">
                {empresa.nome || 'NACIONAL INDÚSTRIA'}
              </h1>
              <div className="text-xs text-slate-600 mt-0.5 flex flex-wrap gap-4 font-medium">
                <span><strong>CNPJ:</strong> {empresa.cnpj || '42.190.391/0001-02'}</span>
                <span><strong>Município:</strong> {empresa.cidade || 'Serra - ES'}</span>
                <span><strong>Responsável / Pagador:</strong> {empresa.responsavel || 'Marcelo Esteves'}</span>
              </div>
            </div>

            <div className="text-right">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Período de Apontamento</span>
              <span className="text-sm font-black text-blue-900 block mt-0.5">
                {weekInfo.dias[0].dataCompleta} a {weekInfo.dias[6]?.dataCompleta || weekInfo.dias[5]?.dataCompleta}
              </span>
              <span className="text-[10px] text-slate-500 font-mono mt-0.5 block">
                Emissão: {new Date().toLocaleDateString('pt-BR')} às {new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          </div>
        </div>

        {/* Resumo Financeiro Consolidado em Cards (Aparece na tela e na impressão) */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 mb-4 text-xs">
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 flex items-center gap-2">
            <div className="w-7 h-7 rounded bg-blue-100 text-blue-800 flex items-center justify-center font-bold text-xs">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase text-slate-500">Colaboradores</div>
              <div className="text-sm font-black text-slate-900">{funcionariosFolha.length} Ativos</div>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 flex items-center gap-2">
            <div className="w-7 h-7 rounded bg-indigo-100 text-indigo-800 flex items-center justify-center font-bold text-xs">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase text-slate-500">Total Horas</div>
              <div className="text-sm font-black text-slate-900">{resumo.totalHorasFormatadas}</div>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 flex items-center gap-2">
            <div className="w-7 h-7 rounded bg-amber-100 text-amber-800 flex items-center justify-center font-bold text-xs">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase text-slate-500">Horas Extras</div>
              <div className="text-sm font-black text-amber-900">{formatarMoeda(resumo.totalHorasExtrasValor)}</div>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 flex items-center gap-2">
            <div className="w-7 h-7 rounded bg-rose-100 text-rose-800 flex items-center justify-center font-bold text-xs">
              <Receipt className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase text-slate-500">Vales / Descontos</div>
              <div className="text-sm font-black text-rose-800">
                {resumo.totalValesDescontos > 0 ? `-${formatarMoeda(resumo.totalValesDescontos)}` : 'R$ 0,00'}
              </div>
            </div>
          </div>

          <div className="col-span-2 sm:col-span-1 bg-emerald-50 border-2 border-emerald-400 rounded-lg p-2.5 flex items-center gap-2 shadow-sm">
            <div className="w-7 h-7 rounded bg-emerald-600 text-white flex items-center justify-center font-bold text-xs">
              <DollarSign className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] font-black uppercase text-emerald-900">Total Líquido</div>
              <div className="text-sm font-black text-emerald-800">{formatarMoeda(resumo.totalLiquidoFolha)}</div>
            </div>
          </div>
        </div>

        {/* Tabela de Fechamento Paisagem (Diagramada para A4 Horizontal) */}
        <div className="overflow-x-auto w-full">
          <table className="w-full text-left text-[11px] border-collapse table-fixed">
            <thead>
              <tr className="bg-slate-900 text-white uppercase font-bold text-[9px] tracking-wider border border-slate-900">
                <th className="py-2 px-1 text-center w-[3%] border-r border-slate-700">Nº</th>
                <th className="py-2 px-2 w-[18%] border-r border-slate-700">Colaborador</th>
                <th className="py-2 px-1.5 w-[13%] border-r border-slate-700">Função / Cargo</th>
                <th className="py-2 px-1 text-center w-[6%] border-r border-slate-700">Dias Trab.</th>
                <th className="py-2 px-1 text-center w-[7%] border-r border-slate-700">Horas Norm.</th>
                <th className="py-2 px-1 text-center w-[7%] border-r border-slate-700">Horas Ext.</th>
                <th className="py-2 px-1 text-center w-[7%] border-r border-slate-700">Total Horas</th>
                <th className="py-2 px-1.5 text-right w-[9%] border-r border-slate-700">Diárias (R$)</th>
                <th className="py-2 px-1.5 text-right w-[8%] border-r border-slate-700">Extras (R$)</th>
                <th className="py-2 px-1.5 text-right w-[7%] border-r border-slate-700">Vales (R$)</th>
                <th className="py-2 px-2 text-right w-[10%] border-r border-slate-700 bg-slate-800 text-emerald-300 font-extrabold">
                  LÍQUIDO (R$)
                </th>
                <th className="py-2 px-2 w-[11%]">Chave PIX</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300 text-[10px]">
              {funcionariosFolha.length === 0 ? (
                <tr>
                  <td colSpan="12" className="py-8 text-center text-slate-400">
                    Nenhum colaborador com apontamento nesta semana. Preencha o ponto no Fechamento Semanal.
                  </td>
                </tr>
              ) : (
                funcionariosFolha.map((item, idx) => {
                  const isEven = idx % 2 === 0;
                  return (
                    <tr 
                      key={item.funcionarioId} 
                      className={`border-b border-slate-300 transition-colors ${
                        isEven ? 'bg-white' : 'bg-slate-50/80'
                      }`}
                    >
                      {/* Nº */}
                      <td className="py-1.5 px-1 text-center font-mono font-bold text-slate-500 border-r border-slate-300">
                        {idx + 1}
                      </td>

                      {/* Nome do Colaborador */}
                      <td className="py-1.5 px-2 font-bold text-slate-900 border-r border-slate-300 truncate" title={item.nome}>
                        {item.nome}
                      </td>

                      {/* Função / Cargo */}
                      <td className="py-1.5 px-1.5 text-slate-600 border-r border-slate-300 truncate" title={item.cargo}>
                        {item.cargo}
                      </td>

                      {/* Dias Trabalhados */}
                      <td className="py-1.5 px-1 text-center font-medium border-r border-slate-300 whitespace-nowrap">
                        <span className="font-bold text-slate-800">{item.totalDiasTrabalhados}d</span>
                        {(item.trabalhouSabado || item.trabalhouDomingo) && (
                          <span className="text-[8px] text-amber-800 font-semibold block leading-tight">
                            {item.trabalhouSabado ? '+Sáb ' : ''}{item.trabalhouDomingo ? '+Dom' : ''}
                          </span>
                        )}
                      </td>

                      {/* Horas Normais */}
                      <td className="py-1.5 px-1 text-center font-mono text-slate-700 border-r border-slate-300">
                        {item.totalHorasNormaisFormatada}
                      </td>

                      {/* Horas Extras */}
                      <td className="py-1.5 px-1 text-center font-mono font-bold text-amber-800 border-r border-slate-300">
                        {item.totalMinutosExtras > 0 ? item.totalHorasExtrasFormatada : '-'}
                      </td>

                      {/* Total Horas */}
                      <td className="py-1.5 px-1 text-center font-mono font-bold text-slate-900 border-r border-slate-300">
                        {item.totalHorasSemanaFormatada}
                      </td>

                      {/* Valor Diárias */}
                      <td className="py-1.5 px-1.5 text-right font-mono text-slate-800 border-r border-slate-300">
                        {formatarMoeda(item.subtotalDiasNormais + item.subtotalSabado + item.subtotalDomingo)}
                      </td>

                      {/* Valor Horas Extras */}
                      <td className="py-1.5 px-1.5 text-right font-mono font-bold text-amber-800 border-r border-slate-300">
                        {item.subtotalHorasExtras > 0 ? formatarMoeda(item.subtotalHorasExtras) : '-'}
                      </td>

                      {/* Vales Descontados */}
                      <td className="py-1.5 px-1.5 text-right font-mono text-rose-700 border-r border-slate-300">
                        {item.descontoVale > 0 ? `-${formatarMoeda(item.descontoVale)}` : '-'}
                      </td>

                      {/* Líquido a Pagar */}
                      <td className="py-1.5 px-2 text-right font-mono font-black text-slate-950 bg-slate-100/90 text-[11px] border-r border-slate-300">
                        {formatarMoeda(item.totalLiquido)}
                      </td>

                      {/* Chave PIX */}
                      <td className="py-1.5 px-2 text-slate-800 font-mono text-[9px] truncate" title={item.pix || 'Não informada'}>
                        {item.pix || '-'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>

            {/* Linha de Totais Gerais da Empresa */}
            <tfoot>
              <tr className="bg-slate-900 text-white font-bold text-[10px] border-t-2 border-slate-950">
                <td colSpan="3" className="py-2.5 px-2 uppercase tracking-wider text-left border-r border-slate-800">
                  TOTAIS CONSOLIDADOS ({funcionariosFolha.length} Colaboradores)
                </td>
                <td className="py-2.5 px-1 text-center font-mono border-r border-slate-800">
                  {resumo.totalDiasTrabalhados} dias
                </td>
                <td className="py-2.5 px-1 text-center font-mono border-r border-slate-800">
                  {resumo.totalHorasNormaisFormatadas}
                </td>
                <td className="py-2.5 px-1 text-center font-mono text-amber-300 border-r border-slate-800">
                  {resumo.totalHorasExtrasFormatadas}
                </td>
                <td className="py-2.5 px-1 text-center font-mono text-emerald-300 font-black border-r border-slate-800">
                  {resumo.totalHorasFormatadas}
                </td>
                <td className="py-2.5 px-1.5 text-right font-mono border-r border-slate-800">
                  {formatarMoeda(resumo.totalBruto - resumo.totalHorasExtrasValor)}
                </td>
                <td className="py-2.5 px-1.5 text-right font-mono text-amber-300 font-extrabold border-r border-slate-800">
                  {formatarMoeda(resumo.totalHorasExtrasValor)}
                </td>
                <td className="py-2.5 px-1.5 text-right font-mono text-rose-300 border-r border-slate-800">
                  {resumo.totalValesDescontos > 0 ? `-${formatarMoeda(resumo.totalValesDescontos)}` : 'R$ 0,00'}
                </td>
                <td className="py-2.5 px-2 text-right font-mono text-xs text-emerald-300 font-black bg-slate-950 border-r border-slate-800">
                  {formatarMoeda(resumo.totalLiquidoFolha)}
                </td>
                <td className="py-2.5 px-2 text-[9px] text-slate-400 font-normal">
                  Total Líquido Semanal
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Rodapé Oficial para Assinaturas e Conferência */}
        <div className="mt-8 pt-6 border-t border-slate-300 grid grid-cols-2 gap-8 text-xs text-slate-700">
          <div>
            <div className="font-bold text-slate-800 mb-1">Declaração de Conformidade:</div>
            <p className="text-[10px] text-slate-500 leading-relaxed">
              Certifico que os apontamentos de ponto, diárias, adicionais de horas extras e descontos acima relacionados refletem fielmente as jornadas realizadas na semana {weekInfo.weekId}.
            </p>
            <div className="mt-6 text-[10px] text-slate-500">
              Gerado pelo Sistema PontoFácil Nacional • {new Date().toLocaleDateString('pt-BR')} às {new Date().toLocaleTimeString('pt-BR')}
            </div>
          </div>

          <div className="flex flex-col items-end justify-between">
            <div className="w-72 text-center">
              <div className="border-b border-slate-800 pb-1 mb-1"></div>
              <span className="font-bold text-slate-900 text-[11px] uppercase block">
                {empresa.responsavel || 'Administração / Mestre de Obras'}
              </span>
              <span className="text-[10px] text-slate-500 block">
                {empresa.nome || 'Nacional Indústria'} • Pagador Responsável
              </span>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

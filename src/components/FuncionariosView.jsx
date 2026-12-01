import React, { useState } from 'react';
import { formatarMoeda, calcularDiariaAjustada } from '../utils/calculator';
import { 
  Users, 
  UserPlus, 
  Edit, 
  Trash2, 
  Search, 
  Sparkles,
  DollarSign
} from 'lucide-react';

export default function FuncionariosView({
  funcionarios,
  salvarFuncionario,
  excluirFuncionario
}) {
  const [busca, setBusca] = useState('');
  const [modalAberto, setModalAberto] = useState(false);
  const [funcionarioEditando, setFuncionarioEditando] = useState(null);

  // Form state
  const [form, setForm] = useState({
    nome: '',
    cargo: '',
    tipoRemuneracao: 'diaria',
    valorDiaria: 250,
    percentualExtraSemana: 50,
    percentualExtraFimSemana: 50,
    percentualExtra: 50,
    valorSabado: 375,
    cargaHorariaPadrao: 8,
    pix: '',
    ativo: true
  });

  const abrirNovo = () => {
    setFuncionarioEditando(null);
    const vDiaria = 250;
    const pSemana = 50;
    const pFimSemana = 50;
    const vSabado = calcularDiariaAjustada(vDiaria, pFimSemana);

    setForm({
      nome: '',
      cargo: '',
      tipoRemuneracao: 'diaria',
      valorDiaria: vDiaria,
      percentualExtraSemana: pSemana,
      percentualExtraFimSemana: pFimSemana,
      percentualExtra: pSemana,
      valorSabado: vSabado,
      cargaHorariaPadrao: 8,
      pix: '',
      ativo: true
    });
    setModalAberto(true);
  };

  const abrirEdicao = (func) => {
    setFuncionarioEditando(func);
    const vDiaria = parseFloat(func.valorDiaria) || 0;
    const pSemana = parseFloat(func.percentualExtraSemana) || parseFloat(func.percentualExtra) || 50;
    const pFimSemana = parseFloat(func.percentualExtraFimSemana) || parseFloat(func.percentualExtra) || 50;
    const vSabadoCalculado = calcularDiariaAjustada(vDiaria, pFimSemana);
    const vSabado = (Number(func.valorSabado) > 0 && Number(func.valorSabado) !== vDiaria)
      ? Number(func.valorSabado)
      : vSabadoCalculado;

    setForm({
      ...func,
      valorDiaria: vDiaria,
      percentualExtraSemana: pSemana,
      percentualExtraFimSemana: pFimSemana,
      percentualExtra: pSemana,
      valorSabado: vSabado,
      cargaHorariaPadrao: func.cargaHorariaPadrao || 8,
      pix: func.pix || '',
      ativo: func.ativo !== false
    });
    setModalAberto(true);
  };

  // Quando altera a Diária ou a Porcentagem de Fim de Semana, ajusta automaticamente a Diária de Sábado/Feriado
  const handleDiariaChange = (novoValor) => {
    const vDiaria = parseFloat(novoValor) || 0;
    const pFimSemana = parseFloat(form.percentualExtraFimSemana) || 50;
    const vAjustado = calcularDiariaAjustada(vDiaria, pFimSemana);
    setForm(prev => ({
      ...prev,
      valorDiaria: novoValor,
      valorSabado: vAjustado
    }));
  };

  const handlePercentualExtraSemanaChange = (novoPercentual) => {
    const pSemana = parseFloat(novoPercentual) || 50;
    setForm(prev => ({
      ...prev,
      percentualExtraSemana: pSemana,
      percentualExtra: pSemana
    }));
  };

  const handlePercentualExtraFimSemanaChange = (novoPercentual) => {
    const pFimSemana = parseFloat(novoPercentual) || 50;
    const vDiaria = parseFloat(form.valorDiaria) || 0;
    const vAjustado = calcularDiariaAjustada(vDiaria, pFimSemana);
    setForm(prev => ({
      ...prev,
      percentualExtraFimSemana: pFimSemana,
      valorSabado: vAjustado
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.nome.trim()) {
      alert("Por favor, informe o nome do funcionário.");
      return;
    }

    const pSemana = parseFloat(form.percentualExtraSemana) || 50;
    const pFimSemana = parseFloat(form.percentualExtraFimSemana) || 50;
    const vDiaria = parseFloat(form.valorDiaria) || 0;

    const payload = {
      ...(funcionarioEditando ? { id: funcionarioEditando.id } : {}),
      nome: form.nome.trim(),
      cargo: form.cargo.trim() || 'Colaborador',
      tipoRemuneracao: form.tipoRemuneracao || 'diaria',
      valorDiaria: vDiaria,
      percentualExtra: pSemana,
      percentualExtraSemana: pSemana,
      percentualExtraFimSemana: pFimSemana,
      valorSabado: parseFloat(form.valorSabado) || calcularDiariaAjustada(vDiaria, pFimSemana),
      cargaHorariaPadrao: parseFloat(form.cargaHorariaPadrao) || 8,
      pix: form.pix.trim(),
      ativo: Boolean(form.ativo)
    };

    salvarFuncionario(payload);
    setModalAberto(false);
  };

  const handleDelete = (func) => {
    if (window.confirm(`Tem certeza que deseja excluir o funcionário "${func.nome}"?`)) {
      excluirFuncionario(func.id);
    }
  };

  // Filtragem
  const filtrados = funcionarios.filter(f => 
    f.nome.toLowerCase().includes(busca.toLowerCase()) || 
    f.cargo.toLowerCase().includes(busca.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Barra de Ações */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <Users className="w-6 h-6 text-blue-600" />
            Quadro de Funcionários ({funcionarios.length} cadastrados)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Ao definir a porcentagem de hora extra (50%, 70%, 100%), o valor da diária de sábado, domingo e feriado é ajustado automaticamente.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={abrirNovo}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-sm transition"
          >
            <UserPlus className="w-4 h-4" />
            <span>Novo Funcionário</span>
          </button>
        </div>
      </div>

      {/* Busca e Lista */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar colaborador por nome ou cargo..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="text-xs text-slate-500">
            Mostrando <strong>{filtrados.length}</strong> colaboradores
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-700 uppercase font-bold text-[10px] tracking-wider border-b border-slate-200">
                <th className="py-3 px-3 w-10 text-center">Nº</th>
                <th className="py-3 px-3">Nome do Colaborador</th>
                <th className="py-3 px-3">Cargo / Função</th>
                <th className="py-3 px-3 text-right">Diária Normal</th>
                <th className="py-3 px-3 text-center">% HE Semana</th>
                <th className="py-3 px-3 text-center">% HE Sáb/Dom/Fer</th>
                <th className="py-3 px-3 text-right bg-amber-50/60 text-amber-900">
                  Diária Sáb/Dom/Fer (Ajustada)
                </th>
                <th className="py-3 px-3">Chave PIX</th>
                <th className="py-3 px-3 text-center w-20">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtrados.map((func, idx) => {
                const vDiaria = Number(func.valorDiaria) || 0;
                const pSemana = Number(func.percentualExtraSemana) || Number(func.percentualExtra) || 50;
                const pFimSemana = Number(func.percentualExtraFimSemana) || Number(func.percentualExtra) || 50;
                const vSabado = (Number(func.valorSabado) > 0 && Number(func.valorSabado) !== vDiaria)
                  ? Number(func.valorSabado)
                  : calcularDiariaAjustada(vDiaria, pFimSemana);

                return (
                  <tr key={func.id} className="hover:bg-slate-50 transition">
                    <td className="py-3 px-3 text-center text-slate-400 font-mono">{idx + 1}</td>
                    <td className="py-3 px-3 font-bold text-slate-900">{func.nome}</td>
                    <td className="py-3 px-3 text-slate-600 font-medium">{func.cargo}</td>
                    <td className="py-3 px-3 text-right font-mono font-semibold text-slate-900">
                      {formatarMoeda(vDiaria)}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                        pSemana === 100
                          ? 'bg-purple-100 text-purple-800'
                          : pSemana === 70
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}>
                        +{pSemana}%
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                        pFimSemana === 100
                          ? 'bg-purple-100 text-purple-800'
                          : pFimSemana === 70
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-amber-100 text-amber-900'
                      }`}>
                        +{pFimSemana}%
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-black text-amber-900 bg-amber-50/40">
                      {formatarMoeda(vSabado)}
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-600 text-[11px] truncate max-w-[150px]">
                      {func.pix || '-'}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <div className="flex items-center justify-center space-x-1">
                        <button
                          onClick={() => abrirEdicao(func)}
                          className="p-1.5 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded transition"
                          title="Editar colaborador"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(func)}
                          className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded transition"
                          title="Excluir colaborador"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal de Cadastro / Edição com Ajuste Automático */}
      {modalAberto && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-lg w-full overflow-hidden animate-in fade-in zoom-in-95">
            <div className="p-5 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="font-bold text-base flex items-center gap-2">
                <Users className="w-5 h-5 text-blue-400" />
                {funcionarioEditando ? 'Editar Colaborador' : 'Cadastrar Novo Colaborador'}
              </h3>
              <button
                onClick={() => setModalAberto(false)}
                className="text-slate-400 hover:text-white transition"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Nome Completo *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Carlos Eduardo da Silva"
                  value={form.nome}
                  onChange={(e) => setForm({ ...form, nome: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Cargo / Função *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Caldeireiro, Montador"
                    value={form.cargo}
                    onChange={(e) => setForm({ ...form, cargo: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Chave PIX</label>
                  <input
                    type="text"
                    placeholder="CPF, Telefone ou E-mail"
                    value={form.pix}
                    onChange={(e) => setForm({ ...form, pix: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* BLOCO DE VALORES COM AJUSTE AUTOMÁTICO */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                    <DollarSign className="w-4 h-4 text-emerald-600" />
                    Valores de Diária & Regra de Hora Extra Diferenciada
                  </span>
                  <span className="text-[10px] text-blue-700 bg-blue-100 px-2 py-0.5 rounded font-bold">
                    Ajuste Automático Ativo
                  </span>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Diária Normal Seg-Sex (R$) *</label>
                  <input
                    type="number"
                    step="5"
                    min="0"
                    required
                    value={form.valorDiaria}
                    onChange={(e) => handleDiariaChange(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono font-bold"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block font-bold text-slate-700">% HE Dia de Semana (Seg-Sex) *</label>
                      <span className="text-[10px] text-blue-700 bg-blue-50 px-1 rounded font-bold">Livre</span>
                    </div>
                    <div className="relative">
                      <input
                        type="number"
                        min="0"
                        max="300"
                        step="1"
                        required
                        value={form.percentualExtraSemana}
                        onChange={(e) => handlePercentualExtraSemanaChange(e.target.value)}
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
                          onClick={() => handlePercentualExtraSemanaChange(val)}
                          className={`text-[10px] px-2 py-0.5 rounded font-bold border transition ${
                            Number(form.percentualExtraSemana) === val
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
                      <label className="block font-bold text-slate-700">% HE Fim de Semana & Feriado *</label>
                      <span className="text-[10px] text-amber-700 bg-amber-50 px-1 rounded font-bold">Livre</span>
                    </div>
                    <div className="relative">
                      <input
                        type="number"
                        min="0"
                        max="300"
                        step="1"
                        required
                        value={form.percentualExtraFimSemana}
                        onChange={(e) => handlePercentualExtraFimSemanaChange(e.target.value)}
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
                          onClick={() => handlePercentualExtraFimSemanaChange(val)}
                          className={`text-[10px] px-2 py-0.5 rounded font-bold border transition ${
                            Number(form.percentualExtraFimSemana) === val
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

                {/* CAMPO DE DIÁRIA SÁBADO/DOMINGO/FERIADO AJUSTADA */}
                <div className="pt-2 border-t border-slate-200">
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-bold text-amber-900">
                      Diária Sábado / Domingo / Feriado (+{form.percentualExtraFimSemana}%):
                    </label>
                    <span className="text-[10px] text-slate-500">
                      R$ {form.valorDiaria || 0} + {form.percentualExtraFimSemana}%
                    </span>
                  </div>
                  <input
                    type="number"
                    step="5"
                    min="0"
                    required
                    value={form.valorSabado}
                    onChange={(e) => setForm({ ...form, valorSabado: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 text-sm border border-amber-300 bg-amber-50/80 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 font-mono font-extrabold text-amber-950"
                  />
                  <p className="text-[10px] text-amber-800 mt-1">
                    ✓ Valor calculado aplicando os <strong>+{form.percentualExtraFimSemana}%</strong> do fim de semana sobre a diária normal. Você pode editar manualmente se houver valor combinado diferente.
                  </p>
                </div>
              </div>

              <div className="pt-4 flex justify-end space-x-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalAberto(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold shadow-sm"
                >
                  Salvar Colaborador
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

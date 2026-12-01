import React, { useState } from 'react';
import { 
  Building2, 
  Save, 
  Download, 
  Upload, 
  ShieldCheck, 
  RefreshCw, 
  HelpCircle,
  Cloud,
  HardDrive,
  Laptop,
  CheckCircle2
} from 'lucide-react';

export default function ConfiguracoesView({
  empresa,
  salvarConfiguracaoEmpresa,
  restaurarDadosPadrao,
  cloudStatus
}) {
  const [form, setForm] = useState({
    nome: empresa.nome || '',
    cnpj: empresa.cnpj || '',
    responsavel: empresa.responsavel || '',
    chavePixPadrao: empresa.chavePixPadrao || ''
  });
  const [mensagem, setMensagem] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    salvarConfiguracaoEmpresa(form);
    setMensagem('Configurações salvas com sucesso!');
    setTimeout(() => setMensagem(''), 3000);
  };

  const baixarBackup = () => {
    window.open('/api/backup', '_blank');
  };

  const handleUploadBackup = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const json = JSON.parse(event.target.result);
        const res = await fetch('/api/restore', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(json)
        });
        if (res.ok) {
          alert('Backup restaurado com sucesso! A página será recarregada.');
          window.location.reload();
        } else {
          alert('Erro ao restaurar backup.');
        }
      } catch (err) {
        alert('Arquivo de backup inválido.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Dados da Empresa */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2 mb-1">
          <Building2 className="w-6 h-6 text-blue-600" />
          Dados da Empresa / Obra
        </h2>
        <p className="text-xs text-slate-500 mb-6">
          Essas informações aparecem no cabeçalho dos Recibos de Pagamento e na Folha Geral Semanal.
        </p>

        {mensagem && (
          <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs font-semibold">
            {mensagem}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Nome da Empresa / Construtora / Obra *</label>
            <input
              type="text"
              required
              value={form.nome}
              onChange={(e) => setForm({ ...form, nome: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Ex: Construtora & Engenharia Silva Ltda"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">CNPJ / CPF</label>
              <input
                type="text"
                value={form.cnpj}
                onChange={(e) => setForm({ ...form, cnpj: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="00.000.000/0001-00"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Nome do Responsável / Pagador</label>
              <input
                type="text"
                value={form.responsavel}
                onChange={(e) => setForm({ ...form, responsavel: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Ex: Carlos M. (Mestre de Obras / Financeiro)"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              className="flex items-center space-x-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold shadow-sm transition"
            >
              <Save className="w-4 h-4" />
              <span>Salvar Dados da Empresa</span>
            </button>
          </div>
        </form>
      </div>

      {/* Status da Nuvem & Compartilhamento de Acesso */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2 mb-1">
          <Cloud className="w-6 h-6 text-sky-600" />
          Armazenamento em Nuvem & Acesso Multi-Usuário
        </h2>
        <p className="text-xs text-slate-500 mb-5">
          Libere o sistema para outros computadores da empresa e garanta que nenhum dado seja perdido.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          {/* Card Status do Banco */}
          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Banco de Dados Ativo</span>
                {cloudStatus?.cloud ? (
                  <span className="flex items-center text-xs text-sky-700 bg-sky-100 font-bold px-2 py-0.5 rounded-full border border-sky-300">
                    <Cloud className="w-3.5 h-3.5 mr-1" />
                    Supabase Nuvem
                  </span>
                ) : (
                  <span className="flex items-center text-xs text-emerald-800 bg-emerald-100 font-bold px-2 py-0.5 rounded-full border border-emerald-300">
                    <HardDrive className="w-3.5 h-3.5 mr-1" />
                    Local Seguro (JSON + Backup)
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {cloudStatus?.cloud 
                  ? "Seus dados estão sincronizados na nuvem PostgreSQL Supabase com replicação automática e backups diários."
                  : "Os dados estão gravados com segurança no computador com cópia automática de segurança. Para ativar a nuvem, configure as chaves SUPABASE_URL e SUPABASE_KEY no arquivo .env."}
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-200 text-xs text-slate-500 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              <span>36 Colaboradores & Chaves PIX Protegidos</span>
            </div>
          </div>

          {/* Card Acesso em Rede Local */}
          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Acesso na Rede Local (Wi-Fi)</span>
                <span className="flex items-center text-xs text-blue-700 bg-blue-100 font-bold px-2 py-0.5 rounded-full border border-blue-300">
                  <Laptop className="w-3.5 h-3.5 mr-1" />
                  Pronto para uso
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Qualquer outro computador conectado à mesma rede Wi-Fi/cabo pode acessar o sistema digitando no navegador:
              </p>
              <div className="mt-2 p-2 bg-slate-900 text-emerald-400 font-mono text-xs rounded-md select-all text-center font-bold tracking-wide">
                http://192.168.0.151:3001
              </div>
            </div>
            <div className="mt-3 text-[11px] text-slate-500">
              💡 Não requer instalação em outros computadores, basta abrir o link no Google Chrome ou Edge.
            </div>
          </div>
        </div>
      </div>

      {/* Backup e Segurança de Dados */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2 mb-1">
          <ShieldCheck className="w-6 h-6 text-emerald-600" />
          Segurança, Backup & Restauração
        </h2>
        <p className="text-xs text-slate-500 mb-6">
          Seus dados de ponto e funcionários são salvos localmente com segurança em formato JSON. Faça cópias de segurança a qualquer momento.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 flex flex-col justify-between">
            <div>
              <h3 className="font-bold text-slate-800 text-sm mb-1 flex items-center gap-1.5">
                <Download className="w-4 h-4 text-blue-600" />
                Baixar Cópia de Segurança (Backup)
              </h3>
              <p className="text-xs text-slate-600">
                Gera um arquivo com todos os funcionários cadastrados e histórico de semanas fechadas.
              </p>
            </div>
            <button
              onClick={baixarBackup}
              className="mt-4 w-full py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 font-bold rounded-lg text-xs transition"
            >
              Baixar Arquivo de Backup
            </button>
          </div>

          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 flex flex-col justify-between">
            <div>
              <h3 className="font-bold text-slate-800 text-sm mb-1 flex items-center gap-1.5">
                <Upload className="w-4 h-4 text-emerald-600" />
                Restaurar Dados a Partir de Backup
              </h3>
              <p className="text-xs text-slate-600">
                Importe um arquivo de backup previamente salvo para recuperar dados instantaneamente.
              </p>
            </div>
            <label className="mt-4 w-full py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 font-bold rounded-lg text-xs transition cursor-pointer text-center block">
              Selecionar Arquivo JSON
              <input
                type="file"
                accept=".json"
                onChange={handleUploadBackup}
                className="hidden"
              />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}

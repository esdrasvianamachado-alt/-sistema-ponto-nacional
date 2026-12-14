import React from 'react';
import { Calendar, FileText, Users, Settings, Clock, CheckCircle, Cloud, HardDrive, Bus } from 'lucide-react';

export default function Navbar({ activeTab, setActiveTab, empresa, statusSalvo, cloudStatus }) {
  const tabs = [
    { id: 'fechamento', label: 'Fechamento', icon: Clock },
    { id: 'passagens', label: 'Passagens', icon: Bus },
    { id: 'folha', label: 'Folha', icon: FileText },
    { id: 'recibos', label: 'Recibos', icon: Calendar },
    { id: 'funcionarios', label: 'Funcionários', icon: Users },
    { id: 'configuracoes', label: 'Configurações', icon: Settings },
  ];

  return (
    <header className="bg-slate-900 text-white shadow-md border-b border-slate-800 no-print sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Título */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-lg bg-blue-600 flex items-center justify-center font-bold text-xl text-white shadow">
              ⏱️
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-white flex items-center gap-2">
                PontoFácil <span className="text-xs bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded border border-blue-400/30">Fechamento Semanal</span>
              </h1>
              <p className="text-xs text-slate-400 truncate max-w-xs sm:max-w-md">
                {empresa.nome || 'Gestão de Ponto e Folha'}
              </p>
            </div>
          </div>

          {/* Navegação */}
          <nav className="flex space-x-1 sm:space-x-2">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="hidden md:inline">{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Status Salvo & Nuvem */}
          <div className="hidden lg:flex items-center space-x-2 text-xs">
            {cloudStatus && cloudStatus.checked && (
              cloudStatus.cloud ? (
                <span className="flex items-center text-sky-400 bg-sky-950/70 border border-sky-800/80 px-2.5 py-1 rounded-full font-medium" title="Conectado ao Supabase Cloud PostgreSQL">
                  <Cloud className="w-3.5 h-3.5 mr-1 text-sky-400" />
                  Nuvem Supabase Ativa
                </span>
              ) : (
                <span className="flex items-center text-slate-300 bg-slate-800 border border-slate-700 px-2.5 py-1 rounded-full font-medium" title="Dados salvos no disco local com backup automático">
                  <HardDrive className="w-3.5 h-3.5 mr-1 text-emerald-400" />
                  Banco Local Seguro
                </span>
              )
            )}

            {statusSalvo ? (
              <span className="flex items-center text-emerald-400 bg-emerald-950/60 border border-emerald-800/60 px-2.5 py-1 rounded-full">
                <CheckCircle className="w-3.5 h-3.5 mr-1" />
                Dados salvos
              </span>
            ) : (
              <span className="text-amber-300 animate-pulse bg-amber-950/50 border border-amber-800/60 px-2.5 py-1 rounded-full">
                ● Alterações pendentes
              </span>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

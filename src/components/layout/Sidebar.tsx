import React from 'react';
import { LayoutDashboard, Users, Calendar, ClipboardList, AlertTriangle, Sparkles, LogOut, Menu, X, School, UserCog, UserCheck } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { motion, AnimatePresence } from 'motion/react';

export default function Sidebar() {
  const { profile, signOut } = useAuth();
  const location = useLocation();
  const [isOpen, setIsOpen] = React.useState(false);

  const menuItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/', roles: ['ADMIN', 'PSICOLOGO', 'AEE'] },
    { icon: Users, label: 'Alunos', path: '/alunos', roles: ['ADMIN', 'PSICOLOGO', 'AEE'] },
    { icon: Calendar, label: 'Agenda', path: '/agenda', roles: ['ADMIN', 'PSICOLOGO', 'SECRETARIA', 'AEE'] },
    { icon: UserCheck, label: 'Atendimento AEE', path: '/atendimento-aee', roles: ['ADMIN', 'AEE'] },
    { icon: ClipboardList, label: 'Prontuários', path: '/prontuarios', roles: ['ADMIN', 'PSICOLOGO'] },
    { icon: AlertTriangle, label: 'Denúncias', path: '/gestao-denuncias', roles: ['ADMIN', 'PSICOLOGO'] },
    { icon: Sparkles, label: 'Ferramentas IA', path: '/ia-tools', roles: ['ADMIN', 'PSICOLOGO'] },
    { icon: School, label: 'Escolas', path: '/escolas', roles: ['ADMIN'] },
    { icon: UserCog, label: 'Profissionais', path: '/profissionais', roles: ['ADMIN'] },
  ];

  const filteredItems = menuItems.filter(item => 
    profile && item.roles.includes(profile.role)
  );

  return (
    <>
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-white rounded-md shadow-md border border-slate-200"
      >
        {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
      </button>

      <div className={`
        fixed inset-y-0 left-0 z-40 w-64 bg-white text-slate-800 transform transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        border-r border-slate-200 shadow-sm
      `}>
        <div className="flex flex-col h-full">
          <div className="p-6 border-b border-slate-100">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-blue-700 rounded-lg flex items-center justify-center shadow-sm">
                <span className="text-white font-bold text-sm">S</span>
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-bold leading-tight">SGE Psicologia</span>
                <span className="text-[10px] text-slate-400 uppercase tracking-widest font-semibold">Rede SESI-PE</span>
              </div>
            </div>
          </div>

          <nav className="flex-1 py-4">
            <div className="px-6 py-2 text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] mb-2">Menu Principal</div>
            {filteredItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setIsOpen(false)}
                className={`
                  flex items-center gap-3 px-6 py-3 transition-all text-sm font-medium
                  ${location.pathname === item.path 
                    ? 'sidebar-item-active' 
                    : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'}
                `}
              >
                <item.icon className="w-5 h-5 opacity-90" />
                <span>{item.label}</span>
              </Link>
            ))}
          </nav>

          <div className="p-4 border-t border-slate-100 bg-slate-50/50">
            <div className="flex items-center gap-3 px-2 mb-4">
              <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-[10px] font-bold">
                {profile?.name.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-slate-800 truncate">{profile?.name}</p>
                <p className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">{profile?.role}</p>
              </div>
            </div>
            <button 
              onClick={signOut}
              className="flex items-center gap-2 px-2 py-2 w-full text-[11px] font-bold text-slate-500 hover:text-red-600 transition-colors uppercase tracking-wider"
            >
              <LogOut className="w-4 h-4" />
              <span>Sair do sistema</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

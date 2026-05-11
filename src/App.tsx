import React, { ReactNode } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Sidebar from './components/layout/Sidebar';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Students from './pages/Students';
import StudentProfile from './pages/StudentProfile';
import Appointments from './pages/Appointments';
import MedicalRecords from './pages/MedicalRecords';
import PublicReport from './pages/PublicReport';
import AdminReports from './pages/AdminReports';
import IATools from './pages/IATools';
import Schools from './pages/Schools';
import StudentPortal from './pages/StudentPortal';
import Professionals from './pages/Professionals';
import AeeAppointments from './pages/AeeAppointments';
import { AnimatePresence, motion } from 'motion/react';
import { Clock, XCircle, LogOut } from 'lucide-react';

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, profile, loading, signOut } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-blue-900/20 via-slate-950 to-slate-950">
        <div className="w-12 h-12 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin mb-4" />
        <p className="text-blue-200/50 font-black uppercase tracking-[0.2em] text-[10px]">Autenticando...</p>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" />;

  if (profile?.status === 'PENDENTE') {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 p-12 rounded-[3.5rem] shadow-2xl text-center relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-amber-500" />
          <div className="w-24 h-24 bg-amber-500/10 text-amber-500 rounded-3xl flex items-center justify-center mx-auto mb-8">
            <Clock className="w-12 h-12" />
          </div>
          <h2 className="text-2xl font-black text-white mb-4 uppercase tracking-tight text-center">Acesso em Análise</h2>
          <p className="text-slate-400 font-medium leading-relaxed mb-10 text-sm">
            Olá, <span className="text-white font-bold">{profile.name}</span>! Sua solicitação de acesso foi enviada para a administração. Você receberá uma notificação assim que seu perfil for liberado.
          </p>
          <button
            onClick={() => signOut()}
            className="w-full py-5 bg-slate-800 hover:bg-slate-700 text-white font-black rounded-2xl transition-all flex items-center justify-center gap-3 uppercase tracking-widest text-[10px]"
          >
            <LogOut className="w-5 h-5" />
            Sair da Conta
          </button>
        </div>
      </div>
    );
  }

  if (profile?.status === 'NEGADO') {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 p-12 rounded-[3.5rem] shadow-2xl text-center relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-red-500" />
          <div className="w-24 h-24 bg-red-500/10 text-red-500 rounded-3xl flex items-center justify-center mx-auto mb-8">
            <XCircle className="w-12 h-12" />
          </div>
          <h2 className="text-2xl font-black text-white mb-4 uppercase tracking-tight">Acesso Negado</h2>
          <p className="text-slate-400 font-medium leading-relaxed mb-10 text-sm">
            Lamentamos, mas seu acesso ao sistema SGE Psicologia não foi autorizado pela administração regional.
          </p>
          <button
            onClick={() => signOut()}
            className="w-full py-5 bg-slate-800 hover:bg-slate-700 text-white font-black rounded-2xl transition-all flex items-center justify-center gap-3 uppercase tracking-widest text-[10px]"
          >
            <LogOut className="w-5 h-5" />
            Voltar ao Login
          </button>
        </div>
      </div>
    );
  }
  
  return (
    <div className="flex min-h-screen bg-[#F8FAFC]">
      <Sidebar />
      <main className="flex-1 lg:ml-64 flex flex-col min-h-screen">
        <header className="h-16 border-b border-slate-200 bg-white sticky top-0 z-30 flex items-center justify-between px-8">
          <h2 className="text-sm font-bold uppercase tracking-widest text-slate-400">SGE Psicologia</h2>
          <div className="flex items-center space-x-4">
            <div className="hidden md:flex bg-amber-50 text-amber-700 px-3 py-1 rounded-full border border-amber-100 text-[10px] font-bold uppercase tracking-tight items-center space-x-2">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
              <span>Novas Notificações</span>
            </div>
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              {new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })}
            </div>
          </div>
        </header>

        <div className="p-8 flex-1">
          <AnimatePresence mode="wait">
            <motion.div
              key={window.location.pathname}
              initial={{ opacity: 0, scale: 0.99 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.2 }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/denuncia" element={<PublicReport />} />
          <Route path="/denuncia/:id" element={<PublicReport />} />
          <Route path="/portal/:id" element={<StudentPortal />} />
          
          <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/alunos" element={<ProtectedRoute><Students /></ProtectedRoute>} />
          <Route path="/aluno/:id" element={<ProtectedRoute><StudentProfile /></ProtectedRoute>} />
          <Route path="/agenda" element={<ProtectedRoute><Appointments /></ProtectedRoute>} />
          <Route path="/prontuarios" element={<ProtectedRoute><MedicalRecords /></ProtectedRoute>} />
          <Route path="/gestao-denuncias" element={<ProtectedRoute><AdminReports /></ProtectedRoute>} />
          <Route path="/ia-tools" element={<ProtectedRoute><IATools /></ProtectedRoute>} />
          <Route path="/escolas" element={<ProtectedRoute><Schools /></ProtectedRoute>} />
          <Route path="/profissionais" element={<ProtectedRoute><Professionals /></ProtectedRoute>} />
          <Route path="/atendimento-aee" element={<ProtectedRoute><AeeAppointments /></ProtectedRoute>} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

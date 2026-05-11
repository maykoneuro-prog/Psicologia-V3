import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, query, orderBy, where } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import { 
  Users, 
  Calendar, 
  AlertCircle, 
  CheckCircle,
  Plus,
  Loader2
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  LineChart, 
  Line,
  Cell
} from 'recharts';
import { motion } from 'motion/react';

export default function Dashboard() {
  const { profile } = useAuth();
  const [stats, setStats] = useState({
    activeStudents: 0,
    monthlyAppointments: 0,
    pendingReports: 0,
    resolvedReports: 0
  });
  const [chartData, setChartData] = useState<any[]>([]);
  const [schoolData, setSchoolData] = useState<any[]>([]);
  const [upcomingAppointments, setUpcomingAppointments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile) return;

    const schoolIds = profile.schoolIds || [];
    const isAdmin = profile.role === 'ADMIN';

    // Helper for filtered queries
    const getFilteredQuery = (collName: string) => {
      const collRef = collection(db, collName);
      if (isAdmin) return query(collRef);
      if (schoolIds.length === 0) return null;
      return query(collRef, where('schoolId', 'in', schoolIds));
    };

    const qStudents = getFilteredQuery('students');
    const unsubStudents = qStudents ? onSnapshot(qStudents, (snap) => {
      setStats(prev => ({ ...prev, activeStudents: snap.size }));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'students')) : () => {};

    const qApps = getFilteredQuery('appointments');
    if (!qApps) setLoading(false);
    const unsubApps = qApps ? onSnapshot(qApps, (snap) => {
      const appointments = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      const now = new Date();
      const thisMonth = now.getMonth();
      
      const appsThisMonth = appointments.filter((a: any) => {
        const date = a.date?.toDate();
        return date && date.getMonth() === thisMonth;
      }).length;

      setStats(prev => ({ ...prev, monthlyAppointments: appsThisMonth }));

      const upcoming = appointments
        .filter((a: any) => a.date?.toDate() > now && a.status !== 'CANCELADO')
        .sort((a, b) => (a as any).date?.toDate() - (b as any).date?.toDate())
        .slice(0, 5);
      setUpcomingAppointments(upcoming);

      const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
      const monthlyData = months.map((m, i) => ({
        name: m,
        appointments: appointments.filter((a: any) => a.date?.toDate()?.getMonth() === i).length
      }));
      setChartData(monthlyData);
      setLoading(false);
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'appointments')) : () => {};

    const qReports = getFilteredQuery('denuncias');
    const unsubReports = qReports ? onSnapshot(qReports, (snap) => {
      const reports = snap.docs.map(d => d.data());
      setStats(prev => ({
        ...prev,
        pendingReports: reports.filter(r => r.status === 'PENDENTE').length,
        resolvedReports: reports.filter(r => r.status === 'RESOLVIDA').length
      }));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'denuncias')) : () => {};

    return () => {
      unsubStudents();
      unsubApps();
      unsubReports();
    };
  }, [profile]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Carregando painel...</p>
      </div>
    );
  }

  const statCards = [
    { label: 'Alunos Ativos', value: stats.activeStudents, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Atendimentos (Mês)', value: stats.monthlyAppointments, icon: Calendar, color: 'text-purple-600', bg: 'bg-purple-50' },
    { label: 'Denúncias Pendentes', value: stats.pendingReports, icon: AlertCircle, color: 'text-red-600', bg: 'bg-red-50' },
    { label: 'Denúncias Resolvidas', value: stats.resolvedReports, icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-50' },
  ];

  return (
    <div className="space-y-8">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Boas-vindas, {profile?.name}</h1>
          <p className="text-xs text-slate-400 font-medium tracking-tight">Painel administrativo de controle do SGE Psicologia SESI-PE.</p>
        </div>
        <div className="flex gap-2">
          <button className="px-4 py-2 bg-white border border-slate-200 rounded-lg text-[10px] font-bold text-slate-500 hover:bg-slate-50 transition-all uppercase tracking-widest shadow-sm">
            Relatórios
          </button>
          <button className="flex items-center gap-2 px-4 py-2 bg-blue-700 text-white rounded-lg text-[10px] font-bold hover:bg-blue-800 transition-all shadow-sm uppercase tracking-widest">
            <Plus className="w-3.5 h-3.5" />
            Novo Registro
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm"
          >
            <div className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mb-2 flex items-center justify-between">
              {stat.label}
              <stat.icon className={`w-4 h-4 ${stat.color} opacity-60`} />
            </div>
            <div className="text-3xl font-light text-slate-900 tracking-tight">{stat.value}</div>
            <div className="text-[10px] text-emerald-500 font-bold mt-2 uppercase tracking-wide">
              Dashboard em tempo real
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500">Fluxo Mensal de Atendimentos</h3>
          </div>
          <div className="p-8 h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 600 }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 600 }} />
                <Tooltip 
                  contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', fontSize: '10px', fontWeight: 'bold' }}
                />
                <Line 
                  type="monotone" 
                  dataKey="appointments" 
                  stroke="#1d4ed8" 
                  strokeWidth={3} 
                  dot={{ r: 3, fill: '#1d4ed8', strokeWidth: 0 }}
                  activeDot={{ r: 5, strokeWidth: 0 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-50 bg-slate-50/50">
            <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500">Próximos Agendamentos</h3>
          </div>
          <div className="p-4 flex-1 overflow-auto">
            <div className="space-y-3">
              {upcomingAppointments.length === 0 ? (
                <p className="text-slate-400 text-xs italic p-4 text-center">Nenhum agendamento pendente.</p>
              ) : upcomingAppointments.map((app, i) => (
                <div key={app.id} className="flex items-center justify-between p-3 rounded-lg border border-slate-100 hover:bg-slate-50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-blue-50 text-blue-700 rounded flex flex-col items-center justify-center border border-blue-100">
                      <span className="text-[10px] font-bold leading-none">{app.date.toDate().getDate()}</span>
                      <span className="text-[7px] font-black uppercase text-center">{app.date.toDate().toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}</span>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-700 leading-none mb-1">Consulta Agendada</p>
                      <p className="text-[9px] text-slate-400 font-bold uppercase tracking-tighter">Horário: {app.date.toDate().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</p>
                    </div>
                  </div>
                  <span className={`text-[8px] font-black px-1.5 py-0.5 rounded uppercase tracking-wider ${
                    app.status === 'APROVADO' ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'
                  }`}>
                    {app.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <button className="p-4 text-[10px] font-bold text-blue-700 uppercase tracking-widest border-t border-slate-100 hover:bg-blue-50 transition-colors">
            Ver Agenda Completa
          </button>
        </div>
      </div>
    </div>
  );
}

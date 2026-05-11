import React, { useState, useEffect } from 'react';
import { collection, query, onSnapshot, doc, updateDoc, orderBy, where } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { Report, School } from '../types';
import { useAuth } from '../context/AuthContext';
import { Clock, CheckCircle2, MoreHorizontal, ShieldAlert, ShieldCheck, Loader2, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function AdminReports() {
  const { profile } = useAuth();
  const [reports, setReports] = useState<Report[]>([]);
  const [schools, setSchools] = useState<School[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    const schoolIds = profile.schoolIds || [];
    const isAdmin = profile.role === 'ADMIN';

    const getReportsQuery = () => {
      const collRef = collection(db, 'denuncias');
      if (isAdmin) return query(collRef, orderBy('createdAt', 'desc'));
      if (schoolIds.length === 0) return null;
      return query(collRef, where('schoolId', 'in', schoolIds));
    };

    const qReports = getReportsQuery();
    const unsubReports = qReports ? onSnapshot(qReports, (snap) => {
      let reportList = snap.docs.map(d => ({ id: d.id, ...d.data() } as Report));
      if (!isAdmin) {
        reportList = reportList.sort((a, b) => (b.createdAt?.toDate()?.getTime() || 0) - (a.createdAt?.toDate()?.getTime() || 0));
      }
      setReports(reportList);
      setLoading(false);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'denuncias');
      setLoading(false);
    }) : (() => setLoading(false));

    const qSchools = query(collection(db, 'schools'), orderBy('name', 'asc'));
    const unsubSchools = onSnapshot(qSchools, (snap) => {
      setSchools(snap.docs.map(d => ({ id: d.id, ...d.data() } as School)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'schools'));

    return () => {
      unsubReports();
      unsubSchools();
    };
  }, [profile]);

  const updateStatus = async (id: string, status: Report['status']) => {
    setUpdatingId(id);
    try {
      await updateDoc(doc(db, 'denuncias', id), { 
        status,
        updatedAt: new Date()
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `denuncias/${id}`);
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Carregando denúncias...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-xl font-bold text-slate-800">Gestão de Denúncias</h1>
        <p className="text-xs text-slate-400 font-medium tracking-tight">Monitoramento e análise de relatos anônimos ou identificados na rede.</p>
      </header>

      <div className="grid grid-cols-1 gap-4">
        <AnimatePresence>
          {reports.map((report) => (
            <motion.div 
              key={report.id}
              layout
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={`bg-white rounded-xl border ${report.criticality === 'ALTO' ? 'border-red-200 bg-red-50/20' : 'border-slate-200'} p-6 shadow-sm`}
            >
              <div className="flex flex-col md:flex-row justify-between gap-6">
                <div className="flex-1 space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-widest ${
                      report.criticality === 'ALTO' ? 'bg-red-600 text-white' : 
                      report.criticality === 'MEDIO' ? 'bg-orange-500 text-white' : 
                      'bg-emerald-600 text-white'
                    }`}>
                      {report.criticality} CRITICIDADE
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-widest ${
                      report.status === 'RESOLVIDA' ? 'bg-emerald-100 text-emerald-700' :
                      report.status === 'EM_ANALISE' ? 'bg-blue-100 text-blue-700' :
                      'bg-slate-100 text-slate-400'
                    }`}>
                      {report.status?.replace('_', ' ')}
                    </span>
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest flex items-center gap-1 ml-auto md:ml-0">
                      <Clock className="w-3 h-3" />
                      {report.createdAt?.toDate().toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    {report.isAnonymous ? (
                      <div className="w-8 h-8 bg-slate-100 rounded-lg flex items-center justify-center text-slate-400" title="Anônimo">
                        <ShieldAlert className="w-4 h-4" />
                      </div>
                    ) : (
                      <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center text-blue-600" title="Identificado">
                        <ShieldCheck className="w-4 h-4" />
                      </div>
                    )}
                    <div>
                      <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest leading-none mb-1">Relatado por: {report.reporterName || 'Anônimo'}</p>
                      <p className="text-xs font-bold text-slate-400">Escola: {schools.find(s => s.id === report.schoolId)?.name || 'N/A'}</p>
                    </div>
                  </div>

                  <div className="p-4 bg-slate-50/50 rounded-lg border border-slate-100 text-slate-600 text-xs leading-relaxed italic">
                    "{report.text}"
                  </div>
                </div>

                <div className="flex md:flex-col gap-2 min-w-[140px]">
                  {report.status !== 'EM_ANALISE' && report.status !== 'RESOLVIDA' && (
                    <button 
                      onClick={() => updateStatus(report.id, 'EM_ANALISE')}
                      disabled={updatingId === report.id}
                      className="px-3 py-2 bg-blue-50 text-blue-700 text-[10px] font-bold rounded-md hover:bg-blue-100 transition-all uppercase tracking-widest disabled:opacity-50"
                    >
                      {updatingId === report.id ? 'Aguarde...' : 'Analisar'}
                    </button>
                  )}
                  {report.status !== 'RESOLVIDA' && (
                    <button 
                      onClick={() => updateStatus(report.id, 'RESOLVIDA')}
                      disabled={updatingId === report.id}
                      className="px-3 py-2 bg-emerald-50 text-emerald-700 text-[10px] font-bold rounded-md hover:bg-emerald-100 transition-all flex items-center justify-center gap-1.5 uppercase tracking-widest disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      {updatingId === report.id ? '...' : 'Resolvida'}
                    </button>
                  )}
                  <button className="hidden md:block p-2 text-slate-300 hover:text-slate-500 transition-colors">
                    <MoreHorizontal className="w-5 h-5 mx-auto" />
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {reports.length === 0 && !loading && (
          <div className="text-center py-20 text-slate-300 text-xs italic tracking-tight">Nenhuma denúncia registrada até o momento.</div>
        )}
      </div>
    </div>
  );
}

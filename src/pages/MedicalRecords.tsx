import React, { useState, useEffect } from 'react';
import { collection, query, onSnapshot, addDoc, serverTimestamp, orderBy, where } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import { MedicalRecord, Student, Appointment } from '../types';
import { FileText, Plus, Search, FileDown, Lock, Unlock, Eye, Sparkles, X, Loader2, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { assistText } from '../lib/gemini';

export default function MedicalRecords() {
  const { profile } = useAuth();
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [aiProcessing, setAiProcessing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newRecord, setNewRecord] = useState({
    studentId: '',
    appointmentId: '',
    type: 'ESCUTA' as MedicalRecord['type'],
    content: '',
    isPrivate: true
  });

  useEffect(() => {
    if (!profile || (profile.role !== 'PSICOLOGO' && profile.role !== 'ADMIN')) {
      setLoading(false);
      return;
    }

    const isAdmin = profile.role === 'ADMIN';
    const schoolIds = profile.schoolIds || [];

    const getQuery = (collName: string) => {
      const collRef = collection(db, collName);
      if (isAdmin) return query(collRef, orderBy(collName === 'prontuarios' ? 'createdAt' : (collName === 'appointments' ? 'date' : 'name'), 'desc'));
      if (schoolIds.length === 0) return null;
      return query(collRef, where('schoolId', 'in', schoolIds));
    };

    const qRecs = getQuery('prontuarios');
    const qStus = getQuery('students');
    const qApps = getQuery('appointments');

    const unsubRecs = qRecs ? onSnapshot(qRecs, (snap) => {
      setRecords(snap.docs.map(d => ({ id: d.id, ...d.data() } as MedicalRecord)));
      setLoading(false);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'prontuarios');
      setLoading(false);
    }) : (() => setLoading(false));

    const unsubStus = qStus ? onSnapshot(qStus, (snap) => {
      setStudents(snap.docs.map(d => ({ id: d.id, ...d.data() } as Student)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'students')) : () => {};

    const unsubApps = qApps ? onSnapshot(qApps, (snap) => {
      setAppointments(snap.docs.map(d => ({ id: d.id, ...d.data() } as Appointment)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'appointments')) : () => {};

    return () => {
      unsubRecs();
      unsubStus();
      unsubApps();
    };
  }, [profile]);

  const handleAiImprove = async () => {
    if (!newRecord.content) return;
    setAiProcessing(true);
    try {
      const improved = await assistText(newRecord.content, "Revise este registro de atendimento psicológico escolar. Melhore a coesão, clareza e formalidade, mantendo o sigilo e a ética profissional. Retorne apenas o texto revisado.");
      setNewRecord({ ...newRecord, content: improved });
    } catch (error) {
      console.error(error);
    } finally {
      setAiProcessing(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (profile?.role !== 'PSICOLOGO' && profile?.role !== 'ADMIN') return;
    setSubmitting(true);
    setError(null);

    const student = students.find(s => s.id === newRecord.studentId);

    try {
      await addDoc(collection(db, 'prontuarios'), {
        ...newRecord,
        schoolId: student?.schoolId || '',
        psychologistId: profile.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      setShowModal(false);
      setNewRecord({
        studentId: '',
        appointmentId: '',
        type: 'ESCUTA',
        content: '',
        isPrivate: true
      });
    } catch (err: any) {
      setError('Erro ao salvar prontuário. Verifique suas permissões.');
      handleFirestoreError(err, OperationType.CREATE, 'prontuarios');
    } finally {
      setSubmitting(false);
    }
  };

  const generatePDF = (record: MedicalRecord) => {
    const student = students.find(s => s.id === record.studentId);
    const doc = new jsPDF();
    
    // Header
    doc.setFillColor(37, 99, 235);
    doc.rect(0, 0, 210, 40, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.text('SGE Psicologia', 20, 20);
    doc.setFontSize(10);
    doc.text('Serviço de Gestão de Atendimento Escolar • SESI Pernambuco', 20, 28);

    // Body
    doc.setTextColor(30, 41, 59);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text(record.type, 20, 55);
    
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    const studentInfo = student ? `${student.name} (${student.className || student.grade})` : 'N/A';
    doc.text(`Aluno: ${studentInfo}`, 20, 65);
    doc.text(`Data do Registro: ${record.createdAt?.toDate().toLocaleString('pt-BR')}`, 20, 72);
    doc.text(`Psicólogo(a): ${profile?.name}`, 20, 79);
    
    doc.setDrawColor(226, 232, 240);
    doc.line(20, 85, 190, 85);

    doc.setFontSize(12);
    const splitText = doc.splitTextToSize(record.content, 170);
    doc.text(splitText, 20, 95);

    // Footer
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text('Documento confidencial gerado pelo sistema SGE Psicologia.', 20, 285);
    doc.text(`Página 1`, 180, 285);

    doc.save(`Prontuario_${student?.name}_${record.id.substring(0, 5)}.pdf`);
  };

  if (profile?.role !== 'PSICOLOGO' && profile?.role !== 'ADMIN') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-8 bg-white rounded-3xl border border-slate-100 italic text-slate-400">
        <Lock className="w-12 h-12 mb-4 opacity-20" />
        <h2 className="text-xl font-bold">Acesso Restrito</h2>
        <p className="max-w-md mt-2">Prontuários e registros de escuta são de acesso exclusivo da equipe de psicologia conforme as normas de sigilo profissional.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Carregando prontuários...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Prontuários e Registros</h1>
          <p className="text-xs text-slate-400 font-medium tracking-tight">Histórico clínico e evoluções de atendimentos sob sigilo profissional.</p>
        </div>
        <button 
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-6 py-2.5 bg-blue-700 text-white rounded-lg text-[10px] font-bold hover:bg-blue-800 transition-all shadow-sm uppercase tracking-widest"
        >
          <Plus className="w-3.5 h-3.5" />
          Gerar Novo Registro
        </button>
      </header>

      <div className="bg-white p-2 rounded-xl border border-slate-200 shadow-sm flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
          <input 
            type="text" 
            placeholder="Buscar por nome do aluno ou tipo de prontuário..." 
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50/50 rounded-lg border-none focus:ring-1 focus:ring-blue-500/20 outline-none transition-all text-xs font-medium text-slate-700" 
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {records.map(record => {
          const student = students.find(s => s.id === record.studentId);
          return (
            <div key={record.id} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:border-blue-300 transition-all flex flex-col md:flex-row md:items-center justify-between gap-6 group">
              <div className="flex gap-4">
                <div className="w-10 h-10 bg-slate-50 text-slate-400 rounded-lg flex items-center justify-center border border-slate-100 group-hover:bg-blue-50 group-hover:text-blue-700 group-hover:border-blue-100 transition-colors">
                  <FileText className="w-5 h-5 opacity-80" />
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="px-1.5 py-0.5 bg-slate-100 text-slate-500 text-[9px] font-black rounded uppercase tracking-wider">{record.type}</span>
                    {record.isPrivate ? <Lock className="w-3 h-3 text-red-400 opacity-60" /> : <Unlock className="w-3 h-3 text-emerald-400 opacity-60" />}
                  </div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-800">{student?.name || 'Aluno desconhecido'}</h3>
                    {student && (
                      <span className="text-[10px] font-medium text-slate-400">({student.className || student.grade})</span>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">
                    {record.createdAt?.toDate().toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button 
                  onClick={() => generatePDF(record)}
                  className="flex items-center gap-2 px-3 py-1.5 text-[10px] font-bold text-slate-500 hover:text-slate-800 hover:bg-slate-50 border border-slate-200 rounded-md transition-all uppercase tracking-widest"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  Gerar PDF
                </button>
                <button className="flex items-center gap-2 px-3 py-1.5 text-[10px] font-bold text-blue-700 hover:bg-blue-50 rounded-md transition-all uppercase tracking-widest">
                  <Eye className="w-3.5 h-3.5" />
                  Detalhes
                </button>
              </div>
            </div>
          );
        })}
        {records.length === 0 && !loading && (
          <div className="py-20 text-center text-xs text-slate-300 italic">Nenhum prontuário registrado.</div>
        )}
      </div>

      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white w-full max-w-2xl rounded-xl overflow-hidden shadow-2xl"
            >
              <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <h2 className="text-sm font-bold text-slate-800 uppercase tracking-widest">Novo Registro de Prontuário</h2>
                <button onClick={() => setShowModal(false)} className="p-2 text-slate-400 hover:text-slate-600 transition-colors"><X className="w-5 h-5" /></button>
              </div>
              
              <form onSubmit={handleSave} className="p-8 space-y-6">
                {error && (
                  <div className="p-4 bg-red-50 border border-red-100 rounded-lg flex items-center gap-3 text-red-600 text-xs font-bold uppercase tracking-tight">
                    <AlertCircle className="w-4 h-4" />
                    {error}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Aluno</label>
                    <select 
                      required 
                      value={newRecord.studentId} 
                      onChange={e => setNewRecord({...newRecord, studentId: e.target.value})} 
                      className="w-full px-4 py-2.5 rounded-lg bg-slate-50/50 border border-transparent focus:border-blue-200 focus:ring-1 focus:ring-blue-100 outline-none transition-all text-xs font-medium"
                    >
                      <option value="">Selecione...</option>
                      {students.map(s => <option key={s.id} value={s.id}>{s.name} ({s.className || s.grade})</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Tipo de Documento</label>
                    <select 
                      required 
                      value={newRecord.type} 
                      onChange={e => setNewRecord({...newRecord, type: e.target.value as any})} 
                      className="w-full px-4 py-2.5 rounded-lg bg-slate-50/50 border border-transparent focus:border-blue-200 focus:ring-1 focus:ring-blue-100 outline-none transition-all text-xs font-medium"
                    >
                      <option value="ESCUTA">Registro de Escuta</option>
                      <option value="EVOLUCAO">Ficha de Evolução</option>
                      <option value="ENCAMINHAMENTO">Encaminhamento</option>
                      <option value="DECLARACAO">Declaração de Comparecimento</option>
                      <option value="PEDAGOGICO">Participação Pedagógica</option>
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <div className="flex items-center justify-between mb-2">
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Conteúdo do Registro</label>
                      <button 
                        type="button"
                        onClick={handleAiImprove}
                        disabled={aiProcessing || !newRecord.content}
                        className="flex items-center gap-1.5 text-[10px] font-bold text-blue-600 bg-blue-50 px-3 py-1.5 rounded-full hover:bg-blue-100 disabled:opacity-50 transition-all uppercase tracking-widest"
                      >
                        <Sparkles className={`w-3 h-3 ${aiProcessing ? 'animate-pulse' : ''}`} />
                        {aiProcessing ? 'Processando IA...' : 'Refinar com IA'}
                      </button>
                    </div>
                    <textarea 
                      required 
                      rows={8}
                      value={newRecord.content}
                      onChange={e => setNewRecord({...newRecord, content: e.target.value})}
                      className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-transparent focus:border-blue-200 focus:ring-1 focus:ring-blue-100 outline-none transition-all text-xs font-medium resize-none leading-relaxed" 
                      placeholder="Descreva o atendimento, observações e conclusões..."
                    />
                  </div>
                </div>
                
                <div className="pt-4 flex gap-3">
                  <button 
                    type="button" 
                    onClick={() => setShowModal(false)} 
                    className="flex-1 py-3 text-slate-500 text-[10px] font-bold hover:bg-slate-50 rounded-lg transition-all uppercase tracking-widest"
                  >
                    Cancelar
                  </button>
                  <button 
                    type="submit" 
                    disabled={submitting}
                    className="flex-1 py-3 bg-blue-700 text-white text-[10px] font-bold rounded-lg shadow-sm hover:bg-blue-800 transition-all uppercase tracking-widest flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {submitting && <Loader2 className="w-3 h-3 animate-spin" />}
                    {submitting ? 'SALVANDO...' : 'SALVAR PRONTUÁRIO'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

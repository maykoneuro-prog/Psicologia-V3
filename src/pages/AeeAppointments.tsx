import React, { useState, useEffect } from 'react';
import { collection, query, onSnapshot, addDoc, serverTimestamp, orderBy, where, getDocs } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import { MedicalRecord, Student, School } from '../types';
import { Search, Plus, Filter, ClipboardList, Loader2, User, School as SchoolIcon, History, Sparkles, MessageSquare, Save, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export default function AeeAppointments() {
  const { profile } = useAuth();
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [schools, setSchools] = useState<School[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  const [selectedStudent, setSelectedStudent] = useState('');
  const [content, setContent] = useState('');

  useEffect(() => {
    if (!profile) return;

    const schoolIds = profile.schoolIds || [];
    const isAdmin = profile.role === 'ADMIN';

    const getQuery = (collName: string) => {
      const ref = collection(db, collName);
      if (isAdmin) return query(ref, orderBy('createdAt', 'desc'));
      if (schoolIds.length === 0) return null;
      return query(ref, where('schoolId', 'in', schoolIds));
    };

    const qRecords = collection(db, 'prontuarios');
    const unsubRecords = onSnapshot(
      isAdmin 
        ? query(qRecords, where('type', '==', 'PEDAGOGICO'), orderBy('createdAt', 'desc'))
        : (schoolIds.length > 0 
            ? query(qRecords, where('schoolId', 'in', schoolIds), where('type', '==', 'PEDAGOGICO'))
            : null),
      (snap) => {
        if (!snap) return;
        setRecords(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as MedicalRecord)));
        setLoading(false);
      }
    );

    const qStudents = getQuery('students');
    const unsubStudents = qStudents ? onSnapshot(qStudents, (snap) => {
      setStudents(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Student)));
    }) : () => {};

    const fetchSchools = async () => {
      const sSnap = await getDocs(collection(db, 'schools'));
      setSchools(sSnap.docs.map(d => ({ id: d.id, ...d.data() } as School)));
    };
    fetchSchools();

    return () => {
      unsubRecords?.();
      unsubStudents();
    };
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !selectedStudent) return;

    const student = students.find(s => s.id === selectedStudent);
    if (!student) return;

    try {
      await addDoc(collection(db, 'prontuarios'), {
        studentId: selectedStudent,
        psychologistId: profile.uid,
        psychologistName: profile.name,
        schoolId: student.schoolId,
        type: 'PEDAGOGICO',
        content,
        isPrivate: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setIsModalOpen(false);
      setSelectedStudent('');
      setContent('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'prontuarios');
    }
  };

  const filteredRecords = records.filter(r => {
    const student = students.find(s => s.id === r.studentId);
    return student?.name.toLowerCase().includes(search.toLowerCase());
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight uppercase">Atendimento AEE</h1>
          <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-1">Registros de apoio especializado e acompanhamento pedagógico</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 px-6 py-4 bg-blue-600 text-white rounded-2xl text-[10px] font-black hover:bg-blue-700 transition-all shadow-xl shadow-blue-500/20 uppercase tracking-widest"
        >
          <Plus className="w-4 h-4" />
          Novo Registro AEE
        </button>
      </div>

      <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40 p-8">
        <div className="flex flex-col md:flex-row gap-4 mb-8">
          <div className="flex-1 relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
            <input
              type="text"
              placeholder="Buscar por nome do aluno..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-slate-50 border-none rounded-2xl text-sm font-medium focus:ring-2 focus:ring-blue-500/20 transition-all"
            />
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="w-10 h-10 text-blue-500 animate-spin mb-4" />
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Carregando atendimentos...</p>
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="text-center py-20 p-10 bg-slate-50 rounded-[2rem] border border-dashed border-slate-200">
            <div className="w-16 h-16 bg-white rounded-2xl shadow-sm flex items-center justify-center mx-auto mb-4">
              <ClipboardList className="w-8 h-8 text-slate-300" />
            </div>
            <h3 className="text-slate-900 font-bold mb-2">Sem registros de AEE</h3>
            <p className="text-slate-400 text-sm max-w-xs mx-auto">Nenhum atendimento pedagógico especializado foi encontrado.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredRecords.map((record) => {
              const student = students.find(s => s.id === record.studentId);
              const school = schools.find(s => s.id === student?.schoolId);
              return (
                <div key={record.id} className="p-6 rounded-3xl border border-slate-100 hover:border-blue-200 hover:bg-blue-50/10 transition-all group">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex gap-4">
                      <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600 shrink-0">
                        <User className="w-6 h-6" />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-900">{student?.name || 'Aluno não encontrado'}</h3>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1">
                            <SchoolIcon className="w-3 h-3" />
                            {school?.name || 'Escola não vinculada'}
                          </span>
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1">
                            <History className="w-3 h-3" />
                            {record.createdAt?.toDate ? format(record.createdAt.toDate(), "dd 'de' MMMM, HH:mm", { locale: ptBR }) : 'Data indisponível'}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="hidden md:block">
                       <span className="px-3 py-1 bg-purple-50 text-purple-600 rounded-full text-[8px] font-black uppercase tracking-widest border border-purple-100">
                         PEDAGÓGICO / AEE
                       </span>
                    </div>
                  </div>
                  <div className="mt-6 p-6 bg-slate-50/50 rounded-2xl border border-white">
                    <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap">{record.content}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="max-w-2xl w-full bg-white rounded-[3rem] shadow-2xl overflow-hidden"
            >
              <div className="p-8 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-black text-slate-900 tracking-tight uppercase">Novo Atendimento AEE</h2>
                  <p className="text-xs text-slate-400 font-bold uppercase mt-1 tracking-widest">Preencha os detalhes do acompanhamento</p>
                </div>
                <button 
                  onClick={() => setIsModalOpen(false)}
                  className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center text-slate-400 hover:text-red-500 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSave} className="p-8 space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Aluno</label>
                  <select
                    required
                    value={selectedStudent}
                    onChange={(e) => setSelectedStudent(e.target.value)}
                    className="w-full px-5 py-4 bg-slate-50 border-none rounded-2xl text-sm font-bold focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                  >
                    <option value="">Selecione o aluno...</option>
                    {students.map(s => (
                      <option key={s.id} value={s.id}>{s.name} - {s.grade}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Relato do Atendimento</label>
                  <textarea
                    required
                    rows={8}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Descreva aqui o atendimento pedagógico especializado..."
                    className="w-full px-6 py-5 bg-slate-50 border-none rounded-[2rem] text-sm font-medium focus:ring-2 focus:ring-blue-500/20 outline-none transition-all resize-none leading-relaxed"
                  />
                </div>

                <div className="flex gap-4 pt-4">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 py-5 bg-slate-100 text-slate-500 font-bold rounded-2xl text-[10px] uppercase tracking-widest hover:bg-slate-200 transition-all"
                  >
                    Descartar
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-5 bg-blue-600 text-white font-black rounded-2xl text-[10px] uppercase tracking-widest shadow-xl shadow-blue-500/20 hover:bg-blue-700 transition-all flex items-center justify-center gap-2"
                  >
                    <Save className="w-4 h-4" />
                    Salvar Registro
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

import React, { useState, useEffect } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { collection, query, onSnapshot, addDoc, serverTimestamp, orderBy, where } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import { Appointment, Student, School } from '../types';
import { Plus, X, Loader2, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function Appointments() {
  const { profile } = useAuth();
  const [events, setEvents] = useState<any[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [schools, setSchools] = useState<School[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newApp, setNewApp] = useState({
    studentId: '',
    schoolId: '',
    date: '',
    time: '',
    type: 'INDIVIDUAL' as Appointment['type']
  });

  useEffect(() => {
    if (!profile) return;
    const schoolIds = profile.schoolIds || [];
    const isAdmin = profile.role === 'ADMIN';

    const getQuery = (collName: string) => {
      const collRef = collection(db, collName);
      if (isAdmin) return query(collRef, orderBy(collName === 'appointments' ? 'date' : 'name', 'desc'));
      if (schoolIds.length === 0) return null;
      return query(collRef, where('schoolId', 'in', schoolIds), orderBy(collName === 'appointments' ? 'date' : 'name', 'desc'));
    };

    const qStus = getQuery('students');
    const unsubStus = qStus ? onSnapshot(qStus, (snap) => {
      setStudents(snap.docs.map(d => ({ id: d.id, ...d.data() } as Student)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'students')) : () => {};

    const qSchs = query(collection(db, 'schools'), orderBy('name', 'asc'));
    const unsubSchs = onSnapshot(qSchs, (snap) => {
      setSchools(snap.docs.map(d => ({ id: d.id, ...d.data() } as School)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'schools'));

    const qApps = getQuery('appointments');
    const unsubApps = qApps ? onSnapshot(qApps, (snap) => {
      const apps = snap.docs.map(d => ({ id: d.id, ...d.data() } as Appointment));
      
      const formattedEvents = apps.map(app => {
        const student = students.find(s => s.id === app.studentId);
        return {
          id: app.id,
          title: student ? `${student.name} (${student.className || student.grade})` : 'Consulta',
          start: app.date?.toDate(),
          allDay: false,
          backgroundColor: app.status === 'APROVADO' ? '#1d4ed8' : app.status === 'REALIZADO' ? '#059669' : '#94a3b8',
          borderColor: 'transparent',
          extendedProps: { ...app, studentName: student?.name, studentClass: student?.className || student?.grade }
        };
      });
      setEvents(formattedEvents);
      setLoading(false);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'appointments');
      setLoading(false);
    }) : (() => setLoading(false));

    return () => {
      unsubStus();
      unsubSchs();
      unsubApps();
    };
  }, [profile, students.length]); // Re-run formatting when students are loaded or profile changes

  const handleDateClick = (arg: any) => {
    setNewApp({ ...newApp, date: arg.dateStr.split('T')[0], time: arg.dateStr.split('T')[1]?.substring(0, 5) || '08:00' });
    setShowModal(true);
  };

  const handleAddAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const dateObj = new Date(`${newApp.date}T${newApp.time}`);
      await addDoc(collection(db, 'appointments'), {
        studentId: newApp.studentId,
        schoolId: newApp.schoolId,
        date: dateObj,
        status: profile?.role === 'PSICOLOGO' ? 'APROVADO' : 'PENDENTE',
        type: newApp.type,
        requestedBy: profile?.uid,
        psychologistId: profile?.role === 'PSICOLOGO' ? profile.uid : null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      setShowModal(false);
      setNewApp({
        studentId: '',
        schoolId: '',
        date: '',
        time: '',
        type: 'INDIVIDUAL'
      });
    } catch (err: any) {
      setError('Erro ao agendar. Verifique os dados e tente novamente.');
      handleFirestoreError(err, OperationType.CREATE, 'appointments');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && events.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Carregando agenda...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Agenda de Atendimentos</h1>
          <p className="text-xs text-slate-400 font-medium tracking-tight">Gerenciamento centralizado de sessões e atividades psicológicas.</p>
        </div>
        <button 
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-6 py-2.5 bg-blue-700 text-white rounded-lg text-[10px] font-bold hover:bg-blue-800 transition-all shadow-sm uppercase tracking-widest"
        >
          <Plus className="w-4 h-4" />
          Agendar Novo Atendimento
        </button>
      </header>

      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <style>{`
          .fc { font-family: 'Inter', sans-serif; --fc-border-color: #eff6ff; --fc-today-bg-color: #eff6ff; }
          .fc .fc-toolbar-title { font-size: 0.9rem; font-weight: 800; color: #1e293b; text-transform: uppercase; letter-spacing: 0.05em; }
          .fc .fc-button { background: white; border: 1px solid #e2e8f0; color: #64748b; font-size: 0.65rem; font-weight: 800; text-transform: uppercase; padding: 0.4rem 0.6rem; border-radius: 6px !important; }
          .fc .fc-button-primary:not(:disabled).fc-button-active, .fc .fc-button-primary:not(:disabled):active { background: #1d4ed8; border-color: #1d4ed8; color: white; }
          .fc .fc-button:hover { background: #f8fafc; color: #1e293b; }
          .fc th { font-size: 0.6rem; font-weight: 900; text-transform: uppercase; color: #94a3b8; letter-spacing: 0.1em; padding: 12px 0 !important; border-color: #f1f5f9 !important; }
          .fc-timegrid-slot { height: 3em !important; border-bottom: 1px solid #f8fafc !important; }
          .fc-event { border-radius: 4px !important; padding: 2px 4px !important; border: none !important; }
          .fc-event-title { font-size: 0.65rem !important; font-weight: 700 !important; }
        `}</style>
        <FullCalendar
          plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
          initialView="timeGridWeek"
          headerToolbar={{
            left: 'prev,next today',
            center: 'title',
            right: 'dayGridMonth,timeGridWeek,timeGridDay'
          }}
          locale="pt-br"
          buttonText={{
            today: 'Hoje',
            month: 'Mês',
            week: 'Semana',
            day: 'Dia'
          }}
          events={events}
          height="auto"
          allDaySlot={false}
          slotMinTime="07:00:00"
          slotMaxTime="19:00:00"
          dateClick={handleDateClick}
          eventClick={(info) => alert(`Atendimento: ${info.event.title}\nStatus: ${info.event.extendedProps.status}`)}
        />
      </div>

      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white w-full max-w-xl rounded-xl overflow-hidden shadow-2xl"
            >
              <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <h2 className="text-sm font-bold text-slate-800 uppercase tracking-widest">Novo Agendamento</h2>
                <button onClick={() => setShowModal(false)} className="p-2 text-slate-400 hover:text-slate-600 transition-colors"><X className="w-5 h-5" /></button>
              </div>
              
              <form onSubmit={handleAddAppointment} className="p-8 space-y-6">
                {error && (
                  <div className="p-4 bg-red-50 border border-red-100 rounded-lg flex items-center gap-3 text-red-600 text-xs font-bold uppercase tracking-tight">
                    <AlertCircle className="w-4 h-4" />
                    {error}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Aluno</label>
                    <select 
                      required 
                      value={newApp.studentId} 
                      onChange={e => setNewApp({...newApp, studentId: e.target.value})} 
                      className="w-full px-4 py-2.5 rounded-lg bg-slate-50/50 border border-transparent focus:border-blue-200 focus:ring-1 focus:ring-blue-100 outline-none transition-all text-xs font-medium"
                    >
                      <option value="">Selecione o aluno...</option>
                      {students.map(s => <option key={s.id} value={s.id}>{s.name} ({s.className || s.grade})</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Unidade</label>
                    <select 
                      required 
                      value={newApp.schoolId} 
                      onChange={e => setNewApp({...newApp, schoolId: e.target.value})} 
                      className="w-full px-4 py-2.5 rounded-lg bg-slate-50/50 border border-transparent focus:border-blue-200 focus:ring-1 focus:ring-blue-100 outline-none transition-all text-xs font-medium"
                    >
                      <option value="">Selecione a escola...</option>
                      {schools.filter(s => profile?.role === 'ADMIN' || profile?.schoolIds.includes(s.id)).map(s => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Tipo</label>
                    <select 
                      value={newApp.type} 
                      onChange={e => setNewApp({...newApp, type: e.target.value as any})} 
                      className="w-full px-4 py-2.5 rounded-lg bg-slate-50/50 border border-transparent focus:border-blue-200 focus:ring-1 focus:ring-blue-100 outline-none transition-all text-xs font-medium"
                    >
                      <option value="INDIVIDUAL">Individual</option>
                      <option value="GRUPO">Grupo</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Data</label>
                    <input 
                      type="date" 
                      required 
                      value={newApp.date} 
                      onChange={e => setNewApp({...newApp, date: e.target.value})} 
                      className="w-full px-4 py-2.5 rounded-lg bg-slate-50/50 border border-transparent focus:border-blue-200 focus:ring-1 focus:ring-blue-100 outline-none transition-all text-xs font-medium" 
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Horário</label>
                    <input 
                      type="time" 
                      required 
                      value={newApp.time} 
                      onChange={e => setNewApp({...newApp, time: e.target.value})} 
                      className="w-full px-4 py-2.5 rounded-lg bg-slate-50/50 border border-transparent focus:border-blue-200 focus:ring-1 focus:ring-blue-100 outline-none transition-all text-xs font-medium" 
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
                    {submitting ? 'AGENDANDO...' : 'CONFIRMAR AGENDAMENTO'}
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

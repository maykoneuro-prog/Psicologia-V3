import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { doc, getDoc, collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Student, School, Appointment, MedicalRecord } from '../types';
import { ArrowLeft, User, School as SchoolIcon, GraduationCap, Calendar, History, FileText, Lock } from 'lucide-react';
import { motion } from 'motion/react';

export default function StudentProfile() {
  const { id } = useParams();
  const [student, setStudent] = useState<Student | null>(null);
  const [school, setSchool] = useState<School | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      if (!id) return;
      
      const stuSnap = await getDoc(doc(db, 'students', id));
      if (stuSnap.exists()) {
        const sData = stuSnap.data() as Student;
        setStudent(sData);
        
        const schSnap = await getDoc(doc(db, 'schools', sData.schoolId));
        if (schSnap.exists()) setSchool(schSnap.data() as School);

        const appSnap = await getDocs(query(collection(db, 'appointments'), where('studentId', '==', id), orderBy('date', 'desc')));
        setAppointments(appSnap.docs.map(d => ({ id: d.id, ...d.data() } as Appointment)));

        const recSnap = await getDocs(query(collection(db, 'prontuarios'), where('studentId', '==', id), orderBy('createdAt', 'desc')));
        setRecords(recSnap.docs.map(d => ({ id: d.id, ...d.data() } as MedicalRecord)));
      }
      setLoading(false);
    };
    fetch();
  }, [id]);

  if (loading) return <div>Carregando perfil...</div>;
  if (!student) return <div>Aluno não encontrado.</div>;

  return (
    <div className="space-y-8">
      <Link to="/alunos" className="flex items-center gap-2 text-slate-400 hover:text-blue-600 font-medium transition-all group">
        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
        Voltar para a listagem
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Profile Card */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm text-center">
            <div className="w-24 h-24 bg-blue-50 rounded-3xl flex items-center justify-center text-blue-600 text-3xl font-black mx-auto mb-6">
              {student.name.charAt(0)}
            </div>
            <h2 className="text-2xl font-bold text-slate-800">{student.name}</h2>
            <p className="text-sm font-medium text-slate-400 mt-1 uppercase tracking-widest">{student.cpf}</p>
            
            <div className="mt-8 pt-8 border-t border-slate-50 space-y-4 text-left">
              <div className="flex items-center gap-3">
                <SchoolIcon className="w-5 h-5 text-slate-300" />
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none mb-1">Escola</p>
                  <p className="text-sm text-slate-700 font-bold">{school?.name || 'N/A'}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <GraduationCap className="w-5 h-5 text-slate-300" />
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none mb-1">Série / Turno</p>
                  <p className="text-sm text-slate-700 font-bold">{student.grade} - {student.shift}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <User className="w-5 h-5 text-slate-300" />
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none mb-1">Filiação / Responsáveis</p>
                  <p className="text-sm text-slate-700 font-bold">{student.parents}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-blue-600 p-8 rounded-3xl text-white shadow-xl shadow-blue-200">
            <h3 className="font-bold flex items-center gap-2 mb-2">
              <History className="w-5 h-5" />
              Observação Rápida
            </h3>
            <p className="text-sm opacity-80 leading-relaxed">
              {student.history || 'Nenhuma observação histórica registrada para este aluno.'}
            </p>
          </div>
        </div>

        {/* Timeline & Records */}
        <div className="lg:col-span-2 space-y-8">
          <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
            <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
              <Calendar className="w-6 h-6 text-blue-500" />
              Histórico de Atendimentos
            </h2>
            <div className="space-y-4">
              {appointments.length === 0 ? (
                <p className="text-slate-400 text-sm italic py-4">Nenhum atendimento realizado.</p>
              ) : appointments.map((app, i) => (
                <div key={app.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-slate-400 border border-slate-200 text-xs font-bold">
                      {app.date.toDate().toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-800">{app.type} - {app.status}</p>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Solicitado em {app.createdAt?.toDate().toLocaleDateString('pt-BR')}</p>
                    </div>
                  </div>
                  <button className="text-blue-600 text-xs font-bold hover:underline">Ver Notas</button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                <FileText className="w-6 h-6 text-purple-500" />
                Prontuários e Documentos
              </h2>
              <Lock className="w-4 h-4 text-slate-300" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {records.length === 0 ? (
                <p className="text-slate-400 text-sm italic md:col-span-2 py-4">Nenhum prontuário de acesso restrito disponível para seu perfil.</p>
              ) : records.map(rec => (
                <div key={rec.id} className="p-5 bg-slate-50 rounded-2xl border border-slate-100 hover:border-purple-200 transition-all">
                  <span className="text-[10px] font-black text-purple-600 uppercase tracking-widest">{rec.type}</span>
                  <p className="text-sm font-bold text-slate-800 mt-1 mb-3 line-clamp-2">{rec.content}</p>
                  <div className="flex items-center justify-between mt-auto">
                    <span className="text-[10px] text-slate-400">{rec.createdAt?.toDate().toLocaleDateString('pt-BR')}</span>
                    <button className="text-purple-600 text-[10px] font-black uppercase tracking-wider hover:underline">Acessar</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

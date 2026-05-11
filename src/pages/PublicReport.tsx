import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { collection, query, getDocs, addDoc, serverTimestamp, doc, getDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { School } from '../types';
import { AlertCircle, Send, CheckCircle2, ShieldAlert, Loader2, Home } from 'lucide-react';
import { motion } from 'motion/react';

export default function PublicReport() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [schools, setSchools] = useState<School[]>([]);
  const [text, setText] = useState('');
  const [criticality, setCriticality] = useState<'BAIXO' | 'MEDIO' | 'ALTO'>('BAIXO');
  const [schoolId, setSchoolId] = useState(id || '');
  const [selectedSchool, setSelectedSchool] = useState<School | null>(null);
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [reporterName, setReporterName] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchSchools = async () => {
      try {
        const q = query(collection(db, 'schools'));
        const snapshot = await getDocs(q);
        const schoolList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as School));
        setSchools(schoolList);

        if (id) {
          const school = schoolList.find(s => s.id === id);
          if (school) {
            setSelectedSchool(school);
            setSchoolId(school.id);
          }
        }
      } catch (error) {
        console.error('Error fetching schools:', error);
      }
    };
    fetchSchools();
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schoolId) return alert('Selecione a unidade escolar.');
    if (!text.trim()) return alert('Por favor, descreva a situação.');
    
    setLoading(true);
    try {
      await addDoc(collection(db, 'denuncias'), {
        text,
        criticality,
        schoolId,
        isAnonymous,
        reporterName: isAnonymous ? 'Anônimo' : (reporterName || 'Não identificado'),
        status: 'PENDENTE',
        createdAt: serverTimestamp(),
      });
      setSubmitted(true);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'denuncias');
      alert('Erro ao enviar denúncia. Por favor, tente novamente mais tarde.');
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-[#0F172A] flex items-center justify-center p-6 text-center">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full bg-slate-900 p-12 rounded-[3.5rem] shadow-[0_32px_64px_-16px_rgba(30,58,138,0.3)] border border-slate-800 relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 w-full h-1.5 bg-emerald-500" />
          
          <div className="w-24 h-24 bg-emerald-500/10 text-emerald-500 rounded-3xl flex items-center justify-center mx-auto mb-10 shadow-inner">
            <CheckCircle2 className="w-12 h-12" />
          </div>
          
          <h2 className="text-3xl font-black text-white mb-4 tracking-tight uppercase">Protocolo Enviado</h2>
          <p className="text-slate-400 font-medium leading-relaxed mb-12 text-sm">
            Sua denúncia foi registrada com sucesso sob sigilo absoluto. Nossa equipe técnica analisará as informações imediatamente.
          </p>

          <div className="space-y-3">
            <button 
              onClick={() => {
                setSubmitted(false);
                setText('');
                setReporterName('');
              }}
              className="w-full py-5 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-2xl transition-all uppercase tracking-widest text-[10px] flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              Enviar Novo Relato
            </button>
            <button 
              onClick={() => id ? navigate(`/portal/${id}`) : navigate('/')}
              className="w-full py-5 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-2xl shadow-xl shadow-blue-500/20 transition-all uppercase tracking-widest text-[10px] flex items-center justify-center gap-2"
            >
              <Home className="w-4 h-4" />
              Voltar ao Início
            </button>
          </div>
          
          <p className="mt-10 text-[9px] font-black text-slate-600 uppercase tracking-widest">
            SESI-PE | SEGURANÇA E SIGILO
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-300 pb-12">
      {/* Dynamic Header */}
      <div className="bg-slate-900 pt-12 pb-10 px-6 text-center border-b border-slate-800 flex flex-col items-center">
        <div className="flex items-center gap-2 mb-6">
          <span className="text-3xl font-black text-[#1d4ed8] tracking-tighter">SESI</span>
          <div className="h-6 w-[2px] bg-slate-700 mx-1" />
          <div className="text-left">
            <p className="text-[10px] font-bold text-slate-500 uppercase leading-none">Canal de</p>
            <p className="text-[10px] font-bold text-slate-500 uppercase leading-none">Escuta</p>
          </div>
        </div>
        
        <h1 className="text-2xl font-black text-white tracking-tight uppercase">Relato de Situação</h1>
        <p className="text-xs text-blue-400 font-black uppercase tracking-[0.2em] mt-2">Sigilo Absoluto</p>
      </div>

      <div className="max-w-2xl mx-auto p-6 space-y-8">
        <div className="bg-blue-600/10 border border-blue-500/20 p-4 rounded-2xl flex items-start gap-4">
          <AlertCircle className="w-5 h-5 text-blue-400 mt-1 shrink-0" />
          <p className="text-xs text-blue-200 leading-relaxed font-medium">
            Este canal é exclusivo para denúncias de situações que ocorrem na unidade escolar. Seu relato é anônimo por padrão.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest">Unidade Escolar</label>
              {id && selectedSchool ? (
                <div className="w-full bg-slate-900 border border-blue-500/30 text-blue-400 rounded-2xl px-5 py-4 font-bold flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
                  <span className="text-sm">{selectedSchool.name}</span>
                </div>
              ) : (
                <select
                  required
                  value={schoolId}
                  onChange={(e) => setSchoolId(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 text-white rounded-2xl px-5 py-4 outline-none focus:border-blue-500 transition-all font-bold text-sm appearance-none"
                >
                  <option value="">Selecione a unidade...</option>
                  {schools.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              )}
            </div>

            <div className="space-y-3">
              <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest">Tipo de Situação</label>
              <select
                required
                value={criticality}
                onChange={(e) => setCriticality(e.target.value as any)}
                className="w-full bg-slate-900 border border-slate-800 text-white rounded-2xl px-5 py-4 outline-none focus:border-blue-500 transition-all font-bold text-sm appearance-none"
              >
                <option value="BAIXO">Monitoramento (Baixa gravidade)</option>
                <option value="MEDIO">Urgência Moderada</option>
                <option value="ALTO">Emergência / Alerta Máximo</option>
              </select>
            </div>
          </div>

          <div className="space-y-3">
            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest flex justify-between items-center">
              <span>Relato Detalhado</span>
              <span className="text-[8px] font-black text-slate-600 bg-slate-800 px-2 py-0.5 rounded">Obrigatório</span>
            </label>
            <textarea
              required
              rows={6}
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 text-white rounded-[2rem] px-6 py-5 outline-none focus:border-blue-500 transition-all font-medium text-sm resize-none leading-relaxed"
              placeholder="Descreva o que está acontecendo com o máximo de detalhes possível... (Pessoas envolvidas, data, local, etc)"
            />
          </div>

          <div className="p-8 bg-slate-900/50 rounded-[2.5rem] border border-slate-800 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-emerald-500" />
                  Identificação do Relator
                </h3>
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mt-1">Sua identidade será preservada</p>
              </div>
              <button
                type="button"
                onClick={() => setIsAnonymous(!isAnonymous)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${isAnonymous ? 'bg-emerald-500' : 'bg-slate-700'}`}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${isAnonymous ? 'translate-x-6' : 'translate-x-1'}`} />
              </button>
            </div>

            {!isAnonymous && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
              >
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Seu Nome (Opcional)</label>
                <input
                  type="text"
                  value={reporterName}
                  onChange={(e) => setReporterName(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl px-5 py-4 outline-none focus:border-blue-500 transition-all font-bold text-sm"
                  placeholder="Nome completo ou iniciais"
                />
              </motion.div>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-black rounded-[2rem] shadow-2xl shadow-blue-500/20 transition-all flex items-center justify-center gap-3 uppercase tracking-widest text-[11px]"
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
            {loading ? 'Enviando...' : 'Enviar Relato com Segurança'}
          </button>
        </form>

        <p className="text-center text-[9px] font-black text-slate-500 uppercase tracking-widest mt-12">
          Denúncia anônima conforme diretrizes de segurança SESI-PE
        </p>
      </div>
    </div>
  );
}

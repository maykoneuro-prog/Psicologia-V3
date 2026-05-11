import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { School } from '../types';
import { ShieldAlert, MessageSquare, Loader2 } from 'lucide-react';
import { motion } from 'motion/react';

export default function StudentPortal() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [school, setSchool] = useState<School | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSchool = async () => {
      if (!id) return;
      try {
        const docSnap = await getDoc(doc(db, 'schools', id));
        if (docSnap.exists()) {
          setSchool({ id: docSnap.id, ...docSnap.data() } as School);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchSchool();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-12">
      {/* Header with SESI Logo Style */}
      <div className="bg-white pt-12 pb-8 px-6 text-center border-b border-slate-100 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-blue-600" />
        
        <div className="flex flex-col items-center gap-2 mb-6">
          <div className="flex items-center gap-1">
            <span className="text-3xl font-black text-[#1d4ed8] tracking-tighter">SESI</span>
            <div className="h-6 w-[2px] bg-slate-200 mx-1" />
            <div className="text-left">
              <p className="text-[10px] font-bold text-slate-400 uppercase leading-none">Serviço</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase leading-none">Social</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase leading-none">da Indústria</p>
            </div>
          </div>
        </div>

        <h1 className="text-2xl font-black text-slate-800 tracking-tight">Portal do Aluno</h1>
        <div className="flex items-center justify-center gap-2 mt-1">
          <div className="w-2 h-2 rounded-full bg-emerald-400" />
          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Psicologia</span>
        </div>

        <p className="text-sm text-slate-500 font-medium mt-6 max-w-[240px] mx-auto leading-relaxed">
          Estamos aqui para ouvir e cuidar de você.
        </p>
      </div>

      <div className="px-6 py-8 max-w-md mx-auto space-y-4">
        {/* Unit Info */}
        <div className="text-center mb-8">
          <p className="text-[10px] font-bold text-blue-600 uppercase tracking-widest">{school?.name || 'Unidade SESI-PE'}</p>
        </div>

        {/* Action Cards */}
        <motion.button
          whileTap={{ scale: 0.98 }}
          onClick={() => navigate(`/denuncia/${id}`)}
          className="w-full bg-white p-6 rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/40 flex items-center gap-5 text-left group transition-all"
        >
          <div className="w-14 h-14 bg-red-50 rounded-2xl flex items-center justify-center text-red-500 group-active:scale-90 transition-transform">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-800 leading-tight">Reportar Situação</h2>
            <p className="text-xs text-slate-400 font-medium mt-1">Denúncia anônima e segura</p>
          </div>
        </motion.button>

        {/* Info Box */}
        <div className="mt-12 p-8 bg-slate-50/50 rounded-[2.5rem] border border-slate-100 text-center">
          <div className="flex justify-center mb-4">
            <MessageSquare className="w-6 h-6 text-slate-300" />
          </div>
          <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-3">Canais de Escuta</h3>
          <p className="text-[11px] text-slate-500 font-medium leading-relaxed">
            Sua identidade será preservada. Não tenha medo de pedir ajuda ou relatar algo.
          </p>
        </div>
      </div>

      <footer className="mt-8 text-center px-6">
        <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest">
          Serviço Exclusivo SESI-PE | Sigilo Absoluto
        </p>
      </footer>
    </div>
  );
}

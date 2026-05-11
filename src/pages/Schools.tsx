import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, addDoc, serverTimestamp, query, orderBy, updateDoc, doc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { School } from '../types';
import { Plus, Building2, Phone, FileText, Loader2, AlertCircle, QrCode, X, Download, Printer, CheckCircle2, ShieldAlert } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { motion, AnimatePresence } from 'motion/react';

export default function Schools() {
  const [schools, setSchools] = useState<School[]>([]);
  const [name, setName] = useState('');
  const [cnpj, setCnpj] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [editingSchoolId, setEditingSchoolId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedSchool, setSelectedSchool] = useState<School | null>(null);
  const [showQrModal, setShowQrModal] = useState(false);

  useEffect(() => {
    const q = query(collection(db, 'schools'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, 
      (snap) => {
        setSchools(snap.docs.map(d => ({ id: d.id, ...d.data() } as School)));
        setLoading(false);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'schools');
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const schoolData = {
        name,
        cnpj,
        whatsapp: whatsapp || '',
        updatedAt: serverTimestamp()
      };

      if (editingSchoolId) {
        await updateDoc(doc(db, 'schools', editingSchoolId), schoolData);
      } else {
        await addDoc(collection(db, 'schools'), {
          ...schoolData,
          createdAt: serverTimestamp()
        });
      }
      
      setName('');
      setCnpj('');
      setWhatsapp('');
      setEditingSchoolId(null);
    } catch (err: any) {
      setError(`Erro ao ${editingSchoolId ? 'atualizar' : 'cadastrar'} unidade. Verifique suas permissões.`);
      handleFirestoreError(err, editingSchoolId ? OperationType.UPDATE : OperationType.CREATE, 'schools');
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (school: School) => {
    setName(school.name);
    setCnpj(school.cnpj);
    setWhatsapp(school.whatsapp || '');
    setEditingSchoolId(school.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEdit = () => {
    setName('');
    setCnpj('');
    setWhatsapp('');
    setEditingSchoolId(null);
  };

  const downloadQRCode = () => {
    const svg = document.querySelector('#qr-code-svg') as SVGElement;
    if (!svg) return;
    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.onload = () => {
      canvas.width = img.width + 40;
      canvas.height = img.height + 100;
      if (ctx) {
        ctx.fillStyle = 'white';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 20, 20);
        ctx.fillStyle = '#000';
        ctx.font = 'bold 16px Inter';
        ctx.textAlign = 'center';
        ctx.fillText(selectedSchool?.name || '', canvas.width / 2, img.height + 50);
        ctx.font = '12px Inter';
        ctx.fillText('Portal de Denúncias SESI', canvas.width / 2, img.height + 75);
      }
      const pngFile = canvas.toDataURL('image/png');
      const downloadLink = document.createElement('a');
      downloadLink.download = `qrcode-denuncia-${selectedSchool?.name}.png`;
      downloadLink.href = pngFile;
      downloadLink.click();
    };
    img.src = 'data:image/svg+xml;base64,' + btoa(svgData);
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Carregando unidades...</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <header>
        <h1 className="text-xl font-bold text-slate-800">Unidades Escolares</h1>
        <p className="text-xs text-slate-400 font-medium tracking-tight">Gerenciamento centralizado das unidades da rede SESI-PE.</p>
      </header>

      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-sm font-bold text-slate-700 flex items-center gap-2 uppercase tracking-widest">
            <Plus className="w-4 h-4 text-blue-700" />
            {editingSchoolId ? 'Editar Unidade' : 'Registrar Nova Unidade'}
          </h2>
          {editingSchoolId && (
            <button 
              onClick={cancelEdit}
              className="text-[10px] font-bold text-red-500 uppercase tracking-widest hover:underline"
            >
              Cancelar Edição
            </button>
          )}
        </div>
        
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-100 rounded-lg flex items-center gap-3 text-red-600 text-xs font-bold uppercase tracking-tight">
            <AlertCircle className="w-4 h-4" />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Nome da Unidade</label>
            <input 
              required 
              value={name} 
              onChange={e => setName(e.target.value)} 
              placeholder="Ex: SESI Ibura" 
              className="w-full px-4 py-2.5 rounded-lg bg-slate-50/50 border border-transparent focus:border-blue-200 focus:ring-1 focus:ring-blue-100 outline-none transition-all text-xs font-medium" 
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">CNPJ</label>
            <input 
              required 
              value={cnpj} 
              onChange={e => setCnpj(e.target.value)} 
              placeholder="00.000.000/0000-00" 
              className="w-full px-4 py-2.5 rounded-lg bg-slate-50/50 border border-transparent focus:border-blue-200 focus:ring-1 focus:ring-blue-100 outline-none transition-all text-xs font-medium" 
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">WhatsApp de Contato (Opcional)</label>
            <input 
              value={whatsapp} 
              onChange={e => setWhatsapp(e.target.value)} 
              placeholder="(81) 00000-0000" 
              className="w-full px-4 py-2.5 rounded-lg bg-slate-50/50 border border-transparent focus:border-blue-200 focus:ring-1 focus:ring-blue-100 outline-none transition-all text-xs font-medium" 
            />
          </div>
          <div className="md:col-span-3">
            <button 
              type="submit" 
              disabled={submitting}
              className={`w-full py-3 ${editingSchoolId ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-blue-700 hover:bg-blue-800'} text-white text-[10px] font-bold rounded-lg shadow-sm transition-all uppercase tracking-widest flex items-center justify-center gap-2 disabled:opacity-50`}
            >
              {submitting && <Loader2 className="w-3 h-3 animate-spin" />}
              {submitting ? 'PROCESSANDO...' : editingSchoolId ? 'SALVAR ALTERAÇÕES' : 'CONCLUIR CADASTRO'}
            </button>
          </div>
        </form>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {schools.map(school => (
          <div 
            key={school.id} 
            onClick={() => startEdit(school)}
            className={`bg-white p-5 rounded-xl border transition-all group cursor-pointer ${
              editingSchoolId === school.id ? 'border-emerald-500 ring-1 ring-emerald-500/20 shadow-md' : 'border-slate-200 shadow-sm hover:border-blue-300'
            }`}
          >
            <div className="flex items-start gap-4">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors border ${
                editingSchoolId === school.id ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-slate-50 text-slate-400 group-hover:bg-blue-50 group-hover:text-blue-700 border-slate-100'
              }`}>
                <Building2 className="w-5 h-5 opacity-80" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-slate-800 truncate">{school.name}</p>
                  {editingSchoolId === school.id && (
                    <span className="text-[8px] font-black text-emerald-600 uppercase tracking-widest bg-emerald-50 px-1.5 py-0.5 rounded">Editando</span>
                  )}
                </div>
                <div className="mt-3 space-y-1">
                  <div className="flex items-center gap-2 text-[10px] text-slate-400 font-bold uppercase tracking-tight">
                    <FileText className="w-3 h-3" />
                    {school.cnpj}
                  </div>
                  <div className="flex items-center gap-2 text-[10px] text-slate-400 font-bold uppercase tracking-tight">
                    <Phone className="w-3 h-3" />
                    {school.whatsapp}
                  </div>
                </div>
              </div>
            </div>
            <div className="mt-4 pt-4 border-t border-slate-50 flex justify-end">
              <button 
                onClick={(e) => { e.stopPropagation(); setSelectedSchool(school); setShowQrModal(true); }}
                className="flex items-center gap-2 text-[9px] font-black uppercase tracking-widest text-blue-600 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-lg transition-all"
              >
                <QrCode className="w-3 h-3" />
                Gerar QR Code
              </button>
            </div>
          </div>
        ))}
        {schools.length === 0 && !loading && (
          <div className="col-span-full py-20 text-center text-xs text-slate-300 italic">Nenhuma unidade cadastrada.</div>
        )}
      </div>

      <AnimatePresence>
        {showQrModal && selectedSchool && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm print:p-0 print:bg-white overflow-y-auto">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white w-full max-w-xl rounded-[2rem] overflow-hidden shadow-2xl print:shadow-none print:w-full print:max-w-none my-8"
            >
              {/* Header */}
              <div className="px-8 py-6 border-b border-slate-50 flex items-center justify-between bg-white print:hidden">
                <div className="flex items-center gap-2">
                  <QrCode className="w-5 h-5 text-blue-600" />
                  <h2 className="text-sm font-bold text-slate-800 uppercase tracking-widest">Cartaz de Divulgação</h2>
                </div>
                <button onClick={() => setShowQrModal(false)} className="p-2 bg-slate-50 rounded-full text-slate-400 hover:text-slate-600 transition-colors"><X className="w-4 h-4" /></button>
              </div>

              {/* Poster Body */}
              <div id="print-area" className="p-8 md:p-12 bg-white print:p-0">
                <div className="border border-slate-100 rounded-[2.5rem] p-8 md:p-12 relative overflow-hidden bg-white shadow-sm ring-1 ring-slate-50">
                  {/* Decorative Elements */}
                  <div className="absolute top-0 left-0 w-full h-1.5 bg-blue-600" />
                  
                  {/* Logo SESI Content */}
                  <div className="flex flex-col items-center gap-1 mb-8">
                    <div className="flex items-center gap-2">
                      <span className="text-4xl font-black text-[#1d4ed8] tracking-tighter">SESI</span>
                      <div className="h-8 w-[2.5px] bg-slate-200 mx-1" />
                      <div className="text-left">
                        <p className="text-[11px] font-black text-slate-400 uppercase leading-none">Serviço Social</p>
                        <p className="text-[11px] font-black text-slate-300 uppercase leading-none">da Indústria</p>
                      </div>
                    </div>
                  </div>

                  <div className="text-center mb-12">
                    <h1 className="text-2xl font-black text-slate-800 uppercase tracking-tight mb-1">{selectedSchool.name}</h1>
                    <p className="text-[11px] font-black text-slate-400 uppercase tracking-[0.3em]">Portal do Aluno</p>
                  </div>

                  <div className="flex flex-col md:flex-row items-center gap-12">
                    {/* Steps List */}
                    <div className="flex-1 space-y-10 relative">
                      {/* Vertical line connector */}
                      <div className="absolute left-6 top-6 bottom-6 w-[1.5px] bg-gradient-to-b from-blue-100 via-emerald-100 to-amber-100 hidden md:block" />
                      
                      <div className="flex items-start gap-4 relative z-10">
                        <div className="w-12 h-12 shrink-0 bg-blue-500 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-blue-200">
                          <Phone className="w-6 h-6 rotate-12" />
                        </div>
                        <div>
                          <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest mb-1">Passo 01</p>
                          <p className="text-xs text-slate-600 font-bold leading-tight">Escaneie o código abaixo com a câmera do seu celular.</p>
                        </div>
                      </div>

                      <div className="flex items-start gap-4 relative z-10">
                        <div className="w-12 h-12 shrink-0 bg-emerald-500 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-emerald-200">
                          <Download className="w-6 h-6 -rotate-12" />
                        </div>
                        <div>
                          <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mb-1">Passo 02</p>
                          <p className="text-xs text-slate-600 font-bold leading-tight">Ao entrar no Portal do Aluno, confira as opções disponíveis.</p>
                        </div>
                      </div>

                      <div className="flex items-start gap-4 relative z-10">
                        <div className="w-12 h-12 shrink-0 bg-amber-500 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-amber-200">
                          <FileText className="w-6 h-6" />
                        </div>
                        <div>
                          <p className="text-[10px] font-black text-amber-600 uppercase tracking-widest mb-1">Passo 03</p>
                          <p className="text-xs text-slate-600 font-bold leading-tight">Escolha "Reportar Situação" para enviar seu relato de forma segura.</p>
                        </div>
                      </div>
                    </div>

                    {/* QR Code Frame */}
                    <div className="relative group shrink-0">
                      <div className="absolute inset-0 bg-blue-600 blur-3xl opacity-5 rounded-full group-hover:opacity-10 transition-opacity" />
                      <div className="relative p-6 bg-white border border-slate-50 rounded-[2.5rem] shadow-2xl shadow-blue-100 flex items-center justify-center">
                        <QRCodeSVG 
                          id="qr-code-svg"
                          value={`${window.location.origin}/portal/${selectedSchool.id}`}
                          size={180}
                          level="H"
                          includeMargin={true}
                        />
                        <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-white rounded-full border border-slate-50 shadow-lg flex items-center justify-center text-emerald-500">
                           <CheckCircle2 className="w-5 h-5" />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-16 text-center border-t border-slate-50 pt-8 flex flex-col items-center gap-4">
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                       <ShieldAlert className="w-3 h-3 text-rose-500" />
                       Serviço Exclusivo SESI-PE | Sigilo Absoluto
                    </p>
                    <div className="flex gap-2">
                      <div className="w-2.5 h-2.5 rounded-full bg-blue-100" />
                      <div className="w-2.5 h-2.5 rounded-full bg-emerald-100" />
                      <div className="w-2.5 h-2.5 rounded-full bg-amber-100" />
                      <div className="w-2.5 h-2.5 rounded-full bg-rose-100" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Actions Footer */}
              <div className="px-8 py-6 bg-slate-50/50 border-t border-slate-100 flex flex-wrap gap-3 justify-center items-center print:hidden">
                <button 
                  onClick={() => setShowQrModal(false)}
                  className="px-6 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-widest hover:bg-white rounded-xl transition-all"
                >
                  Fechar
                </button>
                <button 
                  onClick={downloadQRCode}
                  className="px-6 py-3 bg-white border border-slate-200 text-slate-700 text-[10px] font-bold rounded-xl hover:bg-slate-50 transition-all uppercase tracking-widest flex items-center gap-2"
                >
                  <QrCode className="w-4 h-4" />
                  Apenas QR
                </button>
                <button 
                  onClick={handlePrint}
                  className="px-8 py-3 bg-blue-600 text-white text-[10px] font-bold rounded-xl hover:bg-blue-700 shadow-xl shadow-blue-200 transition-all uppercase tracking-widest flex items-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  Baixar Cartaz Completo
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}


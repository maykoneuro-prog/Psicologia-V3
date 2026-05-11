import React, { useState } from 'react';
import { Sparkles, Send, Copy, RotateCcw, BrainCircuit, Type, FileSearch } from 'lucide-react';
import { generateDynamics, assistText } from '../lib/gemini';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';

export default function IATools() {
  const [activeTool, setActiveTool] = useState<'DYNAMICS' | 'WRITER'>('DYNAMICS');
  const [prompt, setPrompt] = useState({ topic: '', grade: '5º Ano' });
  const [writerText, setWriterText] = useState('');
  const [writerInstruction, setWriterInstruction] = useState('Melhorar a clareza e formalidade deste relatório escolar.');
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);

  const handleGenerateDynamics = async () => {
    if (!prompt.topic) return;
    setLoading(true);
    setResult('');
    try {
      const res = await generateDynamics(prompt.topic, prompt.grade);
      setResult(res || '');
    } catch (error) {
      console.error(error);
      setResult('Erro ao gerar dinâmica. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const handleWriterAssist = async () => {
    if (!writerText) return;
    setLoading(true);
    setResult('');
    try {
      const res = await assistText(writerText, writerInstruction);
      setResult(res || '');
    } catch (error) {
      console.error(error);
      setResult('Erro ao processar texto. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(result);
    alert('Copiado para a área de transferência!');
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-blue-600 to-indigo-600 p-8 rounded-3xl text-white shadow-xl shadow-blue-200">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Sparkles className="w-8 h-8 text-blue-200" />
            Assistente de IA Gemini
          </h1>
          <p className="opacity-80 mt-1 max-w-md">Potencialize seu trabalho pedagógico e clínico com inteligência artificial generativa.</p>
        </div>
        <div className="flex bg-white/10 p-1 rounded-2xl backdrop-blur-sm border border-white/20">
          <button 
            onClick={() => { setActiveTool('DYNAMICS'); setResult(''); }}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${activeTool === 'DYNAMICS' ? 'bg-white text-blue-600 shadow-sm' : 'text-white/70 hover:text-white'}`}
          >
            Gerador de Dinâmicas
          </button>
          <button 
            onClick={() => { setActiveTool('WRITER'); setResult(''); }}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${activeTool === 'WRITER' ? 'bg-white text-blue-600 shadow-sm' : 'text-white/70 hover:text-white'}`}
          >
            Assistente de Escrita
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Tool Config */}
        <div className="space-y-6 bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
          {activeTool === 'DYNAMICS' ? (
            <div className="space-y-6">
              <div className="flex items-center gap-3 text-slate-800">
                <BrainCircuit className="w-6 h-6 text-blue-500" />
                <h2 className="text-xl font-bold">Gerar Dinâmica / Atividade</h2>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Tema ou Desafio</label>
                  <input 
                    value={prompt.topic}
                    onChange={e => setPrompt({...prompt, topic: e.target.value})}
                    placeholder="Ex: Empatia, bullying, cooperação..." 
                    className="w-full px-4 py-4 rounded-2xl bg-slate-50 border-none outline-none focus:ring-2 focus:ring-blue-500 text-slate-700" 
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Série / Nível</label>
                  <select 
                    value={prompt.grade}
                    onChange={e => setPrompt({...prompt, grade: e.target.value})}
                    className="w-full px-4 py-4 rounded-2xl bg-slate-50 border-none outline-none focus:ring-2 focus:ring-blue-500 text-slate-700"
                  >
                    <option>1º ao 5º Ano (Fundamental I)</option>
                    <option>6º ao 9º Ano (Fundamental II)</option>
                    <option>Ensino Médio</option>
                  </select>
                </div>
                <button 
                  onClick={handleGenerateDynamics}
                  disabled={loading}
                  className="w-full py-4 bg-blue-600 text-white font-bold rounded-2xl shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Sparkles className="w-5 h-5" />
                  {loading ? 'Processando...' : 'Gerar Dinâmica com IA'}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex items-center gap-3 text-slate-800">
                <Type className="w-6 h-6 text-blue-500" />
                <h2 className="text-xl font-bold">Revisão e Sugestão de Texto</h2>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Instrução para a IA</label>
                  <select 
                    value={writerInstruction}
                    onChange={e => setWriterInstruction(e.target.value)}
                    className="w-full px-4 py-4 rounded-2xl bg-slate-50 border-none outline-none focus:ring-2 focus:ring-blue-500 text-slate-700"
                  >
                    <option>Melhorar a clareza e formalidade deste relatório escolar.</option>
                    <option>Sugerir 3 parágrafos de conclusão para este prontuário.</option>
                    <option>Corrigir gramática e tornar o tom mais empático.</option>
                    <option>Resumir o texto em 5 pontos principais.</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Texto Original</label>
                  <textarea 
                    rows={6}
                    value={writerText}
                    onChange={e => setWriterText(e.target.value)}
                    placeholder="Cole seu texto aqui..." 
                    className="w-full px-4 py-4 rounded-2xl bg-slate-50 border-none outline-none focus:ring-2 focus:ring-blue-500 text-slate-700 resize-none" 
                  />
                </div>
                <button 
                  onClick={handleWriterAssist}
                  disabled={loading}
                  className="w-full py-4 bg-indigo-600 text-white font-bold rounded-2xl shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Send className="w-5 h-5" />
                  {loading ? 'Processando...' : 'Refinar Texto com IA'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Result Area */}
        <div className={`bg-white p-8 rounded-3xl border border-slate-100 shadow-sm relative min-h-[400px] flex flex-col ${!result && !loading ? 'items-center justify-center' : ''}`}>
          <AnimatePresence mode="wait">
            {loading ? (
              <motion.div 
                key="loading"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="flex flex-col items-center gap-4 text-slate-400"
              >
                <div className="w-12 h-12 border-4 border-blue-100 border-t-blue-600 rounded-full animate-spin"></div>
                <p className="text-sm font-medium animate-pulse">Gemini está pensando...</p>
              </motion.div>
            ) : result ? (
              <motion.div 
                key="result"
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                className="w-full h-full flex flex-col"
              >
                <div className="flex items-center justify-between mb-6 border-b border-slate-50 pb-4">
                  <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Resultado Sugerido</h3>
                  <div className="flex gap-2">
                    <button onClick={copyToClipboard} className="p-2 hover:bg-slate-50 rounded-lg text-slate-400 hover:text-blue-600 transition-all" title="Copiar">
                      <Copy className="w-5 h-5" />
                    </button>
                    <button onClick={() => setResult('')} className="p-2 hover:bg-slate-50 rounded-lg text-slate-400 hover:text-red-500 transition-all" title="Limpar">
                      <RotateCcw className="w-5 h-5" />
                    </button>
                  </div>
                </div>
                <div className="flex-1 prose prose-slate max-w-none prose-sm overflow-auto max-h-[500px]">
                  <ReactMarkdown>{result}</ReactMarkdown>
                </div>
              </motion.div>
            ) : (
              <div className="text-center space-y-4">
                <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto text-slate-200">
                  <Sparkles className="w-8 h-8" />
                </div>
                <p className="text-slate-400 text-sm max-w-xs mx-auto">O resultado da inteligência artificial aparecerá aqui após o processamento.</p>
              </div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

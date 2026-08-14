import React, { useState } from 'react';
import { 
  Bot, 
  Send, 
  Sparkles, 
  X
} from 'lucide-react';
import { useHospitalStore } from '../store/useHospitalStore';
import { calculateTriage } from '../utils/triageCalculator';
import type { TriageResult } from '../utils/triageCalculator';
import type { Vitals } from '../types/hospital';

export const AiTriageChatbot: React.FC = () => {
  const { submitTriage, checkInPatient } = useHospitalStore();
  const [isOpen, setIsOpen] = useState(false);
  const [inputSymptom, setInputSymptom] = useState('');
  
  const [messages, setMessages] = useState<Array<{
    sender: 'USER' | 'AI';
    text: string;
    triageRes?: TriageResult;
    vitalsParsed?: Vitals;
  }>>([
    {
      sender: 'AI',
      text: 'Hello! I am PulseAI Triage Assistant. Describe any patient symptoms (e.g. "55yr male with acute chest pain, SpO2 90%, heart rate 110") for instant ESI triage scoring.',
    },
  ]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputSymptom.trim()) return;

    const userText = inputSymptom;
    setInputSymptom('');

    const updatedMessages = [
      ...messages,
      { sender: 'USER' as const, text: userText }
    ];

    const lower = userText.toLowerCase();
    const spo2Match = lower.match(/spo2\s*[:=]?\s*(\d+)/) || lower.match(/(\d+)\s*%\s*spo2/);
    const hrMatch = lower.match(/heart\s*rate\s*[:=]?\s*(\d+)/) || lower.match(/(\d+)\s*bpm/);
    const painMatch = lower.match(/pain\s*[:=]?\s*(\d+)/);

    const vitals: Vitals = {
      oxygenSat: spo2Match ? Number(spo2Match[1]) : lower.includes('chest pain') ? 91 : 97,
      heartRate: hrMatch ? Number(hrMatch[1]) : lower.includes('chest pain') ? 112 : 80,
      painScale: painMatch ? Number(painMatch[1]) : lower.includes('severe') ? 8 : 4,
      systolicBP: lower.includes('high bp') ? 165 : 125,
      diastolicBP: 82,
      temperature: lower.includes('fever') ? 39.2 : 37.0,
    };

    const triageRes = calculateTriage(userText, vitals);

    const aiReplyText = `[PulseAI Assessment]: Analyzed complaint. Category: ${triageRes.category} (Score: ${triageRes.calculatedScore} pts). Key factors: ${triageRes.reasoning.join(' ')}`;

    setMessages([
      ...updatedMessages,
      {
        sender: 'AI',
        text: aiReplyText,
        triageRes,
        vitalsParsed: vitals,
      },
    ]);
  };

  const handleAutoSubmitToQueue = (symptomText: string, vitals?: Vitals) => {
    const newItem = checkInPatient({
      firstName: 'AI-Triaged',
      lastName: 'Patient',
      dob: '1980-01-01',
      gender: 'Unspecified',
      phone: '+1 (555) 321-4321',
      chiefComplaint: symptomText,
      departmentId: 'dept-er',
    });

    if (vitals) {
      submitTriage(newItem.id, vitals, symptomText, 'PulseAI Clinical Engine');
    }
  };

  return (
    <div className="fixed bottom-20 right-4 z-40">
      
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-2 px-4 py-3 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-extrabold text-xs rounded-full shadow-2xl shadow-cyan-500/30 transition transform hover:scale-105 border border-cyan-400/40"
        >
          <Bot className="w-5 h-5 text-cyan-200 animate-pulse" />
          <span>PulseAI Triage Assistant</span>
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-400"></span>
          </span>
        </button>
      )}

      {isOpen && (
        <div className="glass-panel max-w-sm w-80 sm:w-96 rounded-2xl border border-cyan-500/30 shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
          
          <div className="p-3.5 bg-gradient-to-r from-cyan-950 via-slate-900 to-slate-950 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-cyan-500/20 text-cyan-400 rounded-lg">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-white">PulseAI Triage Assistant</h4>
                <p className="text-[10px] text-slate-400">Manchester & ESI Natural Language Parser</p>
              </div>
            </div>

            <button onClick={() => setIsOpen(false)} className="text-slate-400 hover:text-white p-1">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3 h-80 overflow-y-auto space-y-3 font-sans text-xs bg-slate-950/80">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${m.sender === 'USER' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`p-3 rounded-2xl max-w-[88%] ${
                    m.sender === 'USER'
                      ? 'bg-cyan-600 text-white rounded-br-none'
                      : 'bg-slate-900 text-slate-200 border border-slate-800 rounded-bl-none'
                  }`}
                >
                  <p className="leading-relaxed">{m.text}</p>

                  {m.triageRes && (
                    <div className="mt-2.5 p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${m.triageRes.colorClass}`}>
                          {m.triageRes.badgeText}
                        </span>
                        <span className="font-mono text-cyan-400 font-bold text-xs">{m.triageRes.calculatedScore} pts</span>
                      </div>

                      <button
                        onClick={() => handleAutoSubmitToQueue(m.text, m.vitalsParsed)}
                        className="w-full py-1 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 rounded-lg text-[10px] font-bold transition flex items-center justify-center gap-1"
                      >
                        <Sparkles className="w-3 h-3 text-cyan-400" /> Dispatch to ER Queue Now
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={handleSend} className="p-2.5 bg-slate-900 border-t border-slate-800 flex items-center gap-2">
            <input
              type="text"
              value={inputSymptom}
              onChange={(e) => setInputSymptom(e.target.value)}
              placeholder="e.g. Chest pain, SpO2 89%, fever..."
              className="flex-1 glass-input px-3 py-1.5 rounded-xl text-xs"
            />
            <button
              type="submit"
              className="p-2 bg-cyan-500 hover:bg-cyan-400 text-white rounded-xl shadow-md transition"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>

        </div>
      )}

    </div>
  );
};

import React, { useState } from 'react';
import { 
  Trophy, 
  Volume2, 
  VolumeX, 
  Zap, 
  AlertTriangle, 
  TrendingUp
} from 'lucide-react';
import { useHospitalStore } from '../store/useHospitalStore';
import { sounds } from '../utils/soundEffects';

interface HackathonDemoBarProps {
  onOpenPitchModal: () => void;
}

export const HackathonDemoBar: React.FC<HackathonDemoBarProps> = ({ onOpenPitchModal }) => {
  const { 
    setCurrentRole, 
    reserveEmergencyBedAndCheckIn, 
    triggerRaceConditionTest, 
    tickEscalation,
    hospitals
  } = useHospitalStore();

  const [voiceOn, setVoiceOn] = useState(true);

  const toggleVoice = () => {
    const nextState = !voiceOn;
    setVoiceOn(nextState);
    sounds.voiceAnnouncementsEnabled = nextState;
  };

  const runScenario1 = () => {
    setCurrentRole('PATIENT');

    reserveEmergencyBedAndCheckIn({
      firstName: 'Judge',
      lastName: 'Demo',
      phone: '+1 (555) 911-HACK',
      hospitalId: hospitals[0].id,
      accidentDetails: 'Multi-vehicle highway pileup. Severe head trauma and respiratory distress.',
    });
  };

  const runScenario2 = async () => {
    setCurrentRole('DOCTOR');
    await triggerRaceConditionTest();
  };

  const runScenario3 = () => {
    setCurrentRole('TRIAGE_NURSE');
    tickEscalation();
    tickEscalation();
    tickEscalation();
    sounds.playSuccessChime();
  };

  return (
    <div className="w-full bg-gradient-to-r from-amber-500/10 via-cyan-500/10 to-blue-500/10 border-b border-amber-500/30 px-4 py-2 text-xs">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3">
        
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-extrabold border border-amber-500/40 uppercase tracking-wider">
            <Trophy className="w-3.5 h-3.5 text-amber-400 animate-bounce" /> HACKATHON DEMO MODE
          </div>
          <span className="text-slate-400 hidden lg:inline">1-Click Judge Storylines:</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={runScenario1}
            className="flex items-center gap-1.5 px-3 py-1 bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/40 rounded-lg font-bold transition shadow-sm"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-amber-300" />
            <span>Story 1: Mass Casualty SOS</span>
          </button>

          <button
            onClick={runScenario2}
            className="flex items-center gap-1.5 px-3 py-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 rounded-lg font-bold transition shadow-sm"
          >
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span>Story 2: Redis Race Guard</span>
          </button>

          <button
            onClick={runScenario3}
            className="flex items-center gap-1.5 px-3 py-1 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 rounded-lg font-bold transition shadow-sm"
          >
            <TrendingUp className="w-3.5 h-3.5 text-cyan-400" />
            <span>Story 3: Priority Escalation</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={toggleVoice}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-semibold border transition ${
              voiceOn
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                : 'bg-slate-800 text-slate-400 border-slate-700'
            }`}
            title="Toggle Web Speech Voice Synthesizer PA Announcements"
          >
            {voiceOn ? <Volume2 className="w-3.5 h-3.5 text-emerald-400" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{voiceOn ? 'PA Voice ON' : 'PA Voice OFF'}</span>
          </button>

          <button
            onClick={onOpenPitchModal}
            className="flex items-center gap-1.5 px-3 py-1 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black rounded-lg shadow-md transition"
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>Judge Pitch Deck</span>
          </button>
        </div>

      </div>
    </div>
  );
};

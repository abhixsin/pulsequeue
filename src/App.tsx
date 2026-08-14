import { Navbar } from './components/Navbar';
import { PatientPortal } from './components/PatientPortal';
import { TriageDashboard } from './components/TriageDashboard';
import { DoctorDashboard } from './components/DoctorDashboard';
import { AdminAnalytics } from './components/AdminAnalytics';
import { SimulatorControls } from './components/SimulatorControls';
import { AiTriageChatbot } from './components/AiTriageChatbot';
import { useHospitalStore } from './store/useHospitalStore';

export function App() {
  const { currentRole } = useHospitalStore();

  return (
    <div className="min-h-screen bg-[#0b0f19] text-slate-100 font-sans selection:bg-cyan-500 selection:text-white flex flex-col pb-24">
      
      {/* Header Navigation */}
      <Navbar />

      {/* Main Role Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 lg:px-8 py-6">
        {currentRole === 'PATIENT' && <PatientPortal />}
        {(currentRole === 'TRIAGE_NURSE' || currentRole === 'RECEPTIONIST') && <TriageDashboard />}
        {currentRole === 'DOCTOR' && <DoctorDashboard />}
        {currentRole === 'ADMIN' && <AdminAnalytics />}
      </main>

      {/* Floating Interactive Controls */}
      <SimulatorControls />
      <AiTriageChatbot />

    </div>
  );
}

export default App;

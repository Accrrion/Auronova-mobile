import React, { useState, useEffect, useRef } from 'react';
import { ViewState, AddonType, Project, LogEntry, AddonTemplate } from './types';
import { engine } from './services/engine';
import { dbService } from './services/db';
import { geminiService } from './services/geminiService';

// --- Icons ---
const IconCube = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m21.12 6.4-6.05-4.06a2 2 0 0 0-2.17-.05L2.9 8.36a2 2 0 0 0-.96 1.76v5.82a2 2 0 0 0 .96 1.76l9.95 6.02a2 2 0 0 0 2.17-.05l6.05-4.06a2 2 0 0 0 .96-1.76V8.16a2 2 0 0 0-.96-1.76Z"/><path d="m7 7 10 10"/><path d="m17 7-10 10"/></svg>;
const IconCode = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>;
const IconBox = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>;
const IconCheck = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>;
const IconPlus = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>;
const IconCloud = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.5 19c0-3.037-2.463-5.5-5.5-5.5S6.5 15.963 6.5 19"/><path d="M20 16.952c1.774.205 3.15 1.71 3.15 3.548 0 1.93-1.57 3.5-3.5 3.5h-15C2.57 24 1 22.43 1 20.5c0-1.838 1.376-3.343 3.15-3.548"/><path d="M12 13.5V3"/></svg>;
const IconDownload = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>;

// --- Components ---

const Terminal = ({ logs }: { logs: LogEntry[] }) => {
  const endRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  return (
    <div className="bg-black/80 font-mono text-xs p-4 rounded-lg h-48 overflow-y-auto border border-gray-700 shadow-inner">
      {logs.length === 0 && <span className="text-gray-500 opacity-50">Auronova Engine Ready...</span>}
      {logs.map((log) => (
        <div key={log.id} className="mb-1">
          <span className="text-gray-500 mr-2">[{new Date(log.timestamp).toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })}]</span>
          <span className={`font-bold mr-2 ${
            log.source === 'DB' ? 'text-blue-400' :
            log.source === 'PHI-3.5' ? 'text-purple-400' :
            log.source === 'CLIP' ? 'text-pink-400' :
            log.source === 'CLOUD' ? 'text-cyan-400' :
            'text-green-400'
          }`}>{log.source}:</span>
          <span className={log.status === 'ERROR' ? 'text-red-400' : 'text-gray-300'}>{log.message}</span>
        </div>
      ))}
      <div ref={endRef} />
    </div>
  );
};

const Header = ({ title }: { title: string }) => (
  <div className="bg-gray-900 border-b border-gray-800 p-4 sticky top-0 z-10">
    <h1 className="text-lg font-bold tracking-tight text-white flex items-center gap-2">
      <div className="w-2 h-2 rounded-full bg-aurora-500 animate-pulse"></div>
      {title}
    </h1>
  </div>
);

// --- Pages ---

const Home = ({ onViewChange, onProjectSelect }: { onViewChange: (v: ViewState) => void, onProjectSelect: (p: Project) => void }) => {
  const [projects, setProjects] = useState<Project[]>([]);
  const importInputRef = useRef<HTMLInputElement>(null);
  const [isImporting, setIsImporting] = useState(false);
  
  useEffect(() => {
    setProjects(dbService.getProjects());
  }, []);

  const handleImportClick = () => importInputRef.current?.click();

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setIsImporting(true);
      const result = await engine.processRequest({
        action: 'IMPORT',
        params: { file: e.target.files[0] }
      });
      setIsImporting(false);
      if (result.success) {
        setProjects(dbService.getProjects());
      } else {
        alert("Import failed: " + result.error);
      }
    }
  };

  return (
    <div className="p-4 space-y-6">
      <div className="grid grid-cols-2 gap-4">
        <button 
          onClick={() => onViewChange(ViewState.CREATE)}
          className="bg-gray-800 hover:bg-gray-750 active:scale-95 transition-all p-6 rounded-xl border border-gray-700 flex flex-col items-center justify-center gap-3"
        >
          <div className="w-12 h-12 rounded-full bg-aurora-500/10 flex items-center justify-center text-aurora-400">
            <IconPlus />
          </div>
          <span className="font-semibold text-sm">New Add-on</span>
        </button>
        <button 
          onClick={handleImportClick}
          disabled={isImporting}
          className="bg-gray-800 hover:bg-gray-750 active:scale-95 transition-all p-6 rounded-xl border border-gray-700 flex flex-col items-center justify-center gap-3"
        >
          <div className="w-12 h-12 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-400">
            {isImporting ? <div className="animate-spin w-6 h-6 border-2 border-blue-500 rounded-full border-t-transparent"></div> : <IconBox />}
          </div>
          <span className="font-semibold text-sm">{isImporting ? 'Analyzing...' : 'Import Zip'}</span>
          <input type="file" ref={importInputRef} onChange={handleImportFile} className="hidden" accept=".zip,.mcpack" />
        </button>
      </div>

      <div>
        <h2 className="text-gray-400 text-xs font-bold uppercase tracking-wider mb-3">Recent Projects</h2>
        {projects.length === 0 ? (
          <div className="text-center py-10 text-gray-600 text-sm border-2 border-dashed border-gray-800 rounded-xl">
            No active projects found in local DB.
          </div>
        ) : (
          <div className="space-y-3">
            {projects.map(p => (
              <div key={p.id} onClick={() => onProjectSelect(p)} className="bg-gray-800 border border-gray-700 p-4 rounded-xl flex items-center justify-between active:bg-gray-750">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-xs font-bold ${p.validation_status === 'VALID' ? 'bg-green-900/30 text-green-400' : 'bg-yellow-900/30 text-yellow-400'}`}>
                    {p.type[0]}
                  </div>
                  <div>
                    <div className="font-semibold text-sm">{p.name}</div>
                    <div className="text-xs text-gray-500">{p.identifier}</div>
                  </div>
                </div>
                <div className="text-gray-500">
                   <IconCube />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const CreateAddon = ({ onBack, onComplete }: { onBack: () => void, onComplete: (p: Project) => void }) => {
  const [type, setType] = useState<AddonType>(AddonType.ITEM);
  const [name, setName] = useState('');
  const [identifier, setIdentifier] = useState('aurora:example');
  const [isProcessing, setIsProcessing] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [advisorOpen, setAdvisorOpen] = useState(false);
  const [advisorQuery, setAdvisorQuery] = useState('');
  const [advisorResponse, setAdvisorResponse] = useState('');

  const handleCreate = async () => {
    setIsProcessing(true);
    setLogs([]);
    
    // Call the "Local AI" Engine
    const result = await engine.processRequest({
      action: 'CREATE',
      params: { type, name, identifier }
    });

    setLogs(result.logs);
    
    if (result.success && result.data) {
       setTimeout(() => {
         setIsProcessing(false);
         onComplete(result.data);
       }, 1000);
    } else {
      setIsProcessing(false);
    }
  };

  const handleCloudAdvice = async () => {
    if (!advisorQuery.trim()) return;
    setAdvisorResponse('Asking Gemini...');
    const response = await geminiService.getAdvisory(advisorQuery, logs);
    setAdvisorResponse(response);
  };

  return (
    <div className="p-4 flex flex-col h-full">
      <button onClick={onBack} className="text-gray-400 text-sm mb-4 hover:text-white flex items-center gap-1">← Back</button>
      
      <div className="flex-1 space-y-6 overflow-y-auto pb-20">
        <div>
          <label className="text-xs font-bold text-gray-500 uppercase block mb-2">Add-on Type</label>
          <div className="flex gap-2">
            {[AddonType.ITEM, AddonType.BLOCK, AddonType.ENTITY].map(t => (
              <button 
                key={t}
                onClick={() => setType(t)}
                className={`flex-1 py-3 text-xs font-bold rounded-lg border ${type === t ? 'bg-aurora-500/20 border-aurora-500 text-aurora-400' : 'bg-gray-800 border-gray-700 text-gray-400'}`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-xs font-bold text-gray-500 uppercase block mb-2">Display Name</label>
          <input 
            type="text" 
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full bg-gray-800 border border-gray-700 rounded-lg p-3 text-white focus:outline-none focus:border-aurora-500"
            placeholder="e.g. Ruby Sword"
          />
        </div>

        <div>
          <label className="text-xs font-bold text-gray-500 uppercase block mb-2">Identifier</label>
          <input 
            type="text" 
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            className="w-full bg-gray-800 border border-gray-700 rounded-lg p-3 text-white focus:outline-none focus:border-aurora-500 font-mono text-sm"
            placeholder="namespace:item_name"
          />
        </div>

        {isProcessing || logs.length > 0 ? (
          <Terminal logs={logs} />
        ) : null}

        {/* Cloud Advisor Section */}
        <div className="mt-4 pt-4 border-t border-gray-800">
           <button 
             onClick={() => setAdvisorOpen(!advisorOpen)}
             className="flex items-center gap-2 text-xs text-aurora-400 hover:text-aurora-300"
           >
             <IconCloud />
             {advisorOpen ? 'Close Cloud Advisor' : 'Need Help? Ask Cloud Advisor (Gemini)'}
           </button>
           
           {advisorOpen && (
             <div className="mt-3 bg-gray-900/50 p-3 rounded-lg border border-gray-700">
               <input 
                 className="w-full bg-transparent text-sm mb-2 focus:outline-none" 
                 placeholder="e.g. What naming convention should I use?"
                 value={advisorQuery}
                 onChange={e => setAdvisorQuery(e.target.value)}
               />
               <div className="flex justify-end mb-2">
                 <button onClick={handleCloudAdvice} className="text-xs bg-gray-700 px-3 py-1 rounded hover:bg-gray-600">Ask</button>
               </div>
               {advisorResponse && (
                 <div className="text-xs text-gray-300 font-mono bg-black/50 p-2 rounded">
                   {advisorResponse}
                 </div>
               )}
             </div>
           )}
        </div>
      </div>

      <div className="sticky bottom-4 left-0 right-0">
        <button 
          onClick={handleCreate}
          disabled={!name || !identifier || isProcessing}
          className="w-full bg-aurora-600 text-white font-bold py-4 rounded-xl shadow-lg disabled:opacity-50 active:scale-95 transition-transform"
        >
          {isProcessing ? 'ENGINE PROCESSING...' : 'GENERATE ADD-ON JSON'}
        </button>
      </div>
    </div>
  );
};

const ProjectDetails = ({ project, onBack, onUpdate }: { project: Project, onBack: () => void, onUpdate: () => void }) => {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isValidating, setIsValidating] = useState(false);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setIsValidating(true);
      setLogs([]);
      const file = e.target.files[0];
      
      const result = await engine.processRequest({
        action: 'VALIDATE',
        params: { projectId: project.id, file }
      });

      setLogs(result.logs);
      setIsValidating(false);
      
      if (result.success) {
        onUpdate();
      }
    }
  };

  const handleExport = async () => {
    setIsValidating(true);
    setLogs([]);
    const result = await engine.processRequest({
      action: 'EXPORT',
      params: { projectId: project.id }
    });
    setLogs(result.logs);
    setIsValidating(false);

    if (result.success && result.data) {
       // Trigger Download
       const url = URL.createObjectURL(result.data);
       const a = document.createElement('a');
       a.href = url;
       a.download = `${project.name.replace(/\s+/g, '_').toLowerCase()}.mcpack`;
       document.body.appendChild(a);
       a.click();
       document.body.removeChild(a);
    }
  };

  return (
    <div className="p-4 space-y-6 pb-20">
      <div className="flex items-center justify-between">
         <button onClick={onBack} className="text-gray-400 text-sm hover:text-white flex items-center gap-1">← Back</button>
         <span className={`text-xs font-bold px-2 py-1 rounded ${project.validation_status === 'VALID' ? 'bg-green-900 text-green-400' : 'bg-yellow-900 text-yellow-400'}`}>
           {project.validation_status}
         </span>
      </div>

      <div className="bg-gray-800 p-4 rounded-xl border border-gray-700">
        <h2 className="text-xl font-bold mb-1">{project.name}</h2>
        <p className="text-sm text-gray-400 font-mono mb-4">{project.identifier}</p>
        
        <div className="bg-black/50 p-3 rounded text-xs font-mono text-gray-300 overflow-x-auto whitespace-pre">
          {JSON.stringify(project.data, null, 2)}
        </div>
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-bold text-gray-400 uppercase">Texture Validation (CLIP)</h3>
        <p className="text-xs text-gray-500">Upload a texture file to run local dimensions and safety checks.</p>
        
        <label className={`block w-full text-center bg-gray-800 border-2 border-dashed ${project.texture_valid ? 'border-green-500/50' : 'border-gray-600'} rounded-xl p-6 cursor-pointer hover:border-aurora-500 transition-colors`}>
          <input type="file" className="hidden" accept="image/png" onChange={handleFileUpload} />
          {project.texture_valid ? (
             <div className="flex flex-col items-center gap-2 text-green-400">
               <IconCheck />
               <div className="text-sm font-bold">Texture Validated & Cached</div>
             </div>
          ) : (
             <div className="text-gray-400 text-sm font-bold">Tap to Select Texture</div>
          )}
        </label>
      </div>

      {(logs.length > 0 || isValidating) && <Terminal logs={logs} />}

      {project.texture_valid && (
        <button 
          onClick={handleExport}
          className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-4 rounded-xl shadow-lg mt-4 active:scale-95 transition-transform flex items-center justify-center gap-2"
        >
          <IconDownload />
          EXPORT .MCPACK
        </button>
      )}
    </div>
  );
};

// --- Main App Shell ---

export default function App() {
  const [view, setView] = useState<ViewState>(ViewState.HOME);
  const [activeProject, setActiveProject] = useState<Project | null>(null);

  const handleProjectSelect = (p: Project) => {
    setActiveProject(p);
    setView(ViewState.VALIDATE);
  };

  const forceUpdate = () => {
    // Quick hack to force re-render when DB updates in place
    if (activeProject) {
      const updated = dbService.getProjects().find(p => p.id === activeProject.id);
      if (updated) setActiveProject(updated);
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 text-white font-sans selection:bg-aurora-500 selection:text-white">
      <Header title="Auronova" />
      
      <main className="max-w-md mx-auto min-h-[calc(100vh-60px)] relative">
        {view === ViewState.HOME && <Home onViewChange={setView} onProjectSelect={handleProjectSelect} />}
        {view === ViewState.CREATE && <CreateAddon onBack={() => setView(ViewState.HOME)} onComplete={(p) => handleProjectSelect(p)} />}
        {view === ViewState.VALIDATE && activeProject && <ProjectDetails project={activeProject} onBack={() => setView(ViewState.HOME)} onUpdate={forceUpdate} />}
      </main>
    </div>
  );
}
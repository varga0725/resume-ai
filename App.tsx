
import React, { useState, useEffect } from 'react';
import { ResumeData, ResumeTemplate, BackgroundStyle } from './types';
import ResumeForm from './components/ResumeForm';
import ResumePreview from './components/ResumePreview';
import { PrintIcon, SaveIcon, LoadIcon, CheckIcon } from './components/icons';
import { generateBackgroundImage } from './services/geminiService';

const App: React.FC = () => {
  const [resumeData, setResumeData] = useState<ResumeData>({
    personal: {
      name: 'Név',
      title: 'Beosztás',
      email: 'email@example.com',
      phone: '+36 20 123 4567',
      location: 'Budapest',
      linkedin: 'linkedin.com/in/nev',
    },
    summary: 'Szakmai összegzés ide. Kattints a ✨ gombra a mesterséges intelligencia segítségéért!',
    experience: [
      {
        id: crypto.randomUUID(),
        title: 'Fejlesztő',
        company: 'Tech Cég',
        location: 'Budapest',
        startDate: '2022-01',
        endDate: 'Jelenleg',
        description: '• Fő feladatok és felelősségi körök leírása.\n• Elért eredmények számszerűsítve.\n• Használt technológiák és eszközök.',
      },
    ],
    education: [
      {
        id: crypto.randomUUID(),
        degree: 'Informatikus BSc',
        institution: 'Egyetem Neve',
        location: 'Város',
        startDate: '2018-09',
        endDate: '2022-01',
      },
    ],
    projects: [
      {
        id: crypto.randomUUID(),
        title: 'Projekt Neve',
        link: 'github.com/felhasznalo/projekt',
        description: '• A projekt fő céljának rövid leírása.\n• Az elért eredmények és a projekt hatása.\n• Használt technológiák (pl. React, Node.js).',
      }
    ],
    certifications: [
      {
        id: crypto.randomUUID(),
        name: 'Gemini API Expert',
        organization: 'Google AI',
        date: '2024-05',
      }
    ],
    skills: ['React', 'TypeScript', 'Node.js', 'Tailwind CSS', 'Figma'],
    accentColor: 'indigo',
    font: 'sans',
  });
  const [template, setTemplate] = useState<ResumeTemplate>('classic');
  const [generateBackground, setGenerateBackground] = useState(false);
  const [backgroundImage, setBackgroundImage] = useState<string | null>(null);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [backgroundStyle, setBackgroundStyle] = useState<BackgroundStyle>('abstract');
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saved'>('idle');

  const handleLoad = (silent = false) => {
    const savedData = localStorage.getItem('aiResumeData');
    if (savedData) {
        try {
            const parsedData = JSON.parse(savedData);
            if (parsedData && parsedData.personal && parsedData.skills) {
                setResumeData(parsedData);
                if (!silent) {
                    alert("Önéletrajz sikeresen betöltve!");
                }
            } else {
                 throw new Error("Érvénytelen önéletrajz formátum.");
            }
        } catch (error) {
            console.error("Nem sikerült betölteni vagy feldolgozni az önéletrajz adatait:", error);
            if (!silent) {
                 alert("A mentett önéletrajz adatai sérültek vagy érvénytelenek. A hibás adat törlésre kerül.");
                 localStorage.removeItem('aiResumeData');
            }
        }
    } 
  };
  
  const handleSave = () => {
    try {
        localStorage.setItem('aiResumeData', JSON.stringify(resumeData));
        setSaveStatus('saved');
        setTimeout(() => setSaveStatus('idle'), 2500);
    } catch (error) {
        console.error("Nem sikerült menteni az önéletrajz adatait:", error);
        alert("Hiba történt a mentés során.");
    }
  };

  // Auto-load on mount
  useEffect(() => {
    handleLoad(true);
  }, []);

  useEffect(() => {
    const generate = async () => {
      if (!generateBackground || !resumeData.personal.title) {
        setBackgroundImage(null);
        return;
      }

      setIsGeneratingImage(true);
      setGenerationError(null);
      try {
        const imageUrl = await generateBackgroundImage(resumeData.personal.title, template, backgroundStyle);
        setBackgroundImage(imageUrl);
      } catch (error) {
        console.error(error);
        setGenerationError((error as Error).message || 'Ismeretlen hiba történt a kép generálása közben.');
      } finally {
        setIsGeneratingImage(false);
      }
    };

    const debounceTimer = setTimeout(() => {
        generate();
    }, 500); // Debounce to avoid rapid calls on typing

    return () => clearTimeout(debounceTimer);
  }, [generateBackground, resumeData.personal.title, template, backgroundStyle]);


  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen font-sans text-slate-800 flex flex-col">
      <header className="bg-white/70 backdrop-blur-lg border-b border-white/30 p-4 flex justify-between items-center sticky top-0 z-30 no-print">
        <div className="flex items-center space-x-3">
           <svg className="w-8 h-8" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" style={{stopColor: '#a855f7', stopOpacity:1}} />
                <stop offset="100%" style={{stopColor: '#6366f1', stopOpacity:1}} />
              </linearGradient>
            </defs>
            <path fill="url(#grad1)" d="M20,10 C14.477,10 10,14.477 10,20 L10,80 C10,85.523 14.477,90 20,90 L80,90 C85.523,90 90,85.523 90,80 L90,40 L60,10 L20,10 Z" />
            <path fill="rgba(255,255,255,0.5)" d="M90,40 L60,40 C54.477,40 50,35.523 50,30 L50,10 L60,10 L90,40 Z" />
            <g transform="translate(45 55) scale(0.3)">
              <path fill="white" d="M50 0 L61.22 34.54 L97.55 38.78 L70.83 65.46 L76.34 100 L50 82.2 L23.66 100 L29.17 65.46 L2.45 38.78 L38.78 34.54 Z" />
            </g>
          </svg>
          <div>
            <h1 className="text-xl font-bold text-slate-800">AI Önéletrajz Készítő</h1>
            <p className="text-xs text-slate-500">készítette: ByteWolf Software studio</p>
          </div>
        </div>
        <div className="flex items-center space-x-3">
            <button
                onClick={() => handleLoad()}
                className="flex items-center space-x-2 bg-white/70 text-slate-700 font-semibold px-4 py-2 rounded-lg shadow-md hover:bg-white transition-all duration-200 transform hover:scale-105 border border-white/30"
                title="Mentett önéletrajz betöltése"
            >
                <LoadIcon />
                <span>Betöltés</span>
            </button>
            <button
                onClick={handleSave}
                className={`flex items-center space-x-2 font-semibold px-4 py-2 rounded-lg shadow-md transition-all duration-300 transform hover:scale-105 ${
                    saveStatus === 'saved'
                        ? 'bg-emerald-500 text-white shadow-emerald-500/20'
                        : 'bg-white/70 text-slate-700 hover:bg-white border border-white/30'
                }`}
                disabled={saveStatus === 'saved'}
                title="Jelenlegi önéletrajz mentése a böngészőbe"
            >
                {saveStatus === 'saved' ? <CheckIcon /> : <SaveIcon />}
                <span>{saveStatus === 'saved' ? 'Mentve!' : 'Mentés'}</span>
            </button>
            <button
              onClick={handlePrint}
              className="flex items-center space-x-2 bg-indigo-600 text-white font-semibold px-4 py-2 rounded-lg shadow-lg shadow-indigo-500/20 hover:bg-indigo-700 transition-all duration-200 transform hover:scale-105"
            >
              <PrintIcon />
              <span>Nyomtatás / Mentés PDF</span>
            </button>
        </div>
      </header>
      
      <main className="w-full max-w-[1800px] mx-auto p-4 lg:p-8 xl:p-12 flex-grow">
        <div className="grid grid-cols-1 lg:grid-cols-2 lg:gap-8 xl:gap-16">
          <div className="no-print">
            <ResumeForm 
              resumeData={resumeData} 
              setResumeData={setResumeData}
              template={template}
              setTemplate={setTemplate}
              generateBackground={generateBackground}
              setGenerateBackground={setGenerateBackground}
              isGeneratingImage={isGeneratingImage}
              generationError={generationError}
              backgroundStyle={backgroundStyle}
              setBackgroundStyle={setBackgroundStyle}
            />
          </div>
          
          <div id="resume-preview-container" className="mt-8 lg:mt-0 sticky top-28 self-start">
             <div className="transform scale-[0.85] sm:scale-100 lg:scale-[0.85] xl:scale-95 origin-top transition-transform duration-300">
               <ResumePreview 
                  resumeData={resumeData} 
                  template={template} 
                  backgroundImage={backgroundImage}
               />
            </div>
          </div>
        </div>
      </main>
      <footer className="text-center p-4 text-xs text-slate-100/70 no-print">
        Készítette a ByteWolf Software studio
      </footer>
    </div>
  );
};

export default App;

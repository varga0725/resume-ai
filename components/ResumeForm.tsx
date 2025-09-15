import React, { useState, useEffect, useRef } from 'react';
import type { ResumeData, Experience, Education, ResumeTemplate, Project, AccentColor, Certification, ResumeFont, BackgroundStyle, JobSuggestion } from '../types';
import { generateTextAlternatives, findJobOpportunities } from '../services/geminiService';
import { AddIcon, DeleteIcon, MagicIcon, LoadingIcon, ArrowDownIcon, ArrowUpIcon, WarningIcon, RegenerateIcon, RightArrowIcon, BriefcaseIcon } from './icons';

interface ResumeFormProps {
  resumeData: ResumeData;
  setResumeData: React.Dispatch<React.SetStateAction<ResumeData>>;
  template: ResumeTemplate;
  setTemplate: React.Dispatch<React.SetStateAction<ResumeTemplate>>;
  generateBackground: boolean;
  setGenerateBackground: React.Dispatch<React.SetStateAction<boolean>>;
  isGeneratingImage: boolean;
  generationError: string | null;
  backgroundStyle: BackgroundStyle;
  setBackgroundStyle: React.Dispatch<React.SetStateAction<BackgroundStyle>>;
}

const Section: React.FC<{ title: string; children: React.ReactNode; className?: string }> = ({ title, children, className }) => {
    const [isOpen, setIsOpen] = useState(true);
    const contentId = `section-content-${title.replace(/\s+/g, '-').toLowerCase()}`;

    return (
        <div className={`bg-white/60 backdrop-blur-sm border border-white/20 rounded-2xl shadow-lg mb-8 transition-all duration-300 ${className ?? ''}`}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-full flex justify-between items-center p-5 font-bold text-lg text-slate-800 rounded-t-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white/60"
                aria-expanded={isOpen}
                aria-controls={contentId}
            >
                {title}
                <div className={`transform transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}>
                    <ArrowDownIcon />
                </div>
            </button>
            {isOpen && (
              <div id={contentId} className="px-6 pb-6 pt-0">
                <div className="border-t border-white/30 pt-6">{children}</div>
              </div>
            )}
        </div>
    );
};


const ResumeForm: React.FC<ResumeFormProps> = ({ 
    resumeData, 
    setResumeData, 
    template, 
    setTemplate,
    generateBackground,
    setGenerateBackground,
    isGeneratingImage,
    generationError,
    backgroundStyle,
    setBackgroundStyle
}) => {
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
    const [targetTemplate, setTargetTemplate] = useState<{id: ResumeTemplate, name: string} | null>(null);
    const [hoveredTemplate, setHoveredTemplate] = useState<ResumeTemplate | null>(null);
    const [aiEnhancerMenu, setAiEnhancerMenu] = useState<string | null>(null);
    const activeElementRef = useRef<HTMLElement | null>(null);
    const confirmModalRef = useRef<HTMLDivElement>(null);
    
    const [alternativesModal, setAlternativesModal] = useState<{
        isOpen: boolean;
        loading: boolean;
        alternatives: string[];
        context: string | null;
        keywords: string | null;
        error: string | null;
        enhancementId: string | null;
    }>({
        isOpen: false,
        loading: false,
        alternatives: [],
        context: null,
        keywords: null,
        error: null,
        enhancementId: null,
    });
    const [aiEnhancementKeywords, setAiEnhancementKeywords] = useState<Record<string, Record<string, string>>>({});
    
    const [jobSuggestions, setJobSuggestions] = useState<JobSuggestion[]>([]);
    const [isFindingJobs, setIsFindingJobs] = useState(false);
    const [jobFindingError, setJobFindingError] = useState<string | null>(null);

    const enhancementOptions: { id: string; label: string; prompt: string; }[] = [
        { id: 'general', label: 'Általános javítás', prompt: 'Javítsd fel a következő szöveget. Legyen világosabb, tömörebb és professzionálisabb, miközben megőrzi az eredeti jelentést. Koncentrálj az olvashatóságra és a hatásos megfogalmazásra.' },
        { id: 'clarity', label: 'Érthetőbbé tétel', prompt: 'Fogalmazd át a következő szöveget, hogy kristálytiszta és könnyen érthető legyen. Bonts le komplex mondatokat, kerüld a szakzsargont, és a fő üzenetre fókuszálj.' },
        { id: 'concise', label: 'Tömörítés', prompt: 'Alakítsd át a következő szöveget, hogy rövidebb és lényegre törőbb legyen anélkül, hogy fontos információ veszne el. Távolítsd el a felesleges szavakat és töltelékszavakat, hogy a mondanivaló ütősebb legyen.' },
        { id: 'formal', label: 'Formalizálás', prompt: 'Fogalmazd át a következő szöveget egy formálisabb, professzionálisabb stílusba. Kerüld a szlenget és a hétköznapi kifejezéseket, és használj az iparági normáknak megfelelő, kifinomultabb nyelvezetet.' },
        { id: 'impact', label: 'Hatásos eredmények kiemelése', prompt: 'Alakítsd át a következő szöveget, hogy az elért eredményekre és a konkrét hatásra fókuszáljon. Használj erős, cselekvő igéket, és ahol csak lehet, számszerűsítsd az eredményeket (pl. \'növelte az eladásokat 15%-kal\', \'csökkentette a betöltési időt 200ms-mal\'). A cél, hogy a felelősségi körök helyett a mérhető hozzájárulás kerüljön előtérbe.' },
        { id: 'expand', label: 'Bővítés', prompt: 'Bővítsd ki a következő szöveget, adj hozzá több szakmai részletet és kontextust, ahol helyénvaló, miközben megőrzöd a szöveg tisztaságát.' },
        { id: 'tailor', label: 'Pozícióra szabás', prompt: 'Szabd a következő szöveget egy specifikus pozícióra. Emeld ki azokat a készségeket és tapasztalatokat, amelyek a legrelevánsabbak a megcélzott szerepkörhöz. A felhasználó által megadott kulcsszavakban valószínűleg szerepel a célpozíció, ezt vedd figyelembe.' },
    ];

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (aiEnhancerMenu && event.target && !(event.target as HTMLElement).closest(`[data-enhancer-container="${aiEnhancerMenu}"]`)) {
                setAiEnhancerMenu(null);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [aiEnhancerMenu]);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                handleCancelTemplateChange();
            }
        };

        if (isConfirmModalOpen) {
            window.addEventListener('keydown', handleKeyDown);
            
            const focusableElements = confirmModalRef.current?.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
            focusableElements?.[0]?.focus();

            const trapFocus = (e: KeyboardEvent) => {
                if (e.key === 'Tab') {
                    if (!focusableElements || focusableElements.length === 0) return;
                    const firstElement = focusableElements[0];
                    const lastElement = focusableElements[focusableElements.length - 1];

                    if (e.shiftKey) {
                        if (document.activeElement === firstElement) {
                            lastElement.focus();
                            e.preventDefault();
                        }
                    } else {
                        if (document.activeElement === lastElement) {
                            firstElement.focus();
                            e.preventDefault();
                        }
                    }
                }
            };
            window.addEventListener('keydown', trapFocus);
            
            return () => {
                window.removeEventListener('keydown', handleKeyDown);
                window.removeEventListener('keydown', trapFocus);
            };
        }

    }, [isConfirmModalOpen]);


    const handlePersonalChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setResumeData(prev => ({
            ...prev,
            personal: { ...prev.personal, [name]: value }
        }));
    };

    const handleSummaryChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        setResumeData(prev => ({ ...prev, summary: e.target.value }));
    };

    const handleEnhancementKeywordChange = (field: string, enhancementId: string, value: string) => {
        setAiEnhancementKeywords(prev => ({
            ...prev,
            [field]: {
                ...(prev[field] || {}),
                [enhancementId]: value,
            }
        }));
    };

    const fetchAlternatives = async (field: string, enhancementId: string) => {
        const keywords = aiEnhancementKeywords[field]?.[enhancementId] || '';
        setAlternativesModal({
            isOpen: true,
            loading: true,
            alternatives: [],
            context: field,
            keywords,
            error: null,
            enhancementId,
        });

        try {
            let textToImprove = '';
            let contextDescription = '';

            const selectedEnhancement = enhancementOptions.find(opt => opt.id === enhancementId);
            if (!selectedEnhancement) {
                 throw new Error("Érvénytelen AI javítási típus.");
            }
            
            const basePrompt = `You are a professional resume writer helping a client named "${resumeData.personal.name || 'a professional'}" create a resume in Hungarian. Their current title is "${resumeData.personal.title || 'professional'}". Your task is to: "${selectedEnhancement.prompt}". Generate 8 distinct alternatives. Ensure the output is in Hungarian.`;

            const keywordInstruction = keywords ? `The user provided the following keywords or instructions that you MUST consider: "${keywords}".` : '';
            const formatInstruction = `Return the response as a JSON object with a single key "alternatives" which holds an array of the generated strings. Example: {"alternatives": ["First version...", "Second version..."]}`;
            
            if (field === 'summary') {
                textToImprove = resumeData.summary;
                contextDescription = `Context: This is the main professional summary of the resume.`;
            } else if (field.startsWith('exp_desc_')) {
                const id = field.replace('exp_desc_', '');
                const exp = resumeData.experience.find(e => e.id === id);
                if (exp) {
                    textToImprove = exp.description;
                    contextDescription = `Context: This is a job description for the role of "${exp.title}" at "${exp.company}".`;
                }
            } else if (field.startsWith('proj_desc_')) {
                const id = field.replace('proj_desc_', '');
                const proj = resumeData.projects.find(p => p.id === id);
                if (proj) {
                    textToImprove = proj.description;
                    contextDescription = `Context: This is a project description for a project named "${proj.title}".`;
                }
            }

            if (!textToImprove || !textToImprove.trim()) {
                setAlternativesModal(prev => ({
                    ...prev,
                    loading: false,
                    error: "Nincs szöveg, amit javítani lehetne. Kérjük, írjon be valamit a javítandó mezőbe."
                }));
                return;
            }

            const fullPrompt = `${basePrompt}\n\n${contextDescription}\n\n${keywordInstruction}\n\nText to improve:\n"${textToImprove}"\n\n${formatInstruction}`;
            
            const alternatives = await generateTextAlternatives(fullPrompt);

            if (!alternatives || alternatives.length === 0) {
                 setAlternativesModal(prev => ({
                    ...prev,
                    loading: false,
                    error: "Az AI nem tudott javaslatokat generálni a megadott szöveg alapján. Próbálja meg átfogalmazni, vagy adjon meg más kulcsszavakat."
                }));
            } else {
                 setAlternativesModal(prev => ({ ...prev, loading: false, alternatives }));
            }

        } catch (error) {
            console.error(error);
            setAlternativesModal(prev => ({ 
                ...prev, 
                loading: false, 
                error: (error as Error).message || "Ismeretlen hiba történt a javaslatok generálása közben." 
            }));
        }
    };

    const handleOpenAIEnhancer = (field: string, enhancementId: string) => {
        activeElementRef.current = document.activeElement as HTMLElement;
        setAiEnhancerMenu(null);
        fetchAlternatives(field, enhancementId);
    };

    const handleRegenerateAlternatives = () => {
        const { context, enhancementId } = alternativesModal;
        if (context && enhancementId) {
            fetchAlternatives(context, enhancementId);
        }
    };

    const handleSelectAlternative = (alternative: string) => {
        const field = alternativesModal.context;
        if (!field) return;

        if (field === 'summary') {
            setResumeData(prev => ({ ...prev, summary: alternative }));
        } else if (field.startsWith('exp_desc_')) {
            const id = field.replace('exp_desc_', '');
            setResumeData(prev => ({
                ...prev,
                experience: prev.experience.map(exp => exp.id === id ? { ...exp, description: alternative } : exp)
            }));
        } else if (field.startsWith('proj_desc_')) {
            const id = field.replace('proj_desc_', '');
            setResumeData(prev => ({
                ...prev,
                projects: prev.projects.map(proj => proj.id === id ? { ...proj, description: alternative } : proj)
            }));
        }
        
        handleCloseAlternativesModal();
    };

    const handleCloseAlternativesModal = () => {
        setAlternativesModal({ isOpen: false, loading: false, alternatives: [], context: null, keywords: null, error: null, enhancementId: null });
        activeElementRef.current?.focus();
    };
    
    // Experience Handlers
    const handleExperienceChange = (id: string, e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setResumeData(prev => ({
            ...prev,
            experience: prev.experience.map(exp => exp.id === id ? { ...exp, [name]: value } : exp)
        }));
    };

    const addExperience = () => {
        setResumeData(prev => ({
            ...prev,
            experience: [...prev.experience, { id: crypto.randomUUID(), title: '', company: '', location: '', startDate: '', endDate: '', description: '' }]
        }));
    };

    const removeExperience = (id: string) => {
        setResumeData(prev => ({
            ...prev,
            experience: prev.experience.filter(exp => exp.id !== id)
        }));
    };

    // Education Handlers
    const handleEducationChange = (id: string, e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setResumeData(prev => ({
            ...prev,
            education: prev.education.map(edu => edu.id === id ? { ...edu, [name]: value } : edu)
        }));
    };

    const addEducation = () => {
        setResumeData(prev => ({
            ...prev,
            education: [...prev.education, { id: crypto.randomUUID(), degree: '', institution: '', location: '', startDate: '', endDate: '' }]
        }));
    };

    const removeEducation = (id: string) => {
        setResumeData(prev => ({
            ...prev,
            education: prev.education.filter(edu => edu.id !== id)
        }));
    };

    // Project Handlers
    const handleProjectChange = (id: string, e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setResumeData(prev => ({
            ...prev,
            projects: prev.projects.map(proj => proj.id === id ? { ...proj, [name]: value } : proj)
        }));
    };

    const addProject = () => {
        setResumeData(prev => ({
            ...prev,
            projects: [...prev.projects, { id: crypto.randomUUID(), title: '', link: '', description: '' }]
        }));
    };

    const removeProject = (id: string) => {
        setResumeData(prev => ({
            ...prev,
            projects: prev.projects.filter(proj => proj.id !== id)
        }));
    };

    // Certification Handlers
    const handleCertificationChange = (id: string, e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setResumeData(prev => ({
            ...prev,
            certifications: prev.certifications.map(cert => cert.id === id ? { ...cert, [name]: value } : cert)
        }));
    };

    const addCertification = () => {
        setResumeData(prev => ({
            ...prev,
            certifications: [...prev.certifications, { id: crypto.randomUUID(), name: '', organization: '', date: '' }]
        }));
    };

    const removeCertification = (id: string) => {
        setResumeData(prev => ({
            ...prev,
            certifications: prev.certifications.filter(cert => cert.id !== id)
        }));
    };


    // Skills Handlers
    const handleSkillsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const skillsArray = e.target.value.split(',').map(skill => skill.trim());
        setResumeData(prev => ({ ...prev, skills: skillsArray }));
    };
    
    const handleFindJobs = async () => {
        setIsFindingJobs(true);
        setJobFindingError(null);
        setJobSuggestions([]);
        try {
            const suggestions = await findJobOpportunities(resumeData);
            setJobSuggestions(suggestions);
        } catch (error) {
            setJobFindingError((error as Error).message || 'Ismeretlen hiba történt az álláslehetőségek keresése közben.');
        } finally {
            setIsFindingJobs(false);
        }
    };


    const handleColorChange = (color: AccentColor) => {
      setResumeData(prev => ({ ...prev, accentColor: color }));
    };

    const handleFontChange = (font: ResumeFont) => {
        setResumeData(prev => ({ ...prev, font: font }));
    };
    
    const templates: { id: ResumeTemplate; name: string; }[] = [
      { id: 'classic', name: 'Klasszikus' },
      { id: 'modern', name: 'Modern' },
      { id: 'creative', name: 'Kreatív' },
      { id: 'vagany', name: 'Vagány' },
    ];

    const colors: { id: AccentColor; name: string; bgClass: string; }[] = [
      { id: 'indigo', name: 'Indigó', bgClass: 'bg-indigo-500' },
      { id: 'slate', name: 'Palaszürke', bgClass: 'bg-slate-500' },
      { id: 'sky', name: 'Égkék', bgClass: 'bg-sky-500' },
      { id: 'rose', name: 'Rózsa', bgClass: 'bg-rose-500' },
      { id: 'emerald', name: 'Smaragd', bgClass: 'bg-emerald-500' },
    ];

    const fonts: { id: ResumeFont; name: string; }[] = [
        { id: 'sans', name: 'Sans-serif' },
        { id: 'serif', name: 'Szerif' },
        { id: 'mono', name: 'Monospace' },
    ];

    const backgroundStyles: { id: BackgroundStyle, name: string }[] = [
        { id: 'abstract', name: 'Absztrakt' },
        { id: 'geometric', name: 'Geometriai' },
        { id: 'painterly', name: 'Festményszerű' },
        { id: 'minimalist', name: 'Minimalista' },
    ];

    const handleTemplateChange = (templateId: ResumeTemplate) => {
        if (templateId !== template) {
            const newTemplate = templates.find(t => t.id === templateId);
            if (newTemplate) {
                activeElementRef.current = document.activeElement as HTMLElement;
                setTargetTemplate(newTemplate);
                setIsConfirmModalOpen(true);
            }
        }
    };

    const handleConfirmTemplateChange = () => {
        if (targetTemplate) {
            setTemplate(targetTemplate.id);
        }
        setIsConfirmModalOpen(false);
        setTargetTemplate(null);
        activeElementRef.current?.focus();
    };

    const handleCancelTemplateChange = () => {
        setIsConfirmModalOpen(false);
        setTargetTemplate(null);
        activeElementRef.current?.focus();
    };

    const TemplatePreviewThumbnail: React.FC<{ type: ResumeTemplate }> = ({ type }) => {
        let content;
        switch (type) {
            case 'classic':
                content = (
                    <>
                        <div className="w-full h-2 bg-slate-300 rounded-sm"></div>
                        <div className="w-2/3 h-1 bg-slate-300 rounded-sm mt-1"></div>
                        <div className="w-full h-1 bg-slate-200 rounded-sm mt-2"></div>
                        <div className="w-full h-1 bg-slate-200 rounded-sm mt-1"></div>
                        <div className="w-full h-1 bg-slate-200 rounded-sm mt-1"></div>
                    </>
                );
                break;
            case 'modern':
                content = (
                    <div className="flex w-full h-full gap-1">
                        <div className="w-1/3 h-full bg-slate-400 rounded-sm"></div>
                        <div className="w-2/3 h-full">
                            <div className="w-full h-1 bg-slate-300 rounded-sm"></div>
                            <div className="w-full h-1 bg-slate-200 rounded-sm mt-1"></div>
                            <div className="w-full h-1 bg-slate-200 rounded-sm mt-1"></div>
                        </div>
                    </div>
                );
                break;
            case 'creative':
                content = (
                     <>
                        <div className="w-full h-4 bg-slate-200 rounded-sm flex items-center justify-center">
                            <div className="w-1/2 h-2 bg-slate-300 rounded-sm"></div>
                        </div>
                        <div className="w-full h-1 bg-slate-200 rounded-sm mt-2"></div>
                        <div className="w-full h-1 bg-slate-200 rounded-sm mt-1"></div>
                    </>
                );
                break;
            case 'vagany':
                content = (
                    <>
                        <div className="w-full h-4 bg-slate-300 rounded-sm"></div>
                        <div className="w-3/4 h-2 bg-slate-300 rounded-sm mt-1"></div>
                        <div className="flex w-full gap-2 mt-2">
                            <div className="w-2/3 space-y-1">
                                <div className="w-full h-1 bg-slate-200 rounded-sm"></div>
                                <div className="w-full h-1 bg-slate-200 rounded-sm"></div>
                            </div>
                            <div className="w-1/3 space-y-1">
                                <div className="w-full h-1 bg-slate-200 rounded-sm"></div>
                            </div>
                        </div>
                    </>
                );
                break;
        }
        return <div className="w-28 h-24 p-2 bg-white/80 backdrop-blur-sm border border-white/20 rounded-lg shadow-xl">{content}</div>
    }
    
    const AIEnhancer: React.FC<{field: string}> = ({ field }) => {
        return (
            <div className="relative" data-enhancer-container={field}>
                <button
                    onClick={() => setAiEnhancerMenu(aiEnhancerMenu === field ? null : field)}
                    className="p-2 bg-indigo-500/20 text-indigo-500 rounded-full hover:bg-indigo-500/30 transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-indigo-500"
                    disabled={alternativesModal.loading}
                    aria-label="Javítás AI-val"
                    aria-haspopup="true"
                    aria-expanded={aiEnhancerMenu === field}
                >
                    {alternativesModal.loading && alternativesModal.context === field ? <LoadingIcon /> : <MagicIcon />}
                </button>
                 {aiEnhancerMenu === field && (
                    <div role="menu" className="absolute right-0 mt-2 w-72 bg-white/95 backdrop-blur-lg border border-white/30 rounded-lg shadow-xl z-20 py-1 animate-fadeIn">
                        <p className="px-3 py-1.5 text-xs font-semibold text-slate-500 border-b border-white/30">AI Szövegjavítás</p>
                        <div className="max-h-96 overflow-y-auto">
                            {enhancementOptions.map(opt => (
                                <div key={opt.id} role="menuitem" className="px-3 py-2 space-y-1.5 border-b border-white/30 last:border-b-0">
                                    <label htmlFor={`${field}-${opt.id}-keywords`} className="text-sm font-medium text-slate-700 block">{opt.label}</label>
                                    <div className="flex items-center space-x-2">
                                        <input
                                            id={`${field}-${opt.id}-keywords`}
                                            type="text"
                                            value={aiEnhancementKeywords[field]?.[opt.id] || ''}
                                            onChange={(e) => handleEnhancementKeywordChange(field, opt.id, e.target.value)}
                                            onClick={(e) => e.stopPropagation()}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') {
                                                    e.preventDefault();
                                                    handleOpenAIEnhancer(field, opt.id);
                                                }
                                                e.stopPropagation();
                                            }}
                                            className="w-full flex-grow px-2 py-1 bg-white/50 text-slate-900 border border-slate-300/50 rounded-md text-xs placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                                            placeholder="Kulcsszavak (opcionális)..."
                                        />
                                        <button
                                            onClick={() => handleOpenAIEnhancer(field, opt.id)}
                                            className="flex-shrink-0 p-1.5 bg-indigo-500/80 text-white rounded-md hover:bg-indigo-600 transition-colors disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-white"
                                            aria-label={`"${opt.label}" alkalmazása`}
                                            disabled={alternativesModal.loading}
                                        >
                                           <RightArrowIcon />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        );
    }

    return (
        <div className="space-y-6 form-container">
            <Section title="Stílus és Megjelenés" className="section-container">
              <div className="space-y-8">
                <div>
                  <h3 className="text-sm font-semibold text-slate-600 mb-3">Sablon választás</h3>
                  <div className="flex flex-wrap gap-3">
                    {templates.map(t => (
                      <div key={t.id} className="relative" onMouseEnter={() => setHoveredTemplate(t.id)} onMouseLeave={() => setHoveredTemplate(null)}>
                        <button
                          onClick={() => handleTemplateChange(t.id)}
                          className={`px-4 py-2 rounded-lg font-semibold transition-all duration-200 text-sm shadow-md transform hover:-translate-y-0.5 hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-indigo-500 ${
                            template === t.id
                              ? 'bg-indigo-600 text-white shadow-indigo-500/30'
                              : 'bg-white/70 text-slate-700 hover:bg-white border border-white/30'
                          }`}
                          aria-describedby={hoveredTemplate === t.id ? `tooltip-${t.id}` : undefined}
                        >
                          {t.name}
                        </button>
                        {hoveredTemplate === t.id && (
                          <div id={`tooltip-${t.id}`} role="tooltip" className="absolute left-0 bottom-full mb-2 z-10 p-1 animate-fadeIn" aria-hidden="true">
                             <TemplatePreviewThumbnail type={t.id} />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-slate-600 mb-3">Akcentus szín</h3>
                  <div className="flex flex-wrap gap-3">
                    {colors.map(c => (
                      <button
                        key={c.id}
                        aria-label={c.name}
                        onClick={() => handleColorChange(c.id)}
                        className={`w-9 h-9 rounded-full ${c.bgClass} transition-transform duration-200 hover:scale-110 shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-white/50 focus-visible:ring-white ${
                          resumeData.accentColor === c.id ? 'ring-2 ring-offset-2 ring-offset-white/50 ring-white' : 'ring-1 ring-black/10'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                
                <div>
                  <h3 className="text-sm font-semibold text-slate-600 mb-3">Betűtípus</h3>
                  <div className="flex flex-wrap gap-2">
                    {fonts.map(f => (
                      <button
                        key={f.id}
                        onClick={() => handleFontChange(f.id)}
                         className={`px-4 py-2 rounded-lg font-semibold transition-all duration-200 text-sm shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-indigo-500 ${
                          resumeData.font === f.id
                            ? 'bg-indigo-600 text-white shadow-indigo-500/30'
                            : 'bg-white/70 text-slate-700 hover:bg-white border border-white/30'
                        }`}
                      >
                        {f.name}
                      </button>
                    ))}
                  </div>
                </div>

                 <div>
                    <h3 className="text-sm font-semibold text-slate-600 mb-3">AI Háttérkép</h3>
                    <div className="p-4 bg-white/30 rounded-lg space-y-4">
                        <div className="flex items-center space-x-4">
                            <label htmlFor="toggle-ai-background" className="flex items-center cursor-pointer">
                                <div className="relative">
                                    <input 
                                        type="checkbox" 
                                        id="toggle-ai-background" 
                                        className="sr-only peer" 
                                        checked={generateBackground}
                                        onChange={e => setGenerateBackground(e.target.checked)}
                                        disabled={isGeneratingImage}
                                        aria-describedby="ai-background-description"
                                    />
                                    <div className={`block w-12 h-6 rounded-full transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-indigo-500 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-white/30 ${generateBackground ? 'bg-indigo-600' : 'bg-slate-300'}`}></div>
                                    <div className={`dot absolute left-1 top-1 bg-white w-4 h-4 rounded-full shadow-md transition-transform ${generateBackground ? 'translate-x-6' : 'translate-x-0'}`}></div>
                                </div>
                            </label>
                            <div className="flex-1">
                                <p className="text-sm text-slate-700 font-medium" id="ai-background-label">AI által generált háttér engedélyezése.</p>
                                <p className="text-xs text-slate-500" id="ai-background-description">A beosztás és sablon alapján generál egyedi képet.</p>
                            </div>
                            {isGeneratingImage && <LoadingIcon />}
                        </div>
                        {generateBackground && (
                            <div className="animate-fadeIn">
                                <label htmlFor="background-style" className="block text-sm font-semibold text-slate-600 mb-1.5">Kép stílusa</label>
                                <select
                                    id="background-style"
                                    value={backgroundStyle}
                                    onChange={(e) => setBackgroundStyle(e.target.value as BackgroundStyle)}
                                    className="w-full px-3 py-2 bg-white/50 text-slate-900 border border-slate-300/50 rounded-lg shadow-inner focus:bg-white/70 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200"
                                    disabled={isGeneratingImage}
                                >
                                    {backgroundStyles.map(style => (
                                        <option key={style.id} value={style.id}>{style.name}</option>
                                    ))}
                                </select>
                            </div>
                        )}
                    </div>
                    {generationError && (
                        <p role="alert" className="mt-2 text-sm text-rose-600 bg-rose-500/10 p-3 rounded-lg border border-rose-500/20">{generationError}</p>
                    )}
                </div>

              </div>
            </Section>

            <Section title="Személyes adatok" className="section-container">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                    <Input label="Teljes Név" name="name" value={resumeData.personal.name} onChange={handlePersonalChange} />
                    <Input label="Beosztás" name="title" value={resumeData.personal.title} onChange={handlePersonalChange} />
                    <Input label="Email" name="email" type="email" value={resumeData.personal.email} onChange={handlePersonalChange} />
                    <Input label="Telefonszám" name="phone" value={resumeData.personal.phone} onChange={handlePersonalChange} />
                    <Input label="Helyszín" name="location" value={resumeData.personal.location} onChange={handlePersonalChange} />
                    <Input label="LinkedIn profil" name="linkedin" value={resumeData.personal.linkedin} onChange={handlePersonalChange} />
                </div>
            </Section>

            <Section title="Szakmai összegzés" className="section-container">
                 <div className="relative">
                    <Textarea
                        label="Összegzés"
                        id="summary"
                        rows={5}
                        value={resumeData.summary}
                        onChange={handleSummaryChange}
                    />
                     <div className="absolute top-9 right-3">
                       <AIEnhancer field="summary" />
                     </div>
                </div>
            </Section>

            <Section title="Szakmai tapasztalat" className="section-container">
                {resumeData.experience.map((exp, index) => (
                    <div key={exp.id} className="p-5 border border-white/20 bg-white/20 rounded-xl mb-4 relative opacity-0 animate-fadeIn" style={{ animationDelay: `${index * 75}ms` }}>
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="font-semibold text-md text-slate-700">Tapasztalat #{index + 1}</h3>
                             <button onClick={() => removeExperience(exp.id)} className="text-rose-500 hover:bg-rose-500/20 p-1.5 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-rose-500" aria-label={`Tapasztalat #${index + 1} törlése`}>
                                <DeleteIcon />
                            </button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <Input label="Beosztás" name="title" value={exp.title} onChange={e => handleExperienceChange(exp.id, e)} />
                            <Input label="Cég" name="company" value={exp.company} onChange={e => handleExperienceChange(exp.id, e)} />
                             <Input label="Helyszín" name="location" value={exp.location} onChange={e => handleExperienceChange(exp.id, e)} />
                             <div className="grid grid-cols-2 gap-2">
                                <Input label="Kezdés" name="startDate" type="month" value={exp.startDate} onChange={e => handleExperienceChange(exp.id, e)} />
                                <Input label="Befejezés" name="endDate" value={exp.endDate} onChange={e => handleExperienceChange(exp.id, e)} />
                             </div>
                        </div>
                        <div className="mt-4 relative">
                             <Textarea
                                label="Leírás"
                                id={`exp_description_${exp.id}`}
                                name="description"
                                rows={4}
                                value={exp.description}
                                onChange={e => handleExperienceChange(exp.id, e)}
                            />
                             <div className="absolute top-9 right-3">
                               <AIEnhancer field={`exp_desc_${exp.id}`} />
                             </div>
                        </div>
                    </div>
                ))}
                 <button onClick={addExperience} className="mt-2 flex items-center space-x-2 text-indigo-100 bg-indigo-600/80 hover:bg-indigo-600/100 px-4 py-2 rounded-lg font-semibold transition-colors shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-indigo-700">
                    <AddIcon />
                    <span>Új tapasztalat hozzáadása</span>
                </button>
            </Section>

            <Section title="Projektek" className="section-container">
                {resumeData.projects.map((proj, index) => (
                    <div key={proj.id} className="p-5 border border-white/20 bg-white/20 rounded-xl mb-4 relative opacity-0 animate-fadeIn" style={{ animationDelay: `${index * 75}ms` }}>
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="font-semibold text-md text-slate-700">Projekt #{index + 1}</h3>
                             <button onClick={() => removeProject(proj.id)} className="text-rose-500 hover:bg-rose-500/20 p-1.5 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-rose-500" aria-label={`Projekt #${index + 1} törlése`}>
                                <DeleteIcon />
                            </button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <Input label="Projekt Neve" name="title" value={proj.title} onChange={e => handleProjectChange(proj.id, e)} />
                            <Input label="Link" name="link" value={proj.link} onChange={e => handleProjectChange(proj.id, e)} />
                        </div>
                        <div className="mt-4 relative">
                            <Textarea
                                label="Leírás"
                                id={`proj_description_${proj.id}`}
                                name="description"
                                rows={4}
                                value={proj.description}
                                onChange={e => handleProjectChange(proj.id, e)}
                            />
                            <div className="absolute top-9 right-3">
                               <AIEnhancer field={`proj_desc_${proj.id}`} />
                            </div>
                        </div>
                    </div>
                ))}
                <button onClick={addProject} className="mt-2 flex items-center space-x-2 text-indigo-100 bg-indigo-600/80 hover:bg-indigo-600/100 px-4 py-2 rounded-lg font-semibold transition-colors shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-indigo-700">
                    <AddIcon />
                    <span>Új projekt hozzáadása</span>
                </button>
            </Section>

            <Section title="Tanulmányok" className="section-container">
                 {resumeData.education.map((edu, index) => (
                    <div key={edu.id} className="p-5 border border-white/20 bg-white/20 rounded-xl mb-4 relative opacity-0 animate-fadeIn" style={{ animationDelay: `${index * 75}ms` }}>
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="font-semibold text-md text-slate-700">Tanulmány #{index + 1}</h3>
                            <button onClick={() => removeEducation(edu.id)} className="text-rose-500 hover:bg-rose-500/20 p-1.5 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-rose-500" aria-label={`Tanulmány #${index + 1} törlése`}>
                                <DeleteIcon />
                            </button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <Input label="Végzettség" name="degree" value={edu.degree} onChange={e => handleEducationChange(edu.id, e)} />
                            <Input label="Intézmény" name="institution" value={edu.institution} onChange={e => handleEducationChange(edu.id, e)} />
                            <Input label="Helyszín" name="location" value={edu.location} onChange={e => handleEducationChange(edu.id, e)} />
                             <div className="grid grid-cols-2 gap-2">
                                <Input label="Kezdés" name="startDate" type="month" value={edu.startDate} onChange={e => handleEducationChange(edu.id, e)} />
                                <Input label="Befejezés" name="endDate" type="month" value={edu.endDate} onChange={e => handleEducationChange(edu.id, e)} />
                             </div>
                        </div>
                    </div>
                ))}
                 <button onClick={addEducation} className="mt-2 flex items-center space-x-2 text-indigo-100 bg-indigo-600/80 hover:bg-indigo-600/100 px-4 py-2 rounded-lg font-semibold transition-colors shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-indigo-700">
                    <AddIcon />
                    <span>Új tanulmány hozzáadása</span>
                </button>
            </Section>

            <Section title="Certifikációk" className="section-container">
                 {resumeData.certifications.map((cert, index) => (
                    <div key={cert.id} className="p-5 border border-white/20 bg-white/20 rounded-xl mb-4 relative opacity-0 animate-fadeIn" style={{ animationDelay: `${index * 75}ms` }}>
                         <div className="flex justify-between items-center mb-4">
                            <h3 className="font-semibold text-md text-slate-700">Certifikáció #{index + 1}</h3>
                             <button onClick={() => removeCertification(cert.id)} className="text-rose-500 hover:bg-rose-500/20 p-1.5 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-rose-500" aria-label={`Certifikáció #${index + 1} törlése`}>
                                <DeleteIcon />
                            </button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <Input label="Certifikáció Neve" name="name" value={cert.name} onChange={e => handleCertificationChange(cert.id, e)} />
                            <Input label="Kibocsátó Szervezet" name="organization" value={cert.organization} onChange={e => handleCertificationChange(cert.id, e)} />
                            <Input label="Megszerzés Dátuma" name="date" type="month" value={cert.date} onChange={e => handleCertificationChange(cert.id, e)} />
                        </div>
                    </div>
                ))}
                 <button onClick={addCertification} className="mt-2 flex items-center space-x-2 text-indigo-100 bg-indigo-600/80 hover:bg-indigo-600/100 px-4 py-2 rounded-lg font-semibold transition-colors shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-indigo-700">
                    <AddIcon />
                    <span>Új certifikáció hozzáadása</span>
                </button>
            </Section>

            <Section title="Készségek" className="section-container">
                <Input
                    label="Készségek (vesszővel elválasztva)"
                    name="skills"
                    value={resumeData.skills.join(', ')}
                    onChange={handleSkillsChange}
                />
            </Section>
            
            <Section title="Álláslehetőségek" className="section-container">
                <div className="space-y-4">
                    <p className="text-sm text-slate-600" id="job-opportunity-description">
                        Kattints a gombra, hogy az MI az önéletrajzod adatai alapján releváns álláslehetőségeket javasoljon neked a magyar munkaerőpiacon.
                    </p>
                    <button
                        onClick={handleFindJobs}
                        disabled={isFindingJobs}
                        className="flex items-center space-x-2 text-white bg-indigo-600 hover:bg-indigo-700 px-4 py-2 rounded-lg font-semibold transition-all duration-200 shadow-lg shadow-indigo-500/20 transform hover:scale-105 disabled:bg-indigo-400 disabled:cursor-wait focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-indigo-700"
                        aria-describedby="job-opportunity-description"
                    >
                        {isFindingJobs ? <LoadingIcon /> : <BriefcaseIcon />}
                        <span>{isFindingJobs ? 'Keresés...' : 'Álláslehetőségek keresése'}</span>
                    </button>

                    {isFindingJobs && (
                        <div aria-label="Álláslehetőségek betöltése" className="space-y-4 pt-4">
                            {[...Array(3)].map((_, i) => (
                                <div key={i} className="p-4 bg-white/40 rounded-lg animate-pulse">
                                    <div className="shimmer-bg h-5 rounded w-1/3 mb-3"></div>
                                    <div className="shimmer-bg h-4 rounded w-1/4 mb-4"></div>
                                    <div className="shimmer-bg h-3 rounded w-full mb-2"></div>
                                    <div className="shimmer-bg h-3 rounded w-5/6"></div>
                                </div>
                            ))}
                        </div>
                    )}

                    {jobFindingError && (
                        <div role="alert" className="mt-4 p-4 bg-rose-500/10 border border-rose-500/20 rounded-lg text-center">
                            <div className="mx-auto w-12 h-12 flex items-center justify-center bg-rose-500/20 rounded-full mb-4">
                                <WarningIcon className="h-6 w-6 text-rose-600" />
                            </div>
                            <h4 className="text-lg font-semibold text-rose-800">Hiba a keresés közben</h4>
                            <p className="mt-2 text-sm text-rose-700">{jobFindingError}</p>
                        </div>
                    )}

                    {!isFindingJobs && jobSuggestions.length > 0 && (
                        <div className="space-y-4 pt-4">
                            <h3 className="font-semibold text-lg text-slate-700">Javasolt pozíciók:</h3>
                            {jobSuggestions.map((job, index) => (
                                <div key={index} className="p-5 bg-white/30 border border-white/20 rounded-xl shadow-md transform hover:scale-[1.02] transition-transform duration-300 animate-fadeIn" style={{ animationDelay: `${index * 100}ms` }}>
                                    <h4 className="font-bold text-md text-indigo-800">{job.jobTitle}</h4>
                                    <p className="text-sm font-medium text-slate-600">{job.company} - {job.location}</p>
                                    <p className="mt-3 text-sm text-slate-700 border-l-2 border-indigo-200 pl-3">
                                        <span className="font-semibold">Indoklás:</span> {job.reason}
                                    </p>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </Section>

            {isConfirmModalOpen && (
                <div 
                  className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 transition-opacity duration-300"
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="confirm-dialog-title"
                  onClick={handleCancelTemplateChange}
                >
                    <div 
                      ref={confirmModalRef}
                      className="bg-white/80 backdrop-blur-lg border border-white/30 rounded-xl shadow-2xl p-6 w-full max-w-sm m-4 animate-fadeIn"
                      onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-start space-x-4">
                            <div className="mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-yellow-400/20 sm:mx-0 sm:h-10 sm:w-10" aria-hidden="true">
                                <WarningIcon className="h-6 w-6 text-yellow-600" />
                            </div>
                            <div>
                                <h3 className="text-lg leading-6 font-bold text-slate-900" id="confirm-dialog-title">
                                    Sablon váltás
                                </h3>
                                <div className="mt-2">
                                    <p className="text-sm text-slate-600" id="confirm-dialog-description">
                                        Biztosan váltani szeretnél a(z) <strong>{targetTemplate?.name}</strong> sablonra? Az adatok megmaradnak.
                                    </p>
                                </div>
                            </div>
                        </div>
                        <div className="mt-5 sm:mt-6 sm:flex sm:flex-row-reverse gap-3">
                            <button
                                type="button"
                                className="w-full inline-flex justify-center rounded-lg border border-transparent shadow-md px-4 py-2 bg-indigo-600 text-base font-medium text-white hover:bg-indigo-700 sm:w-auto sm:text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-indigo-500"
                                onClick={handleConfirmTemplateChange}
                            >
                                Váltás
                            </button>
                            <button
                                type="button"
                                className="mt-3 w-full inline-flex justify-center rounded-lg border border-slate-300/50 shadow-sm px-4 py-2 bg-white/80 text-base font-medium text-slate-700 hover:bg-white sm:mt-0 sm:w-auto sm:text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-indigo-500"
                                onClick={handleCancelTemplateChange}
                            >
                                Mégse
                            </button>
                        </div>
                    </div>
                </div>
            )}
             {alternativesModal.isOpen && (
                <AlternativesModal
                    loading={alternativesModal.loading}
                    alternatives={alternativesModal.alternatives}
                    keywords={alternativesModal.keywords}
                    error={alternativesModal.error}
                    onSelect={handleSelectAlternative}
                    onClose={handleCloseAlternativesModal}
                    onRegenerate={handleRegenerateAlternatives}
                />
            )}
        </div>
    );
};

const AlternativesModal: React.FC<{
    loading: boolean;
    alternatives: string[];
    keywords: string | null;
    error: string | null;
    onSelect: (alternative: string) => void;
    onClose: () => void;
    onRegenerate: () => void;
}> = ({ loading, alternatives, keywords, error, onSelect, onClose, onRegenerate }) => {
    const [selected, setSelected] = useState<string | null>(null);
    const modalRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                onClose();
                return;
            }
            if (e.key === 'Tab') {
                const focusableElements = modalRef.current?.querySelectorAll<HTMLElement>(
                    'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
                );
                if (!focusableElements || focusableElements.length === 0) return;

                const firstElement = focusableElements[0];
                const lastElement = focusableElements[focusableElements.length - 1];

                if (e.shiftKey) { // Shift+Tab
                    if (document.activeElement === firstElement) {
                        lastElement.focus();
                        e.preventDefault();
                    }
                } else { // Tab
                    if (document.activeElement === lastElement) {
                        firstElement.focus();
                        e.preventDefault();
                    }
                }
            }
        };
        
        const focusableElements = modalRef.current?.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
        focusableElements?.[0]?.focus();

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [onClose]);

    return (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="alternatives-dialog-title">
            <div ref={modalRef} className="bg-white/80 backdrop-blur-lg border border-white/30 rounded-xl shadow-2xl p-6 w-full max-w-2xl transform transition-all animate-fadeIn" onClick={e => e.stopPropagation()}>
                <h3 id="alternatives-dialog-title" className="text-xl font-semibold text-slate-800 mb-5">AI Javaslatok</h3>
                
                {keywords && !loading && !error && (
                    <div className="mb-4 p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-lg">
                        <p className="text-sm text-slate-700">
                            <span className="font-semibold text-indigo-700">Felhasznált kulcsszavak:</span> "{keywords}"
                        </p>
                    </div>
                )}

                {loading ? (
                    <div aria-label="AI javaslatok betöltése" className="space-y-4 py-4">
                        {[...Array(5)].map((_, i) => (
                            <div key={i} className="p-4 bg-white/40 rounded-lg">
                                <div className="shimmer-bg h-4 rounded w-1/4 mb-3"></div>
                                <div className="shimmer-bg h-3 rounded w-full mb-2"></div>
                                <div className="shimmer-bg h-3 rounded w-5/6"></div>
                            </div>
                        ))}
                        <p className="mt-4 text-slate-600 text-center pt-4">AI Javaslatok generálása...</p>
                    </div>
                ) : error ? (
                     <div role="alert" className="p-6 bg-rose-500/10 border border-rose-500/20 rounded-lg text-center">
                        <div className="mx-auto w-12 h-12 flex items-center justify-center bg-rose-500/20 rounded-full mb-4" aria-hidden="true">
                            <WarningIcon className="h-6 w-6 text-rose-600" />
                        </div>
                        <h4 className="text-lg font-semibold text-rose-800">Hiba a javaslatok generálása közben</h4>
                        <p className="mt-2 text-sm text-rose-700 max-w-md mx-auto">{error}</p>
                    </div>
                ) : (
                    <div className="space-y-4 max-h-[60vh] overflow-y-auto p-2 -m-2">
                        {alternatives.map((alt, index) => (
                           <button
                                type="button"
                                key={index}
                                onClick={() => setSelected(alt)}
                                className={`w-full text-left p-4 border rounded-lg cursor-pointer transition-all duration-300 shadow-sm focus:outline-none ${
                                    selected === alt 
                                    ? 'border-indigo-500 bg-indigo-500/20 ring-2 ring-indigo-500 shadow-xl scale-[1.02]' 
                                    : 'border-slate-300/40 bg-white/50 hover:bg-white/80 hover:border-indigo-400 hover:shadow-lg hover:scale-[1.02] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-indigo-500'
                                }`}
                                aria-pressed={selected === alt}
                            >
                                <h4 className="font-semibold text-indigo-700 mb-2">Javaslat #{index + 1}</h4>
                                <p className="text-sm text-slate-800 whitespace-pre-wrap">{alt}</p>
                            </button>
                        ))}
                    </div>
                )}
                <div className="mt-6 flex justify-between items-center">
                    <div>
                        {!loading && (
                            <button
                                type="button"
                                onClick={onRegenerate}
                                className="flex items-center space-x-2 px-4 py-2 bg-white/80 text-slate-700 border border-slate-300/50 rounded-lg font-semibold hover:bg-white shadow-sm disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-indigo-500"
                                aria-label="Új javaslatok generálása"
                                disabled={loading}
                            >
                                <RegenerateIcon />
                                <span>Újragenerálás</span>
                            </button>
                        )}
                    </div>
                    <div className="flex justify-end space-x-3">
                        <button type="button" onClick={onClose} className="px-4 py-2 bg-white/80 text-slate-700 border border-slate-300/50 rounded-lg font-semibold hover:bg-white shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-indigo-500">
                            {error ? 'Bezárás' : 'Mégse'}
                        </button>
                        {!error && (
                            <button type="button" onClick={() => selected && onSelect(selected)} disabled={!selected || loading} className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 disabled:bg-indigo-400 disabled:cursor-not-allowed shadow-md shadow-indigo-500/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-indigo-500">
                                Kiválasztás
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};


const Input: React.FC<{
    label: string;
    name: string;
    value: string;
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    type?: string;
    placeholder?: string;
}> = ({ label, name, value, onChange, type = 'text', placeholder }) => (
    <div>
        <label htmlFor={name} className="block text-sm font-semibold text-slate-600 mb-1.5">{label}</label>
        <input
            id={name}
            name={name}
            type={type}
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            className="w-full px-3 py-2 bg-white/50 text-slate-900 border border-slate-300/50 rounded-lg shadow-inner placeholder:text-slate-400 focus:bg-white/70 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200 transform focus:scale-[1.02]"
        />
    </div>
);

const Textarea: React.FC<{
    label: string;
    id: string;
    name?: string;
    value: string;
    onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
    rows?: number;
}> = ({ label, id, name, value, onChange, rows = 4 }) => (
    <div>
        <label htmlFor={id} className="block text-sm font-semibold text-slate-600 mb-1.5">{label}</label>
        <textarea
            id={id}
            name={name || id}
            rows={rows}
            value={value}
            onChange={onChange}
            className="w-full px-3 py-2 bg-white/50 text-slate-900 border border-slate-300/50 rounded-lg shadow-inner placeholder:text-slate-400 focus:bg-white/70 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200 transform focus:scale-[1.01]"
        />
    </div>
);

export default ResumeForm;
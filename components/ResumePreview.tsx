import React from 'react';
import type { ResumeData, ResumeTemplate, AccentColor, ResumeFont } from '../types';
import { EmailIcon, PhoneIcon, LocationIcon, LinkedInIcon, LinkIcon } from './icons';

interface ResumePreviewProps {
  resumeData: ResumeData;
  template: ResumeTemplate;
  backgroundImage: string | null;
}

// HSL values from Tailwind's color palette for dynamic coloring
const colorPalette: Record<AccentColor, Record<string, string>> = {
  indigo: { '50': '226 78% 97%','100': '226 84% 94%','200': '227 82% 88%','300': '228 81% 81%','400': '230 80% 74%','500': '231 77% 66%','600': '232 79% 59%','800': '233 76% 41%'},
  slate: { '50': '220 14% 96%','100': '220 13% 91%','200': '217 19% 83%','300': '215 20% 65%','400': '215 25% 51%','500': '215 28% 47%','600': '215 39% 39%','800': '217 33% 25%'},
  sky: { '50': '197 88% 97%','100': '196 95% 94%','200': '196 90% 88%','300': '195 86% 79%','400': '197 90% 71%','500': '199 92% 64%','600': '201 93% 54%','800': '203 90% 36%'},
  rose: { '50': '355 100% 97%','100': '355 100% 95%','200': '355 92% 90%','300': '355 86% 83%','400': '353 87% 74%','500': '350 89% 60%','600': '347 91% 54%','800': '336 84% 37%'},
  emerald: { '50': '158 84% 97%','100': '158 79% 94%','200': '158 64% 87%','300': '157 59% 76%','400': '159 61% 60%','500': '160 72% 48%','600': '160 84% 39%','800': '162 78% 26%'},
};

const fontClasses: Record<ResumeFont, string> = {
    sans: 'font-sans',
    serif: 'font-serif',
    mono: 'font-mono',
};


const ResumePreview: React.FC<ResumePreviewProps> = ({ resumeData, template, backgroundImage }) => {
  const selectedPalette = colorPalette[resumeData.accentColor] || colorPalette.indigo;
  const styles = Object.entries(selectedPalette).reduce((acc, [key, value]) => {
    acc[`--accent-${key}`] = value;
    return acc;
  }, {} as React.CSSProperties);

  const fontClass = fontClasses[resumeData.font] || 'font-sans';
  const hasBackground = !!backgroundImage;

  return (
    <div id="resume-preview" className={`bg-white shadow-2xl rounded-lg w-full max-w-4xl mx-auto border border-gray-200/50 ${fontClass} relative overflow-hidden`} style={styles}>
      {backgroundImage && (
        <div
          className="absolute inset-0 bg-cover bg-center z-0"
          style={{ backgroundImage: `url(${backgroundImage})` }}
        />
      )}
      {template === 'classic' && <ClassicTemplate resumeData={resumeData} hasBackground={hasBackground} />}
      {template === 'modern' && <ModernTemplate resumeData={resumeData} hasBackground={hasBackground} />}
      {template === 'creative' && <CreativeTemplate resumeData={resumeData} hasBackground={hasBackground} />}
      {template === 'vagany' && <VaganyTemplate resumeData={resumeData} hasBackground={hasBackground} />}
    </div>
  );
};

// --- Helper Components & Functions ---

interface TemplateProps {
    resumeData: ResumeData;
    hasBackground: boolean;
}

const formatDescription = (text: string) => {
    return text.split('\n').map((line, index) => (
      <p key={index} className="text-sm text-slate-700">{line}</p>
    ));
};

const ensureProtocol = (url: string) => {
  if (!url) return '#';
  if (!/^https?:\/\//i.test(url)) {
    return `https://${url}`;
  }
  return url;
};


// --- Classic Template ---

const ClassicTemplate: React.FC<TemplateProps> = ({ resumeData, hasBackground }) => {
  const { personal, summary, experience, education, projects, skills, certifications } = resumeData;
  return (
    <div className={`p-8 relative z-10 ${hasBackground ? 'bg-white/95 backdrop-blur-sm' : ''}`}>
      <header className="text-center mb-8 border-b pb-6 border-slate-200">
        <h1 className="text-4xl font-bold text-slate-900 tracking-tight">{personal.name || 'Név'}</h1>
        <p className="text-xl text-[hsl(var(--accent-600))] font-medium mt-1">{personal.title || 'Beosztás'}</p>
        <div className="flex justify-center items-center flex-wrap gap-x-6 gap-y-2 mt-4 text-sm text-slate-600">
            <div className="flex items-center space-x-2">
                <EmailIcon className="w-4 h-4 text-slate-500" />
                <span>{personal.email || 'email@example.com'}</span>
            </div>
            <div className="flex items-center space-x-2">
                <PhoneIcon className="w-4 h-4 text-slate-500" />
                <span>{personal.phone || '+36 20 123 4567'}</span>
            </div>
            <div className="flex items-center space-x-2">
                <LocationIcon className="w-4 h-4 text-slate-500" />
                <span>{personal.location || 'Budapest'}</span>
            </div>
            <div className="flex items-center space-x-2">
                <LinkedInIcon className="w-4 h-4 text-slate-500" />
                <span>{personal.linkedin || 'linkedin.com/in/nev'}</span>
            </div>
        </div>
      </header>

      <main>
        <section className="mb-8">
          <h2 className="text-lg font-bold text-slate-800 uppercase border-b-2 border-[hsl(var(--accent-200))] pb-1 mb-3">Szakmai összegzés</h2>
          <p className="text-sm text-slate-700 leading-relaxed">{summary}</p>
        </section>

        <section className="mb-8">
          <h2 className="text-lg font-bold text-slate-800 uppercase border-b-2 border-[hsl(var(--accent-200))] pb-1 mb-3">Szakmai tapasztalat</h2>
          <div className="space-y-6">
            {experience.map(exp => (
              <div key={exp.id}>
                <div className="flex justify-between items-baseline">
                    <h3 className="text-md font-semibold text-slate-800">{exp.title || 'Beosztás'}</h3>
                    <p className="text-sm font-medium text-slate-500">{exp.startDate} – {exp.endDate}</p>
                </div>
                <div className="flex justify-between items-baseline">
                    <p className="text-md text-slate-600 font-medium">{exp.company || 'Cég'}</p>
                    <p className="text-sm text-slate-500 italic">{exp.location}</p>
                </div>
                <div className="mt-2 space-y-1">{formatDescription(exp.description)}</div>
              </div>
            ))}
          </div>
        </section>
        
        <section className="mb-8">
          <h2 className="text-lg font-bold text-slate-800 uppercase border-b-2 border-[hsl(var(--accent-200))] pb-1 mb-3">Projektek</h2>
          <div className="space-y-6">
            {projects.map(proj => (
              <div key={proj.id}>
                <div className="flex items-center space-x-3">
                    <h3 className="text-md font-semibold text-slate-800">{proj.title || 'Projekt Neve'}</h3>
                    {proj.link && (
                      <a href={ensureProtocol(proj.link)} target="_blank" rel="noopener noreferrer" className="text-[hsl(var(--accent-600))] hover:underline flex items-center space-x-1 text-sm">
                        <LinkIcon className="w-4 h-4" />
                        <span>Link</span>
                      </a>
                    )}
                </div>
                <div className="mt-2 space-y-1">{formatDescription(proj.description)}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="mb-8">
          <h2 className="text-lg font-bold text-slate-800 uppercase border-b-2 border-[hsl(var(--accent-200))] pb-1 mb-3">Tanulmányok</h2>
          <div className="space-y-4">
            {education.map(edu => (
              <div key={edu.id}>
                <div className="flex justify-between items-baseline">
                    <h3 className="text-md font-semibold text-slate-800">{edu.degree || 'Végzettség'}</h3>
                    <p className="text-sm font-medium text-slate-500">{edu.startDate} – {edu.endDate}</p>
                </div>
                <div className="flex justify-between items-baseline">
                    <p className="text-md text-slate-600">{edu.institution || 'Intézmény'}</p>
                    <p className="text-sm text-slate-500 italic">{edu.location}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {certifications && certifications.length > 0 && (
          <section className="mb-8">
            <h2 className="text-lg font-bold text-slate-800 uppercase border-b-2 border-[hsl(var(--accent-200))] pb-1 mb-3">Certifikációk</h2>
            <div className="space-y-4">
              {certifications.map(cert => (
                <div key={cert.id}>
                  <div className="flex justify-between items-baseline">
                      <h3 className="text-md font-semibold text-slate-800">{cert.name || 'Certifikáció neve'}</h3>
                      <p className="text-sm font-medium text-slate-500">{cert.date}</p>
                  </div>
                  <p className="text-md text-slate-600">{cert.organization || 'Kibocsátó szervezet'}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        <section>
          <h2 className="text-lg font-bold text-slate-800 uppercase border-b-2 border-[hsl(var(--accent-200))] pb-1 mb-3">Készségek</h2>
          <div className="flex flex-wrap gap-2">
            {skills.filter(skill => skill).map((skill, index) => (
              <span key={index} className="bg-[hsl(var(--accent-100))] text-[hsl(var(--accent-800))] text-sm font-medium px-3 py-1 rounded-full">
                {skill}
              </span>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
};


// --- Modern Template ---

const ModernTemplate: React.FC<TemplateProps> = ({ resumeData, hasBackground }) => {
    const { personal, summary, experience, education, projects, skills, certifications } = resumeData;
    return (
      <div className="flex min-h-[29.7cm] relative z-10">
        <aside className={`w-1/3 p-8 flex flex-col transition-colors ${hasBackground ? 'bg-slate-800/95 backdrop-blur-sm text-white' : 'bg-slate-800 text-white'}`}>
            <div className="text-center mb-10">
                <h1 className="text-3xl font-bold tracking-tight text-white mb-1">{personal.name || 'Név'}</h1>
                <p className="text-lg text-[hsl(var(--accent-300))] font-medium">{personal.title || 'Beosztás'}</p>
            </div>
            
            <section className="mb-8">
                <h2 className="text-sm font-bold uppercase text-slate-400 tracking-widest mb-4 border-b border-slate-600 pb-1">Kapcsolat</h2>
                <div className="space-y-3 text-sm">
                    <div className="flex items-center space-x-3"> <EmailIcon className="w-4 h-4 text-[hsl(var(--accent-300))]"/> <span>{personal.email}</span> </div>
                    <div className="flex items-center space-x-3"> <PhoneIcon className="w-4 h-4 text-[hsl(var(--accent-300))]"/> <span>{personal.phone}</span> </div>
                    <div className="flex items-center space-x-3"> <LocationIcon className="w-4 h-4 text-[hsl(var(--accent-300))]"/> <span>{personal.location}</span> </div>
                    <div className="flex items-center space-x-3"> <LinkedInIcon className="w-4 h-4 text-[hsl(var(--accent-300))]"/> <span>{personal.linkedin}</span> </div>
                </div>
            </section>
            
            <section>
                <h2 className="text-sm font-bold uppercase text-slate-400 tracking-widest mb-4 border-b border-slate-600 pb-1">Készségek</h2>
                <div className="flex flex-wrap gap-2">
                     {skills.filter(skill => skill).map((skill, index) => (
                        <span key={index} className="bg-slate-600 text-slate-100 text-xs font-medium px-3 py-1 rounded-full">
                            {skill}
                        </span>
                    ))}
                </div>
            </section>
        </aside>

        <main className={`w-2/3 p-8 transition-colors ${hasBackground ? 'bg-white/95 backdrop-blur-sm' : 'bg-white'}`}>
            <section className="mb-8">
                <h2 className="text-lg font-bold text-slate-800 uppercase border-b-2 border-slate-200 pb-1 mb-3">Szakmai összegzés</h2>
                <p className="text-sm text-slate-700 leading-relaxed">{summary}</p>
            </section>

            <section className="mb-8">
                <h2 className="text-lg font-bold text-slate-800 uppercase border-b-2 border-slate-200 pb-1 mb-3">Szakmai tapasztalat</h2>
                 <div className="space-y-6">
                    {experience.map(exp => (
                    <div key={exp.id}>
                        <div className="flex justify-between items-baseline">
                            <h3 className="text-md font-semibold text-slate-800">{exp.title || 'Beosztás'}</h3>
                            <p className="text-sm font-medium text-slate-500">{exp.startDate} – {exp.endDate}</p>
                        </div>
                        <div className="flex justify-between items-baseline">
                            <p className="text-md text-slate-600 font-medium">{exp.company || 'Cég'}</p>
                            <p className="text-sm text-slate-500 italic">{exp.location}</p>
                        </div>
                        <div className="mt-2 space-y-1">{formatDescription(exp.description)}</div>
                    </div>
                    ))}
                </div>
            </section>

            <section className="mb-8">
                <h2 className="text-lg font-bold text-slate-800 uppercase border-b-2 border-slate-200 pb-1 mb-3">Projektek</h2>
                <div className="space-y-6">
                    {projects.map(proj => (
                    <div key={proj.id}>
                        <div className="flex items-center space-x-3">
                           <h3 className="text-md font-semibold text-slate-800">{proj.title || 'Projekt Neve'}</h3>
                            {proj.link && (
                            <a href={ensureProtocol(proj.link)} target="_blank" rel="noopener noreferrer" className="text-[hsl(var(--accent-600))] hover:underline flex items-center space-x-1 text-sm">
                                <LinkIcon className="w-4 h-4" />
                                <span>Link</span>
                            </a>
                            )}
                        </div>
                        <div className="mt-2 space-y-1">{formatDescription(proj.description)}</div>
                    </div>
                    ))}
                </div>
            </section>

            <section>
                <h2 className="text-lg font-bold text-slate-800 uppercase border-b-2 border-slate-200 pb-1 mb-3">Tanulmányok</h2>
                 <div className="space-y-4">
                    {education.map(edu => (
                    <div key={edu.id}>
                        <div className="flex justify-between items-baseline">
                            <h3 className="text-md font-semibold text-slate-800">{edu.degree || 'Végzettség'}</h3>
                            <p className="text-sm font-medium text-slate-500">{edu.startDate} – {edu.endDate}</p>
                        </div>
                        <div className="flex justify-between items-baseline">
                            <p className="text-md text-slate-600">{edu.institution || 'Intézmény'}</p>
                            <p className="text-sm text-slate-500 italic">{edu.location}</p>
                        </div>
                    </div>
                    ))}
                </div>
            </section>

            {certifications && certifications.length > 0 && (
              <section className="mt-8">
                  <h2 className="text-lg font-bold text-slate-800 uppercase border-b-2 border-slate-200 pb-1 mb-3">Certifikációk</h2>
                  <div className="space-y-4">
                      {certifications.map(cert => (
                      <div key={cert.id}>
                          <div className="flex justify-between items-baseline">
                              <h3 className="text-md font-semibold text-slate-800">{cert.name || 'Certifikáció neve'}</h3>
                              <p className="text-sm font-medium text-slate-500">{cert.date}</p>
                          </div>
                           <p className="text-md text-slate-600">{cert.organization || 'Kibocsátó szervezet'}</p>
                      </div>
                      ))}
                  </div>
              </section>
            )}
        </main>
      </div>
    );
};


// --- Creative Template ---

const CreativeTemplate: React.FC<TemplateProps> = ({ resumeData, hasBackground }) => {
    const { personal, summary, experience, education, projects, skills, certifications } = resumeData;
    return (
        <div className={`p-8 relative z-10 ${hasBackground ? 'bg-white/95 backdrop-blur-sm' : ''}`}>
            <header 
                className="text-center mb-8 p-8 bg-[hsl(var(--accent-50))] rounded-lg"
                style={{backgroundImage: `url("data:image/svg+xml,%3csvg width='60' height='60' xmlns='http://www.w3.org/2000/svg'%3e%3cg fill='rgba(0,0,0,0.03)' fill-rule='evenodd'%3e%3cpath d='M0 60V0h60v60H0zm20-20a20 20 0 1 0 40 0 20 20 0 0 0-40 0z'/%3e%3c/g%3e%3c/svg%3e")`}}
            >
                <h1 className="text-5xl font-bold text-slate-800 tracking-tight">{personal.name || 'Név'}</h1>
                <p className="text-xl text-slate-500 font-light mt-2 tracking-wider">{personal.title || 'Beosztás'}</p>
            </header>
            
            <main className="border-t-4 border-[hsl(var(--accent-500))] pt-8">
                 <section className="mb-8 text-center">
                    <h2 className="text-2xl font-bold text-slate-800 mb-3">Szakmai összegzés</h2>
                    <p className="text-sm text-slate-700 leading-relaxed max-w-2xl mx-auto">{summary}</p>
                </section>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
                     <div className="md:col-span-2">
                        <section className="mb-8">
                            <h2 className="flex items-center text-md font-bold text-slate-800 uppercase tracking-widest mb-4">
                               <span className="w-8 h-px bg-[hsl(var(--accent-400))] mr-3"></span>
                               Szakmai tapasztalat
                            </h2>
                            <div className="space-y-6">
                                {experience.map(exp => (
                                <div key={exp.id} className="relative pl-6 before:absolute before:left-0 before:top-2 before:w-2 before:h-2 before:bg-[hsl(var(--accent-500))] before:rounded-full">
                                    <p className="absolute -left-20 top-1 text-xs text-slate-400 font-semibold uppercase">{exp.startDate} - {exp.endDate}</p>
                                    <h3 className="text-md font-semibold text-slate-800">{exp.title || 'Beosztás'}</h3>
                                    <p className="text-md text-slate-600 font-medium">{exp.company || 'Cég'} | {exp.location}</p>
                                    <div className="mt-2 space-y-1">{formatDescription(exp.description)}</div>
                                </div>
                                ))}
                            </div>
                        </section>
                        <section className="mb-8">
                           <h2 className="flex items-center text-md font-bold text-slate-800 uppercase tracking-widest mb-4">
                                <span className="w-8 h-px bg-[hsl(var(--accent-400))] mr-3"></span>
                                Projektek
                            </h2>
                            <div className="space-y-6">
                                {projects.map(proj => (
                                <div key={proj.id} className="relative pl-6 before:absolute before:left-0 before:top-2 before:w-2 before:h-2 before:bg-[hsl(var(--accent-500))] before:rounded-full">
                                    <h3 className="text-md font-semibold text-slate-800">{proj.title || 'Projekt Neve'}</h3>
                                    {proj.link && (
                                      <a href={ensureProtocol(proj.link)} target="_blank" rel="noopener noreferrer" className="text-sm text-[hsl(var(--accent-600))] hover:underline flex items-center space-x-1">
                                          <LinkIcon className="w-3 h-3" />
                                          <span>{proj.link}</span>
                                      </a>
                                    )}
                                    <div className="mt-2 space-y-1">{formatDescription(proj.description)}</div>
                                </div>
                                ))}
                            </div>
                        </section>
                        <section>
                            <h2 className="flex items-center text-md font-bold text-slate-800 uppercase tracking-widest mb-4">
                               <span className="w-8 h-px bg-[hsl(var(--accent-400))] mr-3"></span>
                               Tanulmányok
                            </h2>
                             <div className="space-y-4">
                                {education.map(edu => (
                                <div key={edu.id} className="relative pl-6 before:absolute before:left-0 before:top-2 before:w-2 before:h-2 before:bg-[hsl(var(--accent-500))] before:rounded-full">
                                    <p className="absolute -left-20 top-1 text-xs text-slate-400 font-semibold uppercase">{edu.startDate} - {edu.endDate}</p>
                                    <h3 className="text-md font-semibold text-slate-800">{edu.degree || 'Végzettség'}</h3>
                                    <p className="text-md text-slate-600">{edu.institution || 'Intézmény'} | {edu.location}</p>

                                </div>
                                ))}
                            </div>
                        </section>
                        {certifications && certifications.length > 0 && (
                          <section className="mt-8">
                              <h2 className="flex items-center text-md font-bold text-slate-800 uppercase tracking-widest mb-4">
                                <span className="w-8 h-px bg-[hsl(var(--accent-400))] mr-3"></span>
                                Certifikációk
                              </h2>
                              <div className="space-y-6">
                                  {certifications.map(cert => (
                                  <div key={cert.id} className="relative pl-6 before:absolute before:left-0 before:top-2 before:w-2 before:h-2 before:bg-[hsl(var(--accent-500))] before:rounded-full">
                                      <p className="absolute -left-20 top-1 text-xs text-slate-400 font-semibold uppercase">{cert.date}</p>
                                      <h3 className="text-md font-semibold text-slate-800">{cert.name || 'Certifikáció neve'}</h3>
                                      <p className="text-md text-slate-600">{cert.organization || 'Kibocsátó szervezet'}</p>
                                  </div>
                                  ))}
                              </div>
                          </section>
                        )}
                     </div>

                     <aside>
                        <section className="mb-8">
                            <h2 className="flex items-center text-md font-bold text-slate-800 uppercase tracking-widest mb-4">
                                <span className="w-8 h-px bg-[hsl(var(--accent-400))] mr-3"></span>
                                Kapcsolat
                            </h2>
                            <div className="space-y-4 text-sm">
                                <a href={`mailto:${personal.email}`} className="flex items-center space-x-3 group">
                                    <EmailIcon className="w-5 h-5 text-[hsl(var(--accent-500))]" />
                                    <span className="text-slate-700 group-hover:text-[hsl(var(--accent-600))] group-hover:underline break-all">{personal.email}</span>
                                </a>
                                <div className="flex items-center space-x-3">
                                    <PhoneIcon className="w-5 h-5 text-[hsl(var(--accent-500))]" />
                                    <span className="text-slate-700">{personal.phone}</span>
                                </div>
                                <div className="flex items-center space-x-3">
                                    <LocationIcon className="w-5 h-5 text-[hsl(var(--accent-500))]" />
                                    <span className="text-slate-700">{personal.location}</span>
                                </div>
                                <a href={ensureProtocol(personal.linkedin)} target="_blank" rel="noopener noreferrer" className="flex items-center space-x-3 group">
                                    <LinkedInIcon className="w-5 h-5 text-[hsl(var(--accent-500))]" />
                                    <span className="text-slate-700 group-hover:text-[hsl(var(--accent-600))] group-hover:underline break-all">{personal.linkedin}</span>
                                </a>
                            </div>
                        </section>
                        <section>
                            <h2 className="flex items-center text-md font-bold text-slate-800 uppercase tracking-widest mb-4">
                                <span className="w-8 h-px bg-[hsl(var(--accent-400))] mr-3"></span>
                                Készségek
                            </h2>
                            <div className="flex flex-wrap gap-2.5">
                                {skills.filter(skill => skill).map((skill, index) => (
                                <span key={index} className="bg-[hsl(var(--accent-500))] text-white text-xs font-bold tracking-wider uppercase px-3 py-1.5 rounded-md shadow-sm transition-transform hover:scale-105">
                                    {skill}
                                </span>
                                ))}
                            </div>
                        </section>
                     </aside>
                </div>
            </main>
        </div>
    );
};

// --- Vagány Template ---

const VaganyTemplate: React.FC<TemplateProps> = ({ resumeData, hasBackground }) => {
    const { personal, summary, experience, education, projects, skills, certifications } = resumeData;
    return (
        <div className={`p-8 relative z-10 ${hasBackground ? 'bg-white/95 backdrop-blur-sm' : 'bg-white'}`}>
            <header className="text-left mb-8 pb-8 border-b-4 border-[hsl(var(--accent-500))]">
                <h1 className="text-6xl font-extrabold text-slate-800 tracking-tighter">{personal.name || 'Név'}</h1>
                <p className="text-2xl text-[hsl(var(--accent-600))] font-light mt-1 tracking-wide">{personal.title || 'Beosztás'}</p>
                <div className="flex items-center flex-wrap gap-x-6 gap-y-2 mt-6 text-sm text-slate-600">
                    <div className="flex items-center space-x-2"> <EmailIcon className="w-4 h-4 text-[hsl(var(--accent-500))]" /> <span>{personal.email || 'email@example.com'}</span> </div>
                    <div className="flex items-center space-x-2"> <PhoneIcon className="w-4 h-4 text-[hsl(var(--accent-500))]" /> <span>{personal.phone || '+36 20 123 4567'}</span> </div>
                    <div className="flex items-center space-x-2"> <LocationIcon className="w-4 h-4 text-[hsl(var(--accent-500))]" /> <span>{personal.location || 'Budapest'}</span> </div>
                    <div className="flex items-center space-x-2"> <LinkedInIcon className="w-4 h-4 text-[hsl(var(--accent-500))]" /> <span>{personal.linkedin || 'linkedin.com/in/nev'}</span> </div>
                </div>
            </header>

            <main className="grid grid-cols-1 md:grid-cols-3 gap-12 mt-8">
                <div className="md:col-span-2">
                     <section className="mb-10">
                        <h2 className="text-sm font-bold uppercase tracking-widest text-[hsl(var(--accent-500))] mb-6">Szakmai tapasztalat</h2>
                        <div className="relative border-l-2 border-[hsl(var(--accent-200))] space-y-10 pl-8">
                            {experience.map(exp => (
                            <div key={exp.id} className="relative">
                                <div className="absolute -left-[3.2rem] top-1 text-right w-20 text-xs text-slate-400 font-semibold uppercase">{exp.startDate} - {exp.endDate}</div>
                                <div className="absolute -left-[41px] top-1.5 w-4 h-4 bg-white border-2 border-[hsl(var(--accent-500))] rounded-full"></div>
                                <h3 className="text-lg font-semibold text-slate-800">{exp.title || 'Beosztás'}</h3>
                                <p className="text-md text-slate-600 font-medium">{exp.company || 'Cég'} | {exp.location}</p>
                                <div className="mt-2 space-y-1">{formatDescription(exp.description)}</div>
                            </div>
                            ))}
                        </div>
                    </section>
                     <section>
                        <h2 className="text-sm font-bold uppercase tracking-widest text-[hsl(var(--accent-500))] mb-6">Projektek</h2>
                         <div className="relative border-l-2 border-[hsl(var(--accent-200))] space-y-10 pl-8">
                             {projects.map(proj => (
                            <div key={proj.id} className="relative">
                                <div className="absolute -left-[41px] top-1.5 w-4 h-4 bg-white border-2 border-[hsl(var(--accent-500))] rounded-full"></div>
                                <h3 className="text-lg font-semibold text-slate-800">{proj.title || 'Projekt Neve'}</h3>
                                {proj.link && (
                                    <a href={ensureProtocol(proj.link)} target="_blank" rel="noopener noreferrer" className="text-sm text-[hsl(var(--accent-600))] hover:underline flex items-center space-x-1">
                                        <LinkIcon className="w-3 h-3" />
                                        <span>{proj.link}</span>
                                    </a>
                                )}
                                <div className="mt-2 space-y-1">{formatDescription(proj.description)}</div>
                            </div>
                             ))}
                        </div>
                    </section>
                </div>
                <aside>
                    <section className="mb-8">
                        <h2 className="text-sm font-bold uppercase tracking-widest text-[hsl(var(--accent-500))] mb-4">Szakmai összegzés</h2>
                        <p className="text-sm text-slate-700 leading-relaxed">{summary}</p>
                    </section>
                    <section className="mb-8">
                        <h2 className="text-sm font-bold uppercase tracking-widest text-[hsl(var(--accent-500))] mb-4">Készségek</h2>
                        <div className="flex flex-wrap gap-2">
                             {skills.filter(skill => skill).map((skill, index) => (
                                <span key={index} className="border border-[hsl(var(--accent-300))] text-[hsl(var(--accent-700))] text-sm font-medium px-3 py-1 rounded">
                                    {skill}
                                </span>
                            ))}
                        </div>
                    </section>
                    <section className="mb-8">
                        <h2 className="text-sm font-bold uppercase tracking-widest text-[hsl(var(--accent-500))] mb-4">Tanulmányok</h2>
                        <div className="space-y-4">
                            {education.map(edu => (
                                <div key={edu.id}>
                                    <h3 className="text-md font-semibold text-slate-800">{edu.degree || 'Végzettség'}</h3>
                                    <p className="text-sm text-slate-600">{edu.institution || 'Intézmény'}</p>
                                    <p className="text-xs text-slate-500">{edu.startDate} - {edu.endDate} | {edu.location}</p>
                                </div>
                            ))}
                        </div>
                    </section>
                    {certifications && certifications.length > 0 && (
                        <section>
                            <h2 className="text-sm font-bold uppercase tracking-widest text-[hsl(var(--accent-500))] mb-4">Certifikációk</h2>
                             <div className="space-y-4">
                                 {certifications.map(cert => (
                                    <div key={cert.id}>
                                        <h3 className="text-md font-semibold text-slate-800">{cert.name || 'Certifikáció neve'}</h3>
                                        <p className="text-sm text-slate-600">{cert.organization || 'Kibocsátó szervezet'}</p>
                                        <p className="text-xs text-slate-500">{cert.date}</p>
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}
                </aside>
            </main>
        </div>
    );
};

export default ResumePreview;
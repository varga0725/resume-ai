export interface PersonalData {
  name: string;
  title: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
}

export interface Experience {
  id: string;
  title: string;
  company: string;
  location: string;
  startDate: string;
  endDate: string;
  description: string;
}

export interface Education {
  id: string;
  degree: string;
  institution: string;
  location: string;
  startDate: string;
  endDate: string;
}

export interface Project {
  id: string;
  title: string;
  link: string;
  description: string;
}

export interface Certification {
  id: string;
  name: string;
  organization: string;
  date: string;
}

export interface JobSuggestion {
  jobTitle: string;
  company: string;
  location: string;
  reason: string;
}

export type AccentColor = 'indigo' | 'slate' | 'sky' | 'rose' | 'emerald';

export type ResumeFont = 'sans' | 'serif' | 'mono';

export type BackgroundStyle = 'abstract' | 'geometric' | 'painterly' | 'minimalist';

export interface ResumeData {
  personal: PersonalData;
  summary: string;
  experience: Experience[];
  education: Education[];
  projects: Project[];
  certifications: Certification[];
  skills: string[];
  accentColor: AccentColor;
  font: ResumeFont;
}

export type ResumeTemplate = 'classic' | 'modern' | 'creative' | 'vagany';
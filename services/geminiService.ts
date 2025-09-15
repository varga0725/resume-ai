import { GoogleGenAI, Type } from "@google/genai";
import { ResumeTemplate, BackgroundStyle, ResumeData, JobSuggestion } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

export const generateTextAlternatives = async (prompt: string): Promise<string[]> => {
  if (!prompt) throw new Error("A prompt nem lehet üres.");

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            alternatives: {
              type: Type.ARRAY,
              description: "A list of 8 improved text alternatives in Hungarian.",
              items: {
                type: Type.STRING,
              },
            },
          },
          required: ["alternatives"],
        },
      },
    });

    const jsonString = response.text.trim();
    const result = JSON.parse(jsonString);
    
    if (result.alternatives && Array.isArray(result.alternatives)) {
      return result.alternatives;
    } else {
      throw new Error("Az AI válasza nem a várt formátumban érkezett.");
    }

  } catch (error) {
    console.error("Error generating text alternatives with AI:", error);
    if (error instanceof SyntaxError) {
        throw new Error("Hiba történt az AI válaszának feldolgozása során. Próbálja újra.");
    }
    throw new Error("Hiba történt a szöveg AI-al történő generálása során.");
  }
};

export const generateBackgroundImage = async (jobTitle: string, templateStyle: ResumeTemplate, imageStyle: BackgroundStyle): Promise<string> => {
    if (!jobTitle) throw new Error("A beosztás megadása kötelező a háttérkép generálásához.");

    let templateVibe = '';
    switch (templateStyle) {
        case 'classic':
            templateVibe = 'The vibe should be professional, elegant, and timeless, suitable for a formal document.';
            break;
        case 'modern':
            templateVibe = 'The vibe should be clean, contemporary, and stylish, suitable for a tech or design resume.';
            break;
        case 'creative':
            templateVibe = 'The vibe should be artistic, dynamic, and expressive but still professional.';
            break;
        case 'vagany':
            templateVibe = 'The vibe should be bold, confident, and modern.';
            break;
    }

    let visualStyle = '';
    switch(imageStyle) {
        case 'abstract':
            visualStyle = 'Visually, create an abstract image using flowing lines, soft shapes, and a sophisticated color palette.';
            break;
        case 'geometric':
            visualStyle = 'Visually, create an image featuring clean lines and geometric shapes like triangles, circles, and polygons in a structured, modern composition.';
            break;
        case 'painterly':
            visualStyle = 'Visually, create an image with a painterly, textured feel, resembling a watercolor or oil painting with visible brushstrokes.';
            break;
        case 'minimalist':
            visualStyle = 'Visually, create a minimalist and very subtle image, perhaps with soft gradients or a single, simple design element. It should be clean and not distracting.';
            break;
    }

    const fullPrompt = `Generate a subtle and professional background image for a resume for a "${jobTitle}". ${templateVibe} ${visualStyle} The image should be suitable for a document and not be too busy or distracting.`;

    try {
        const response = await ai.models.generateImages({
            model: 'imagen-4.0-generate-001',
            prompt: fullPrompt,
            config: {
                numberOfImages: 1,
                outputMimeType: 'image/jpeg',
                aspectRatio: '3:4',
            },
        });

        if (response.generatedImages && response.generatedImages.length > 0) {
            const base64ImageBytes = response.generatedImages[0].image.imageBytes;
            return `data:image/jpeg;base64,${base64ImageBytes}`;
        } else {
            throw new Error("Az AI nem tudott képet generálni.");
        }
    } catch (error) {
        console.error("Error generating background image:", error);
        throw new Error("Hiba történt a háttérkép generálása során.");
    }
};

export const findJobOpportunities = async (resumeData: ResumeData): Promise<JobSuggestion[]> => {
    const { summary, experience, skills } = resumeData;

    const resumeContext = `
        Szakmai összegzés: ${summary}
        Tapasztalatok: ${experience.map(exp => `${exp.title} a ${exp.company} cégnél - ${exp.description}`).join('\n')}
        Készségek: ${skills.join(', ')}
    `;

    const prompt = `
        Te egy tapasztalt karrier tanácsadó vagy Magyarországon. A következő magyar nyelvű önéletrajz adatok alapján javasolj 5 reális és releváns álláslehetőséget a magyar munkaerőpiacon. 
        Minden javaslathoz adj meg egy rövid indoklást (maximum 2-3 mondat), hogy miért lenne jó választás az adott pozíció a jelölt számára az önéletrajza alapján.
        A cégnevek lehetnek valós magyar cégek vagy realisztikus, kitalált nevek. A válaszodat JSON formátumban add vissza.

        Önéletrajz kontextus:
        ${resumeContext}
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        opportunities: {
                            type: Type.ARRAY,
                            description: "A list of 5 job opportunities in Hungary.",
                            items: {
                                type: Type.OBJECT,
                                properties: {
                                    jobTitle: { type: Type.STRING, description: "The title of the job position." },
                                    company: { type: Type.STRING, description: "The name of the company." },
                                    location: { type: Type.STRING, description: "The city or location of the job." },
                                    reason: { type: Type.STRING, description: "A brief reason why this job is a good fit, in Hungarian." },
                                },
                                required: ["jobTitle", "company", "location", "reason"],
                            }
                        }
                    },
                    required: ["opportunities"],
                }
            }
        });

        const jsonString = response.text.trim();
        const result = JSON.parse(jsonString);

        if (result.opportunities && Array.isArray(result.opportunities)) {
            return result.opportunities;
        } else {
            throw new Error("Az AI válasza nem a várt formátumban érkezett.");
        }

    } catch (error) {
        console.error("Error finding job opportunities with AI:", error);
        if (error instanceof SyntaxError) {
            throw new Error("Hiba történt az AI válaszának feldolgozása során. Próbálja újra.");
        }
        throw new Error("Hiba történt az álláslehetőségek keresése során.");
    }
};
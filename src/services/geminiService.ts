export interface CropAnalysisResult {
  cropType: string;
  diseaseName: string;
  isHealthy: boolean;
  confidence: number;
  healthScore: number;
  growthPercentage: number;
  vitalityScore: number;
  maturityLevel: number;
  nutrientLevel: string;
  treatment: string;
  recommendations: string[];
  summary: string;
  isValidTarget?: boolean;
  invalidTargetMessage?: string;
}

export async function analyzeCropImage(
  base64Image: string,
  mimeType: string,
  language: 'en' | 'kn' | 'hi' = 'en'
): Promise<CropAnalysisResult> {
  const response = await fetch('/api/analyze', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ base64Image, mimeType, language }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    let errorMessage = "Crop analysis failed";
    try {
      const errorJson = JSON.parse(errorText);
      errorMessage = errorJson.error || errorMessage;
    } catch {
      errorMessage = errorText || errorMessage;
    }
    throw new Error(errorMessage);
  }

  return response.json();
}

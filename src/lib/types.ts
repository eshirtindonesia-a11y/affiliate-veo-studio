export type OutputMode = "MASTER_PROMPT_ONLY" | "GENERATE_VEO_VIDEO";

export type AspectRatioOption = "9:16" | "16:9";

export interface BriefInput {
  productName: string;
  productNotes: string;
  visualStyle: string;
  backgroundSetting: string;
  handAndModel: string;
  motionAction: string;
  aspectRatio: AspectRatioOption;
  outputMode: OutputMode;
  geminiModel: string;
  veoModel: string;
  useProductImageForVeo: boolean;
}

export interface ProductAnalysis {
  productType: string;
  brandAndLabel: string;
  colorsAndMaterial: string;
  sizeAndGrip: string;
  keySellingPoints: string[];
}

export interface ScriptVariation {
  angle: string;
  hook: string;
  body: string;
  cta: string;
  onScreenText: string[];
  estimatedDuration: string;
}

export interface AgentResult {
  productAnalysis: ProductAnalysis;
  masterPrompt: string;
  masterPromptIndonesianSummary: string;
  negativePrompt: string;
  cameraAndLightingNotes: string;
  tiktokScripts: ScriptVariation[];
  hashtags: string[];
  caption: string;
}

export interface ScenePreset {
  id: string;
  name: string;
  badge: string;
  visualStyle: string;
  backgroundSetting: string;
  handAndModel: string;
  motionAction: string;
}

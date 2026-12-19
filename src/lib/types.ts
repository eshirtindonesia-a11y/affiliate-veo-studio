export type PromptTypeSelection = "BOTH" | "IMAGE" | "VIDEO_10S";

export type AspectRatioOption = "9:16" | "16:9";

export interface BriefInput {
  productName: string;
  productNotes: string;
  customHookOverlay: string;
  modelGender: string;
  clothingType: string;
  visualStyle: string;
  backgroundSetting: string;
  handAndModel: string;
  motionAction: string;
  aspectRatio: AspectRatioOption;
  promptType: PromptTypeSelection;
  geminiModel: string;
}

export interface ProductAnalysis {
  productType: string;
  brandAndLabel: string;
  colorsAndMaterial: string;
  sizeAndGrip: string;
  keySellingPoints: string[];
}

export interface PromptOption {
  title: string;
  styleTag: string;
  hookTextOverlay: string;
  promptText: string;
  negativePrompt: string;
  indonesianSummary: string;
  technicalNotes: string;
}

export interface CaptionOption {
  angle: string;
  text: string;
}

export interface AgentResult {
  productAnalysis: ProductAnalysis;
  seoCaptions: CaptionOption[];
  hashtags: string[];
  imagePrompts: PromptOption[];
  video10sPrompts: PromptOption[];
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

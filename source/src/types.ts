export type Landmark = {
  id: string;
  name: string;
  x: number;
  y: number;
  icon: string;
  address?: string;
  year?: string;
  description?: string;
  mapUrl?: string;
  exploreUrl?: string;
  mission?: InvestigationMission;
};

export type QuestionMode = "choice" | "tiles";

export type InvestigationQuestion = {
  id: string;
  title: string;
  prompt: string;
  image: string;
  answer: string;
  options: string[];
  mode?: QuestionMode;
};

export type InvestigationMission = {
  title: string;
  subtitle: string;
  rewardTitle: string;
  rewardImage: string;
  rewardText: string;
  questions: InvestigationQuestion[];
};

export type Transform = { x: number; y: number; scale: number };
export type Viewport = { width: number; height: number };

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface AnalysisResult {
  greenAreaPercentage: number;
  vegetationType: string;
  healthAssessment: string;
  urbanImpact: string;
  recommendations: string[];
}

export interface HistoryItem {
  id: string;
  timestamp: number;
  coords: Coordinates;
  result: AnalysisResult;
  imageUrl: string;
}

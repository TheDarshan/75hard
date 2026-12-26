export type UnitSystem = 'metric' | 'imperial';

export interface UserProfile {
  age: number;
  height: number; // canonical cm
  weight: number; // canonical current weight in kg
  startingWeight?: number; // immutable canonical baseline weight in kg
  bodyFat: number; // estimated percentage
  gender?: 'male' | 'female' | 'other' | string;
  targetWaterLiters: number; // canonical liters (default 4.0 or 3.8)
  unitSystem?: UnitSystem;
  timezone?: string; // IANA timezone string
  createdAt?: string;
}

export interface UserTasks {
  diet: boolean;
  workout1: boolean;
  workout2Outdoors: boolean;
  water: boolean;
  reading: boolean;
  progressPic: boolean;
  [key: string]: boolean;
}

export interface UserInputs {
  water: number; // canonical liters
  caloriesBurned?: number;
  workout1Details?: string;
  workout2Details?: string;
  foodNotes?: string;
  readingNotes?: string;
  dailyNotes?: string;
  wakeTime?: string;
  sleepTime?: string;
  screenTime?: number;
  [key: string]: any;
}

export interface WeightEntry {
  day: number;
  weight: number; // canonical kg
  date: string;
}

export interface FailureHistory {
  date: string;
  day: number;
  streak: number;
  reason: string;
}

export interface DailyLogEntry {
  date: string;
  day: number;
  tasks: Record<string, boolean>;
  inputs: Record<string, any>;
}

export interface UserState {
  id: string;
  name: string;
  email: string;
  profile: UserProfile;
  startDate: string;
  currentDay: number;
  streak: number;
  restarts: number;
  status: 'active' | 'failed' | 'completed';
  lastUpdated: string | null;
  lastProcessedDate: string | null;
  tasks: UserTasks;
  inputs: UserInputs;
  weightHistory: WeightEntry[];
  history: FailureHistory[];
  dailyLogs: DailyLogEntry[];
}

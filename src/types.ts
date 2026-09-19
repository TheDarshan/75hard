export interface UserProfile {
  age: number;
  height: number; // in cm
  weight: number; // in kg
  bodyFat: number; // estimated percentage, e.g. 15
  gender?: string;
  targetWaterLiters: number; // default 4.0
  createdAt?: string;
}

export interface UserTasks {
  diet: boolean; // Follow diet, zero cheat meals, no alcohol
  workout1: boolean; // 45-min workout 1
  workout2Outdoors: boolean; // 45-min workout 2 (outdoors)
  water: boolean; // Drink 1 gallon / target water
  reading: boolean; // 10 pages non-fiction reading
  progressPic: boolean; // Take progress photo / weigh-in
  [key: string]: boolean;
}

export interface UserInputs {
  water: number;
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
  weight: number;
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

export interface AppUser {
  uid: string;
  displayName: string | null;
  email: string | null;
  isLocal?: boolean;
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

export interface Partner {
  id: number;
  name: string;
  percentage: number;
  initialContribution: number;
  monthlyDeposit: number;
  desiredWithdrawal: number; // New field for individual withdrawal
}

export interface AppState {
  partners: Partner[];
  totalDesiredWithdrawal: number;
  isCalculated: boolean;
  surplus: number;
  totalMonthlyFund: number;
  initialCapitalTotal: number;
  newCapitalTotal: number; // Initial + Surplus
}

export interface CalculationResult {
  partnerId: number;
  withdrawalAmount: number;
  excessWithdrawal: number; // Amount above the minimum withdrawal
  excessPercentage: number; // Percentage of initial capital this excess represents
  growthShare: number; // The fair share of growth before excess deduction
  netCapitalChange: number; // growthShare - excessWithdrawal
  individualNewCapital: number; // initial + netCapitalChange
  newCapitalPercentage: number; // New share percentage of the total capital
  surplusShare: number; // Kept for legacy compatibility (visual split)
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
}
export type UserRole = 'SEEKER' | 'HOST' | 'BOTH' | 'SUPPORT' | 'ADMIN' | 'SUPER_ADMIN';
export type TrustLevel = 'BASIC' | 'VERIFIED' | 'TRUSTED' | 'HOST_VERIFIED';
export type VehicleType = 'TWO_WHEELER' | 'HATCHBACK' | 'SEDAN' | 'SUV';
export type SpotType = 'COVERED' | 'OPEN' | 'BASEMENT';
export type BookingType = 'HOURLY' | 'DAILY' | 'MONTHLY';

export interface User {
  id: string;
  phone: string;
  name: string | null;
  email: string | null;
  photoUrl: string | null;
  role: UserRole;
  trustLevel: TrustLevel;
  status: string;
  language: string;
  hasPayoutMethod?: boolean;
  createdAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresIn: string;
  refreshTokenExpiresAt: string;
}

export interface Vehicle {
  id: string;
  plateNo: string;
  type: VehicleType;
  makeModel?: string | null;
  color?: string | null;
  rcDocUrl?: string | null;
  verified: boolean;
}

export interface KycRecord {
  id: string;
  type: 'AADHAAR' | 'PAN' | 'DRIVING_LICENCE' | 'SELFIE' | 'OWNERSHIP_PROOF' | 'BANK_PENNY_DROP';
  maskedNumber?: string | null;
  documentUrl?: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  rejectionNote?: string | null;
  verifiedAt?: string | null;
  createdAt: string;
}

export interface SpotPricing {
  hourly?: number | null;
  daily?: number | null;
  monthly?: number | null;
  deposit: number;
  currency: string;
}

export interface Spot {
  id: string;
  hostId: string;
  title: string;
  description?: string | null;
  societyName?: string | null;
  tower?: string | null;
  spotNumber?: string | null;
  address: string;
  city: string;
  lat: number;
  lng: number;
  type: SpotType;
  vehicleSize: VehicleType;
  hasEv: boolean;
  instantBook: boolean;
  photos: string[];
  rules: string[];
  status: string;
  ratingAvg: number;
  ratingCount: number;
  distanceKm?: number;
  pricing?: SpotPricing | null;
  host?: User;
}

export interface Booking {
  id: string;
  bookingCode: string;
  spotId: string;
  seekerId: string;
  vehicleId: string;
  bookingType: BookingType;
  startTime: string;
  endTime: string;
  status: string;
  baseAmount: number;
  serviceFee: number;
  gstAmount: number;
  depositAmount: number;
  overstayAmount: number;
  evChargeAmount?: number;
  totalAmount: number;
  commission: number;
  hostPayout: number;
  checkInOtp?: string | null;
  spot?: Spot;
  vehicle?: Vehicle;
  seeker?: User;
  reviews?: Array<{ id: string; reviewerId: string; rating: number; comment?: string | null }>;
}

export interface Wallet {
  id: string;
  balance: number;
  hold: number;
  currency: string;
}

export interface Payout {
  id: string;
  amount: number;
  fee: number;
  netAmount: number;
  mode: 'STANDARD' | 'INSTANT';
  status: 'REQUESTED' | 'PROCESSING' | 'PAID' | 'FAILED';
  destination?: string | null;
  bankRef?: string | null;
  requestedAt: string;
  paidAt?: string | null;
}

export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  body: string;
  payload?: Record<string, unknown> | null;
  readAt?: string | null;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  bookingId: string;
  senderId: string;
  body: string;
  readAt?: string | null;
  createdAt: string;
  sender?: User;
}

export interface MonthlyPass {
  id: string;
  passCode: string;
  spotId: string;
  monthlyAmount: number;
  depositAmount: number;
  autoRenew: boolean;
  status: string;
  currentStart: string;
  currentEnd: string;
  spot?: Spot;
}

export interface WaitlistEntry {
  id: string;
  label?: string | null;
  lat: number;
  lng: number;
  radiusKm: number;
  vehicleSize?: VehicleType | null;
  hasEv?: boolean | null;
  maxHourlyPrice?: number | null;
  isActive: boolean;
}

export interface SupportTicket {
  id: string;
  ticketCode: string;
  category: string;
  subject: string;
  message: string;
  priority: string;
  status: string;
  adminReply?: string | null;
  createdAt: string;
}

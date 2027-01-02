export interface Property {
  id: number;
  name: string;
  propertyType: 'HOTEL' | 'RESTAURANT' | 'HOMESTAY' | 'RENTAL_HOUSE' | string;
  address: string;
  city: string;
  phone: string;
  totalRooms: number;
  agentId?: number | null;
  facilities?: string;
  description?: string;
  createdAt?: string;
}

export interface Room {
  id: number;
  propertyId: number;
  roomNumber: string;
  floor: number;
  roomType?: string;
  roomTypeId?: number;
  status: 'AVAILABLE' | 'OCCUPIED' | 'BOOKED' | 'CLEANING' | 'MAINTENANCE';
  basePrice: number;
  electricityRate: number;
  waterRate: number;
  amenities: string;
  imageUrl?: string;
  galleryImages?: string;
  videoUrl?: string;
  description?: string;
  areaSquareMeter?: number;
  maxOccupants?: number;
  guestName?: string;
}

export interface ModuleApiAction {
  code: string;
  name: string;
  httpMethod: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  endpoint: string;
  description: string;
  icon: string;
}

export interface HostAccount {
  id: number;
  fullName: string;
  phone: string;
  email: string;
  propertyName: string;
  propertyType: 'HOTEL' | 'RESTAURANT' | 'HOMESTAY' | 'RENTAL_HOUSE' | string;
  totalRooms: number;
  avgRating: number;
  complaintsCount: number;
  status: 'ACTIVE' | 'SUSPENDED' | 'WARNING';
  joinedDate: string;
}

export interface OnboardingRequest {
  id: number;
  ownerName: string;
  phone: string;
  email: string;
  propertyName: string;
  propertyType: 'HOTEL' | 'RESTAURANT' | 'HOMESTAY' | 'RENTAL_HOUSE' | string;
  city: string;
  address: string;
  totalRooms: number;
  requestDate: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
}

export interface UserAccountRecord {
  id: number;
  userUid?: string;
  username: string;
  fullName: string;
  email: string;
  phone: string;
  role: string;
  status: 'ACTIVE' | 'LOCKED';
  validFlag?: number;
  registeredDate: string;
  vipTier?: string;
  vipPoints?: number;
  authProvider?: string;
  avatarUrl?: string;
  parentAgentId?: number;
  propertyName?: string;
}

export interface DailyTraffic {
  date: string;
  dayName: string;
  views: number;
  uniqueVisitors: number;
  heightPercent: number;
}

export interface ServiceItem {
  id: number;
  name: string;
  category: 'DRINK' | 'FOOD' | 'LAUNDRY' | 'VEHICLE' | 'OTHER';
  price: number;
  unit: string;
  icon: string;
  description?: string;
  agentId?: number | null;
  propertyId?: number | null;
  propertyName?: string;
}

export interface ServiceOrder {
  id: number;
  roomNumber: string;
  customerName: string;
  itemName: string;
  category?: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  orderedAt: string;
  status: 'DELIVERED' | 'PREPARING' | 'BILLED';
}

export interface LeaseContract {
  id: number;
  contractCode: string;
  roomNumber: string;
  tenantName: string;
  phone: string;
  identityCard?: string;
  tenantEmail?: string;
  tenantAddress?: string;
  occupantsCount?: number;
  landlordName?: string;
  landlordPhone?: string;
  startDate: string;
  endDate: string;
  monthlyRent: number;
  depositAmount: number;
  paymentCycleMonths?: number;
  paymentDueDay?: number;
  electricityRate?: number;
  waterRate?: number;
  serviceFee?: number;
  noticePeriodDays?: number;
  depositPolicy?: string;
  houseRules?: string;
  handoverAssets?: string;
  termsAndConditions?: string;
  termsAccepted?: boolean;
  landlordSignature?: string;
  tenantSignature?: string;
  signedAt?: string;
  daysRemaining?: number;
  status: 'ACTIVE' | 'EXPIRING_SOON' | 'EXPIRED' | 'TERMINATED' | string;
  propertyId?: number;
  agentId?: number;
  createdAt?: string;
}

export interface HousekeepingTask {
  id: number;
  roomId?: number;
  roomNumber: string;
  taskType: 'CHECK_OUT_CLEANING' | 'DAILY_CLEANING' | 'LINEN_CHANGE' | 'DEEP_CLEANING' | string;
  assignedStaff?: string;
  priority: 'URGENT' | 'HIGH' | 'NORMAL' | string;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | string;
  notes?: string;
  propertyId?: number;
  agentId?: number;
  createdAt?: string;
  completedAt?: string;
}

export interface MaintenanceTicket {
  id: number;
  roomNumber: string;
  issueTitle?: string;
  issueDescription: string;
  category: string;
  priority: 'EMERGENCY' | 'HIGH' | 'MEDIUM' | 'NORMAL' | 'LOW' | string;
  costEstimate: number;
  estimatedCost?: number;
  technicianName?: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'RESOLVED' | 'REPORTED' | 'FIXING' | string;
  reportedDate?: string;
  propertyId?: number;
  agentId?: number;
}

export interface LedgerTransaction {
  id: number;
  type: 'INCOME' | 'EXPENSE';
  category: 'ROOM_RENT' | 'SERVICE' | 'UTILITY_BILL' | 'SALARY' | 'ELECTRIC_WATER_COST' | 'MAINTENANCE_COST' | 'SUPPLIES' | 'DEPOSIT';
  description: string;
  amount: number;
  date: string;
  paymentMethod: 'BANK_TRANSFER' | 'VNPAY' | 'MOMO' | 'CREDIT_CARD' | string;
}

export interface GuestProfile {
  id: number;
  fullName: string;
  phone: string;
  identityCard: string;
  licensePlate: string;
  address: string;
  nationality: string;
  stayDate: string; // YYYY-MM-DD
  roomNumber?: string;
  totalStays: number;
  totalSpend: number;
  tier: 'VIP' | 'REGULAR' | 'BLACKLIST';
  policeReported: boolean;
  email?: string;
  notes?: string;
}

export interface DynamicPriceRule {
  id: number;
  roomType?: string;
  roomTypeId?: number;
  weekdayPrice: number;
  weekendPrice: number;
  holidaySurchargePercent: number;
  vatInclusive?: boolean;
}

export interface PromotionVoucher {
  id: number;
  code: string;
  discountPercent: number;
  minBookingValue: number;
  maxDiscount: number;
  validFrom: string;
  validUntil: string;
  usageLimitType: 'LIMITED' | 'UNLIMITED';
  maxUsageCount?: number;
  usedCount: number;
  status: 'ACTIVE' | 'UPCOMING' | 'EXPIRED' | 'DEPLETED';
  scopeType: 'ALL_ROOMS' | 'SPECIFIC_ROOMS' | 'SPECIFIC_ROOM_TYPES';
  appliedTargetDisplay: string;
  appliedRoomNumbers?: string[];
  appliedRoomTypes?: string[];
}

export interface AgentDailyPerformance {
  date: string;
  dayName: string;
  roomRevenue: number;
  serviceRevenue: number;
  totalRevenue: number;
  occupiedRooms: number;
  occupancyRate: number;
  checkIns: number;
  checkOuts: number;
  barHeightPercent: number;
}

export interface AgentRoomPerformance {
  roomId?: number;
  roomNumber: string;
  propertyId: number;
  propertyName: string;
  roomType?: string;
  roomTypeId?: number;
  basePrice: number;
  nightsSold: number;
  revenue: number;
  occupancyPercent: number;
  rating: number;
  status: string;
}

export interface MarketplaceListing {
  id: number;
  propertyId?: number;
  roomId?: number;
  title?: string;
  roomNumber?: string;
  propertyName: string;
  propertyType: 'HOTEL' | 'HOMESTAY' | 'RENTAL_HOUSE' | 'RESTAURANT' | string;
  roomType?: string;
  roomTypeId?: number;
  imageUrl: string;
  galleryImages?: string;
  videoUrl?: string;
  amenities?: string;
  description?: string;
  areaSquareMeter?: number;
  maxOccupants?: number;
  directPrice?: number;
  otaPrice: number;
  discountPercent: number;
  finalOnlinePrice: number;
  isListedOnline: boolean;
  instantBooking: boolean;
  viewsCount: number;
  wishlistCount: number;
  totalBookingsCount: number;
  rating: number;
  reviewsCount: number;
  rankBadge: string;
  isFeaturedBoosted: boolean;
  boostMode?: 'NONE' | 'COMMISSION_BOOST' | 'PREPAID_PACKAGE' | string;
  boostExtraCommissionPercent?: number;
  boostPackageCode?: string;
  boostPackagePrice?: number;
  boostStartedAt?: string;
  boostExpiresAt?: string;
  commissionRatePercent: number;
  vatInclusive?: boolean;
  vatRate?: number;
  cancellationPolicy: 'FREE_24H' | 'FLEXIBLE' | 'NON_REFUNDABLE';
}

export interface Amenity {
  id: number;
  propertyId?: number;
  name: string;
  icon?: string;
  category?: string;
  isCustom?: boolean;
}

export type DataScope = 'ALL' | 'OWN_AGENT' | 'ASSIGNED_PROPERTIES';

export interface RBACRoleDefinition {
  code: string;
  name: string;
  category: 'PLATFORM' | 'AGENT';
  scope: DataScope;
  description: string;
  color: string;
  icon: string;
  permissions: string[];
}

export interface SettlementRecord {
  id: number;
  agentName: string;
  propertyName: string;
  period: string;
  totalGrossRevenue: number;
  platformCommissionRate: number;
  platformCommissionAmount: number;
  netPayoutAmount: number;
  bankAccount: string;
  bankName: string;
  status: 'PENDING_APPROVAL' | 'PAID' | 'REJECTED';
  requestDate: string;
  processedDate?: string;
}

export interface AuditLogRecord {
  id: number;
  timestamp: string;
  createdAt?: string;
  operator: string;
  role: string;
  action: string;
  resource: string;
  targetId: string;
  scope: DataScope;
  ipAddress: string;
  status: 'SUCCESS' | 'BLOCKED' | 'FAILED' | 'WARNING';
  details: string;
}

export interface AgentStaffMember {
  id: number;
  userUid?: string;
  fullName: string;
  username: string;
  email: string;
  phone: string;
  identityCard?: string;
  address?: string;
  propertyId?: number;
  role: string;
  assignedPropertyNames: string;
  status: 'ACTIVE' | 'INACTIVE';
  validFlag?: number;
  joinedDate: string;
}

export interface ActiveBillingReceipt {
  room: Room;
  bookingId?: number | null;
  bookingSource?: 'ONLINE_MARKETPLACE' | 'DIRECT_FRONT_DESK' | string;
  isOnlineBooking?: boolean;
  isRoomFullyPrepaid?: boolean;
  roomRemainingDue?: number;
  commissionVatAmount?: number;
  totalPlatformDebtEstimate?: number;
  customer: {
    fullName: string;
    identityCard: string;
    phone: string;
    email?: string;
    address?: string;
    licensePlate?: string;
  };
  stayDetails: {
    checkInDate: string;
    checkOutDate: string;
    nightsCount: number;
    roomPricePerNight: number;
    totalRoomCharge: number;
    discountAmount?: number;
    appliedVoucherCode?: string;
    nightlyBreakdown?: any[];
    vatInclusive?: boolean;
    vatRate?: number;
    vatAmount?: number;
    commissionRate?: number;
    commissionAmount?: number;
    hostNetEarning?: number;
  };
  servicesUsed: ServiceOrder[];
  totalServiceCharge: number;
  depositPaid: number;
  finalTotalDue: number;
  paymentMethod: 'BANK_TRANSFER' | 'VNPAY' | 'MOMO' | 'CREDIT_CARD' | string;
  paymentNote?: string;
}

export interface ModulePermissionConfig {
  code: string;
  name: string;
  icon: string;
  category: 'VẬN HÀNH' | 'KINH DOANH' | 'TÀI CHÍNH' | 'BÁO CÁO & KHÁCH HÀNG' | 'HỆ THỐNG';
  description: string;
}

export interface AgentRoleConfig {
  code: string;
  name: string;
  description: string;
  color: string;
  icon: string;
  dataScope?: 'ALL_PROPERTIES' | 'ASSIGNED_PROPERTY' | 'PERSONAL_RECORDS';
  isCustom?: boolean;
  allowedModules: string[];
  allowedActions?: string[];
}

export interface RoomType {
  id?: number;
  propertyId: number;
  name: string;
  code?: string;
  basePrice: number;
  amenities?: string;
  description?: string;
  imageUrl?: string;
  galleryImages?: string;
  videoUrl?: string;
  areaSquareMeter?: number;
  maxOccupants?: number;
  vatInclusive?: boolean;
  commissionRate?: number;
  vatRate?: number;
  createdAt?: string;
}

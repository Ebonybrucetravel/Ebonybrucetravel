'use client';
import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useLanguage } from '../context/LanguageContext';
import type { SearchResult, SearchParams, PassengerInfo, User, Booking } from '../lib/types';
import { userApi, ApiError, hotelApi } from '../lib/api';
import { formatPrice, currencySymbol } from '../lib/utils';
import toast from 'react-hot-toast';
import countries from 'i18n-iso-countries';
import enLocale from 'i18n-iso-countries/langs/en.json';

// ✅ Extended Booking type - adds missing price fields
type ExtendedBooking = Booking & {
  markupAmount?: number;
  serviceFee?: number;
  markupPercentage?: number;
  serviceFeePercentage?: number;
  taxes?: number;
  taxPercentage?: number;
  total?: number;
  breakdown?: string;
  [key: string]: any;
};

// Extended interface for Amadeus hotel data
interface ExtendedSearchResult extends SearchResult {
  final_amount?: string;
  original_amount?: string;
  final_price?: string;
  original_price?: string;
  base_price?: string;
  original_currency?: string;
  markup_percentage?: number;
  markup_amount?: string;
  service_fee?: string;
  service_fee_percentage?: number;
  conversion_fee?: string;
  conversion_fee_percentage?: number;
  taxes?: string;
  currency?: string;
  originalPriceAmount?: number;
  originalPriceCurrency?: string;
  calculatedBasePrice?: number;
  calculatedMarkup?: number;
  calculatedServiceFee?: number;
  calculatedTaxes?: number;
  calculatedTotal?: number;
  price_after_conversion?: string;
  priceObject?: { total?: string; amount?: string; currency?: string };
  realData?: {
    offerId?: string;
    finalPrice?: number;
    price?: number;
    currency?: string;
    [key: string]: any;
  };
  isDomestic?: boolean;
  isWakanow?: boolean;
  selectData?: string;
  terms_and_conditions?: {
    TermsAndConditions: string[];
    TermsAndConditionImportantNotice: string;
  } | null;
  bookingId?: string;
  offer_request_id?: string;
  offer_id?: string;
  connection_code?: string;
  token?: string;
  session_id?: string;
  booking_token?: string;
  totalAmount?: number;
  markupAmount?: number;
  serviceFee?: number;
  basePrice?: number;
  total_price?: string;
  TotalPrice?: string;
  totalFare?: string;
  GrandTotal?: string;
  grandTotal?: string;
  amount?: string;
  rawPrice?: number;
  productType?: string;
  breakdown?: string;
  markupPercentage?: number;
  serviceFeePercentage?: number;
  priceBreakdown?: {
    basePrice: number;
    markupAmount: number;
    markupPercentage: number;
    serviceFee: number;
    serviceFeePercentage: number;
    taxes: number;
    taxPercentage: number;
    totalAmount: number;
    currency: string;
    breakdown?: string;
  };
  // ✅ CAR RENTAL FIELDS
  vehicle?: {
    code: string;
    category: string;
    description: string;
    imageURL?: string;
    seats?: Array<{ count: number }>;
    baggages?: Array<{ count: number; size?: string }>;
  };
  serviceProvider?: {
    code: string;
    name: string;
    logoUrl?: string;
    termsUrl?: string;
  };
  cancellationRules?: Array<{
    ruleDescription: string;
    feeType?: string;
    feeValue?: string;
    metricType?: string;
    metricMin?: string;
    metricMax?: string;
  }>;
  distance?: { value: number; unit: string };
  start?: { dateTime: string; locationCode: string; address?: { countryCode?: string } };
  end?: { dateTime: string; locationCode: string; address?: { countryCode?: string } };
  methodsOfPaymentAccepted?: string[];
  supportedPaymentInstruments?: Array<{ vendorCode: string; description: string }>;
  extraServices?: Array<{
    code: string;
    description: string;
    quotation: { monetaryAmount: string; currencyCode: string };
    isBookable: boolean;
    includedInTotal: boolean;
  }>;
  conditionSummary?: Array<{
    descriptions?: Array<{ descriptionType: string; text: string }>;
  }>;
  transferType?: string;
  duration?: string;
  [key: string]: any;
}

interface ReviewTripProps {
  item: SearchResult | null;
  searchParams: SearchParams | null;
  onBack: () => void;
  isLoggedIn: boolean;
  user?: User | null;
  isGuest?: boolean;
  isCreating?: boolean;
  onProceedToPayment: (passengerInfo: PassengerInfo, voucherCode?: string, hbxMetadata?: any) => Promise<void>;
  onSignInRequired?: () => void;
  productType?: 'FLIGHT_INTERNATIONAL' | 'HOTEL' | 'CAR_RENTAL';
  createdBooking?: Booking | null;
}

countries.registerLocale(enLocale);

// ✅ Full ISO 3166-1 alpha-2 country list (~249 countries) — official English names
const COUNTRY_OPTIONS: Array<{ code: string; name: string }> = Object.entries(
  countries.getNames('en', { select: 'official' }),
)
  .map(([code, name]) => ({ code, name: name as string }))
  .sort((a, b) => a.name.localeCompare(b.name));

const COUNTRY_CODE_TO_NAME: Record<string, string> = Object.fromEntries(
  COUNTRY_OPTIONS.map(c => [c.code, c.name]),
);

// ==================== AIRPORT COUNTRY MAPPING ====================
const AIRPORT_COUNTRY_MAP: Record<string, string> = {
  'LOS': 'NG', 'ABV': 'NG', 'PHC': 'NG', 'KAN': 'NG', 'ENU': 'NG',
  'QOW': 'NG', 'BNI': 'NG', 'JOS': 'NG', 'KAD': 'NG', 'YOL': 'NG',
  'ILR': 'NG', 'MDI': 'NG', 'CBQ': 'NG', 'QRW': 'NG', 'SKO': 'NG',
  'JFK': 'US', 'LAX': 'US', 'ORD': 'US', 'DFW': 'US', 'DEN': 'US',
  'SFO': 'US', 'SEA': 'US', 'LAS': 'US', 'MCO': 'US', 'EWR': 'US',
  'MIA': 'US', 'BOS': 'US', 'ATL': 'US', 'IAH': 'US', 'PHX': 'US',
  'LGA': 'US', 'DCA': 'US', 'IAD': 'US', 'CLT': 'US', 'MSP': 'US',
  'DTW': 'US', 'FLL': 'US', 'TPA': 'US', 'SAN': 'US', 'PDX': 'US',
  'LHR': 'GB', 'LGW': 'GB', 'MAN': 'GB', 'EDI': 'GB', 'GLA': 'GB',
  'BHX': 'GB', 'BRS': 'GB', 'LTN': 'GB', 'STN': 'GB', 'LCY': 'GB',
  'NCL': 'GB', 'BFS': 'GB', 'ABZ': 'GB',
  'YYZ': 'CA', 'YVR': 'CA', 'YUL': 'CA', 'YYC': 'CA', 'YOW': 'CA',
  'YEG': 'CA', 'YHZ': 'CA', 'YWG': 'CA',
  'DXB': 'AE', 'AUH': 'AE', 'SHJ': 'AE',
  'DEL': 'IN', 'BOM': 'IN', 'BLR': 'IN', 'MAA': 'IN', 'CCU': 'IN',
  'HYD': 'IN', 'COK': 'IN', 'GOI': 'IN',
  'PEK': 'CN', 'PVG': 'CN', 'CAN': 'CN', 'SZX': 'CN', 'CTU': 'CN',
  'HND': 'JP', 'NRT': 'JP', 'KIX': 'JP', 'CTS': 'JP', 'FUK': 'JP',
  'SYD': 'AU', 'MEL': 'AU', 'BNE': 'AU', 'PER': 'AU', 'ADL': 'AU',
  'FRA': 'DE', 'MUC': 'DE', 'BER': 'DE', 'HAM': 'DE', 'CGN': 'DE',
  'DUS': 'DE', 'STR': 'DE',
  'CDG': 'FR', 'ORY': 'FR', 'NCE': 'FR', 'LYS': 'FR', 'MRS': 'FR',
  'JNB': 'ZA', 'CPT': 'ZA', 'DUR': 'ZA', 'PLZ': 'ZA',
  'NBO': 'KE', 'MBA': 'KE',
  'CAI': 'EG', 'HRG': 'EG', 'SSH': 'EG',
  'ACC': 'GH',
  'ADD': 'ET',
  'IST': 'TR', 'SAW': 'TR', 'ESB': 'TR',
  'SIN': 'SG',
  'KUL': 'MY', 'PEN': 'MY',
  'BKK': 'TH', 'HKT': 'TH', 'CNX': 'TH',
  'HAN': 'VN', 'SGN': 'VN', 'DAD': 'VN',
  'MNL': 'PH', 'CEB': 'PH',
  'GRU': 'BR', 'GIG': 'BR', 'BSB': 'BR',
  'MEX': 'MX', 'CUN': 'MX', 'GDL': 'MX',
  'MAD': 'ES', 'BCN': 'ES', 'AGP': 'ES',
  'FCO': 'IT', 'MXP': 'IT', 'VCE': 'IT',
  'AMS': 'NL',
  'ZRH': 'CH', 'GVA': 'CH',
  'BRU': 'BE',
  'VIE': 'AT',
  'ARN': 'SE',
  'OSL': 'NO',
  'CPH': 'DK',
  'DOH': 'QA',
  'MCT': 'OM',
  'BAH': 'BH',
  'KWI': 'KW',
  'JED': 'SA', 'RUH': 'SA', 'DMM': 'SA',
  'AMM': 'JO',
  'TLV': 'IL',
  'BEY': 'LB',
  'KHI': 'PK', 'LHE': 'PK', 'ISB': 'PK',
  'DAC': 'BD',
  'CMB': 'LK',
  'CGK': 'ID', 'DPS': 'ID',
  'ICN': 'KR', 'GMP': 'KR', 'PUS': 'KR',
  'AKL': 'NZ', 'WLG': 'NZ', 'CHC': 'NZ',
  'EZE': 'AR', 'AEP': 'AR',
  'SCL': 'CL',
  'BOG': 'CO',
  'PTY': 'PA',
  'DUB': 'IE', 'SNN': 'IE',
  'LIS': 'PT', 'OPO': 'PT',
  'ATH': 'GR', 'SKG': 'GR',
  'WAW': 'PL', 'KRK': 'PL',
  'PRG': 'CZ',
  'BUD': 'HU',
  'OTP': 'RO',
  'SOF': 'BG',
  'ZAG': 'HR',
  'CMN': 'MA', 'RAK': 'MA',
  'TUN': 'TN',
  'DSS': 'SN', 'DKR': 'SN',
  'ABJ': 'CI',
  'DLA': 'CM', 'NSI': 'CM',
  'LAD': 'AO',
  'HRE': 'ZW',
  'LUN': 'ZM',
  'GBE': 'BW',
  'MRU': 'MU',
  'SEZ': 'SC',
  'MLE': 'MV',
  'KTM': 'NP',
  'TAS': 'UZ',
  'ALA': 'KZ',
  'GYD': 'AZ',
  'TBS': 'GE',
  'EVN': 'AM',
  'BEG': 'RS',
  'HEL': 'FI',
};

const getCountryCodeFromAirport = (airportCode: string): string | null => {
  if (!airportCode) return null;
  const normalizedCode = airportCode.toUpperCase().trim();
  const match = normalizedCode.match(/\b([A-Z]{3})\b/);
  const code = match ? match[1] : normalizedCode.substring(0, 3);
  return AIRPORT_COUNTRY_MAP[code] || null;
};

const isDomesticFlight = (origin: string, destination: string): boolean => {
  if (!origin || !destination) return false;
  
  const originCountry = getCountryCodeFromAirport(origin);
  const destinationCountry = getCountryCodeFromAirport(destination);
  
  if (originCountry && destinationCountry) {
    return originCountry === destinationCountry;
  }
  
  const normalizedOrigin = origin?.toUpperCase().replace(/[^A-Z]/g, '').substring(0, 3);
  const normalizedDest = destination?.toUpperCase().replace(/[^A-Z]/g, '').substring(0, 3);
  
  return !!normalizedOrigin && !!normalizedDest && normalizedOrigin === normalizedDest;
};

const isNorthAmericanDestination = (item: ExtendedSearchResult, searchParams: SearchParams | null): boolean => {
  
  const destination = 
    item.destination || 
    item.arrivalAirport || 
    item.arrivalCity ||
    searchParams?.segments?.[0]?.to ||
    searchParams?.destination ||
    searchParams?.location ||
    '';
  
  // Extract 3-letter airport code
  const extractCode = (str: string | undefined): string => {
    if (!str) return '';
    // Try to match a 3-letter airport code
    const match = str.match(/\b([A-Z]{3})\b/);
    if (match) return match[1].toUpperCase();
    // If no match, take first 3 characters
    return str.substring(0, 3).toUpperCase();
  };
  
  const destinationCode = extractCode(destination);
  
  // ✅ North America airport codes (US, Canada, Mexico)
  const northAmericanAirports = [
    // USA - Major airports
    'JFK', 'EWR', 'LGA', 'LAX', 'SFO', 'ORD', 'DFW', 'ATL', 'IAH', 'MIA', 
    'BOS', 'SEA', 'DEN', 'PHX', 'DTW', 'MSP', 'CLT', 'PDX', 'SAN', 'LAS',
    'IAD', 'DCA', 'BWI', 'PHL', 'STL', 'MCI', 'IND', 'CMH', 'PIT', 'CLE',
    'MCO', 'TPA', 'FLL', 'PBI', 'RSW', 'JAX', 'BNA', 'MSY', 'SLC', 'ABQ',
    'OKC', 'TUL', 'SAT', 'AUS', 'ELP', 'HNL', 'OGG', 'ANC', 'FAI',
    // Canada
    'YYZ', 'YVR', 'YUL', 'YYC', 'YOW', 'YHZ', 'YEG', 'YQB', 'YWG', 'YXE',
    'YQR', 'YXY', 'YQT', 'YAM', 'YQY', 'YDF', 'YHZ',
    // Mexico
    'MEX', 'CUN', 'GDL', 'MTY', 'PVR', 'SJD', 'BJX', 'QRO', 'VER', 'CZM',
    'TIJ', 'HMO', 'CJS', 'LAP', 'VSA', 'MID', 'TRC', 'CUU', 'AGU', 'MZT'
  ];
  
  // ✅ Check if destination code is in North America
  const isNorthAmerica = northAmericanAirports.includes(destinationCode);
  
  // ✅ Debug logging
  console.log('🔍 North America detection:', {
    destination,
    destinationCode,
    isNorthAmerica,
    searchParams: searchParams?.segments,
  });
  
  return isNorthAmerica;
};

const ReviewTrip: React.FC<ReviewTripProps> = ({
  item,
  searchParams,
  onBack,
  isLoggedIn,
  user,
  isCreating,
  onProceedToPayment,
  onSignInRequired,
  productType: propProductType,
  createdBooking,
}) => {
  const { currency, convertPrice, formatPrice: formatPriceWithCurrency, isLoadingRates } = useLanguage();

  const extBooking = createdBooking as ExtendedBooking | null;

  console.log('🟡 ReviewTrip - Received item:', {
    id: item?.id,
    title: item?.title,
    type: item?.type,
    provider: (item as any)?.provider,
    isWakanow: (item as any)?.isWakanow,
  });

  const [fixedItem, setFixedItem] = useState<SearchResult | null>(null);
  
  useEffect(() => {
    if (!item) {
      setFixedItem(null);
      return;
    }
    
    const extItem = item as ExtendedSearchResult;
    
    console.log('🟡 ReviewTrip - Processing item:', {
      id: extItem.id,
      title: extItem.title,
      totalAmount: extItem.totalAmount,
      selectedRoomType: extItem.selectedRoomType,
      hasSelectedRoomData: !!extItem.selectedRoomData,
      final_amount: extItem.final_amount,
    });
    
    // ✅ ALWAYS use the item directly - it has the correct data from getItemForReview
    setFixedItem(item);
    
    // Log what we're using
    if (extItem.selectedRoomData || extItem.selectedRoomType) {
      console.log('🟡 ReviewTrip - Hotel with selected room detected:', {
        selectedRoomType: extItem.selectedRoomType,
        totalAmount: extItem.totalAmount,
        roomTypeName: extItem.roomTypeName,
      });
    }
    
    if (extItem.basePrice && extItem.totalAmount) {
      console.log('🟡 ReviewTrip - Item has direct price fields from backend:', {
        basePrice: extItem.basePrice,
        markupAmount: extItem.markupAmount,
        totalAmount: extItem.totalAmount,
      });
    }
  }, [item]);


  const actualItem = fixedItem || item;
  
  if (!actualItem) {
    return (
      <div className="bg-[#f8fbfe] min-h-screen py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-5xl font-black text-[#001f3f]">No item selected</h1>
          <button onClick={onBack} className="mt-8 px-6 py-3 bg-[#33a8da] text-white rounded-lg">
            Back to Selection
          </button>
        </div>
      </div>
    );
  }

  const extendedItem = actualItem as ExtendedSearchResult;
const rawType = (actualItem.type || searchParams?.type || 'flights').toLowerCase();

const itemProvider = ((actualItem as any)?.provider || '').toLowerCase();
const isActualHotelProvider =
  itemProvider === 'amadeus' ||
  itemProvider === 'hotelbeds' ||
  itemProvider === 'booking_com' ||
  itemProvider === 'booking.com';

const isAmadeusHotel =
  isActualHotelProvider &&
  (
    !!(actualItem as any)?.realData?.offerId ||
    !!(actualItem as any)?.hotelData?.offerId ||
    !!(actualItem as any)?.hotelId
  );

const isWakanowFlight = (actualItem as any)?.provider?.toUpperCase() === 'WAKANOW' ||
                        (actualItem as any)?.isWakanow === true ||
                        (actualItem as any)?.type?.toLowerCase().includes('wakanow') ||
                        !!(actualItem as any)?.selectData ||
                        !!(actualItem as any)?.offer_request_id ||
                        !!(actualItem as any)?.slices ||
                        !!(actualItem as any)?.airlineName ||
                        !!(actualItem as any)?.airlineCode;

// ✅ FIRST: Check if it's a car rental by looking for vehicle data
const hasVehicle = !!(actualItem as any)?.vehicle;
const hasServiceProvider = !!(actualItem as any)?.serviceProvider;
const isCarRental = rawType.includes('car') || 
                    rawType.includes('car-rentals') || 
                    hasVehicle ||
                    hasServiceProvider ||
                    (actualItem as any)?.type === 'car-rentals';

// ✅ SECOND: Check if it's a hotel - ONLY if it has hotel data AND is NOT a car
const hasHotelData = !!(actualItem as any)?.hotelData || 
                     !!(actualItem as any)?.offers?.length ||
                     !!(actualItem as any)?.realData?.offerId ||
                     rawType.includes('hotel');

// ✅ Set isHotel ONLY if it has hotel data and is NOT a car
let isHotel = hasHotelData && !isCarRental;

// ✅ Set isCar based on car detection
let isCar = isCarRental;

// ✅ Wakanow logic - but DON'T override car rentals
if (isWakanowFlight && !isAmadeusHotel) {
  // ✅ ONLY reset isHotel if it's NOT a car
  if (!isCarRental) {
    isHotel = false;
    isCar = false;
  }
}

const isFlight = isWakanowFlight || (!isHotel && !isCar);

console.log('🔍 ReviewTrip - Product type detection:', {
  rawType,
  isHotel,
  isCar,
  isFlight,
  isWakanowFlight,
  isAmadeusHotel,
  hasSelectData: !!(actualItem as any)?.selectData, 
  provider: (actualItem as any)?.provider,
  hasVehicle: !!(actualItem as any)?.vehicle,
  hasServiceProvider: !!(actualItem as any)?.serviceProvider,
  hasHotelData,
  isCarRental,
});


  const firstOffer = extendedItem?.realData?.offers?.[0];
  const isHBXHotel = isHotel && extendedItem.provider?.toLowerCase() === 'hotelbeds';

  const productType = propProductType || (
    isFlight ? 'FLIGHT_INTERNATIONAL' :
      isHotel ? 'HOTEL' :
        'CAR_RENTAL'
  );

  let offerCurrency = extBooking?.currency ||
  firstOffer?.price?.currency ||
  actualItem?.realData?.currency ||
  extendedItem?.currency ||
  currency.code ||
  'NGN';

  const splitName = (user?.name || extBooking?.passengerInfo?.firstName || '').trim().split(/\s+/);
  const defaultFirstName = extBooking?.passengerInfo?.firstName || splitName[0] || '';
  const defaultLastName = extBooking?.passengerInfo?.lastName || splitName.slice(1).join(' ') || '';

  const router = useRouter();

  const [isBooking, setIsBooking] = useState(false);
  const [firstName, setFirstName] = useState(defaultFirstName);
  const [middleName, setMiddleName] = useState('');
  const [lastName, setLastName] = useState(defaultLastName);
  const [email, setEmail] = useState(user?.email || extBooking?.passengerInfo?.email || '');
  const [phone, setPhone] = useState(user?.phone || extBooking?.passengerInfo?.phone || '');
  const [showPayment, setShowPayment] = useState(false);
  
  const [title, setTitle] = useState<'mr' | 'ms' | 'mrs' | 'miss' | 'dr' | ''>('');
  const [gender, setGender] = useState<'m' | 'f' | ''>('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [flightNumber, setFlightNumber] = useState('');
const [flightDate, setFlightDate] = useState('');
const [airlineCode, setAirlineCode] = useState('');
const [flightTime, setFlightTime] = useState('');
  const [voucherCode, setVoucherCode] = useState('');
  const [voucherApplied, setVoucherApplied] = useState<any | null>(null);
  const [isValidatingVoucher, setIsValidatingVoucher] = useState(false);
  const [voucherError, setVoucherError] = useState<string | null>(null);
  const [hbxQuote, setHbxQuote] = useState<any | null>(null);
  const [isQuoting, setIsQuoting] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [additionalPassengers, setAdditionalPassengers] = useState<PassengerInfo[]>([]);  
  useEffect(() => {
  console.log('🔍 ADDITIONAL PASSENGERS DOB:', additionalPassengers.map((p, i) => ({
    index: i,
    type: p.type,
    firstName: p.firstName,
    dateOfBirth: p.dateOfBirth || '(empty)',
    dateOfBirthFormat: p.dateOfBirth ? (p.dateOfBirth.match(/^\d{2}\/\d{2}\/\d{4}$/) ? 'MM/DD/YYYY' : 'OTHER') : 'NONE',
  })));
}, [additionalPassengers]);
const [agreedToPolicy, setAgreedToPolicy] = useState(false);
const [appliedPromo, setAppliedPromo] = useState<any | null>(null);  
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [displayedTerms, setDisplayedTerms] = useState<string[]>([]);
  const [passportNumber, setPassportNumber] = useState('');
  const [passportExpiry, setPassportExpiry] = useState('');
  const [passportIssuingAuthority, setPassportIssuingAuthority] = useState('');
  const [passportIssueCountry, setPassportIssueCountry] = useState('');
  const [duffelPassportNumber, setDuffelPassportNumber] = useState('');
const [duffelPassportExpiry, setDuffelPassportExpiry] = useState('');
const [duffelPassportIssuingCountry, setDuffelPassportIssuingCountry] = useState('NG');
  const [passportAddress, setPassportAddress] = useState('');
  const [passportCity, setPassportCity] = useState('');
  const [passportCountry, setPassportCountry] = useState('');
  const [passportCountryCode, setPassportCountryCode] = useState('');
  const [passportPostalCode, setPassportPostalCode] = useState('');
  const [defaultTravelerId, setDefaultTravelerId] = useState<string | null>(null);
  const [isPassportIncomplete, setIsPassportIncomplete] = useState(false);
  const [isCheckingPassport, setIsCheckingPassport] = useState(false);
  const [passportError, setPassportError] = useState<string | null>(null);

  const [carPriceBreakdown, setCarPriceBreakdown] = useState<{
  basePrice: number;
  markupAmount: number;
  serviceFee: number;
  totalDue: number;
  markupPercentage: number;
  serviceFeePercentage: number;
  combinedTaxes: number;
  combinedTaxPercentage: number;
} | null>(null);

const hasInitializedPassengersRef = useRef(false);
useEffect(() => {

  if (hasInitializedPassengersRef.current) {
    console.log('⏭️ Already initialized, skipping restore');
    return;
  }
  
  const stored = sessionStorage.getItem('additional_passengers');
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed) && parsed.length > 0) {
        // ✅ Check if we actually need additional passengers
        let adults = 1;
        let children = 0;
        let infants = 0;
        
        if (typeof searchParams?.passengers === 'object') {
          adults = searchParams.passengers.adults || 1;
          children = searchParams.passengers.children || 0;
          infants = searchParams.passengers.infants || 0;
        }
        
        const totalAdditional = (adults - 1) + children + infants;
        
        // ✅ Only restore if there are additional passengers needed
        if (totalAdditional > 0) {
          console.log('📦 Restored additional passengers from sessionStorage:', parsed.length);
          setAdditionalPassengers(parsed);
          hasInitializedPassengersRef.current = true;
        } else {
          // ✅ Clear sessionStorage if no additional passengers needed
          console.log('🗑️ Clearing stale additional_passengers from sessionStorage (no passengers needed)');
          sessionStorage.removeItem('additional_passengers');
        }
      }
    } catch (e) {
      console.error('Failed to restore passengers:', e);
    }
  }
}, [searchParams]);
  const isWakanow = (actualItem as any)?.provider?.toUpperCase() === 'WAKANOW' ||
                    (actualItem as any)?.type?.toLowerCase().includes('wakanow');

  const isDuffel = (actualItem as any)?.provider?.toUpperCase() === 'DUFFEL' ||
                   (actualItem as any)?.type?.toLowerCase().includes('duffel');
                 

  const [convertedPrices, setConvertedPrices] = useState({
    basePrice: 0,
    totalDue: 0,
    combinedTaxes: 0,
    serviceFee: 0,
    currency: currency.code,
  });
  const [isConverting, setIsConverting] = useState(false);

  const originCode = extendedItem.departureAirport || 
                     extendedItem.origin || 
                     searchParams?.segments?.[0]?.from ||
                     '';
                     
  const destinationCode = extendedItem.arrivalAirport || 
                          extendedItem.destination || 
                          searchParams?.segments?.[0]?.to ||
                          '';

  const isDomesticByAirport = originCode && destinationCode && isDomesticFlight(originCode, destinationCode);
  const isDomesticByProduct = (actualItem as any)?.productType === 'FLIGHT_DOMESTIC';
  const isDomesticFlightResult = isDomesticByAirport || isDomesticByProduct;
  const duffelRequiresPassport = 
    isDuffel && 
    isFlight && 
    !isDomesticFlightResult;



  const isNorthAmerica = isFlight && isWakanow && isNorthAmericanDestination(extendedItem, searchParams);
  const showPassportSection = isFlight && isWakanow && isNorthAmerica;
  const passportRequired = showPassportSection;
  const requiresPassport = isNorthAmerica;
  const isPassportMandatory = isNorthAmerica;
  const shouldSkipPassport = isFlight && !isWakanow && !isDuffel;
  const isPassportIncompleteForDuffel = false; 


  useEffect(() => {
    if (!extBooking && !hasInitializedPassengersRef.current) {
      let adults = 1;
      let children = 0;
      let infants = 0;
  
      // ✅ Check if passengers object exists and has explicit values
      if (typeof searchParams?.passengers === 'object') {
        adults = searchParams.passengers.adults || 1;
        children = searchParams.passengers.children || 0;
        infants = searchParams.passengers.infants || 0;
      } else if (typeof searchParams?.adults === 'number') {
        adults = searchParams.adults;
        children = searchParams.children || 0;
      } else if (typeof searchParams?.guests === 'number') {
        adults = searchParams.guests;
      }
  
      // ✅ LOG what's being passed
      console.log('🔍 Passenger counts from searchParams:', {
        adults,
        children,
        infants,
        searchParams,
      });
  
      const totalAdditional = (adults - 1) + children + infants;
      
      // ✅ Only create if there are ACTUAL additional passengers
      if (totalAdditional > 0) {
        // ✅ ACTUAL CODE TO CREATE ADDITIONAL PASSENGERS
        const initial: PassengerInfo[] = [];
        
        const isWakanowFlight = (actualItem as any)?.provider?.toUpperCase() === 'WAKANOW' ||
                                (actualItem as any)?.type?.toLowerCase().includes('wakanow');
        const isDomesticFlight = isDomesticByAirport || isDomesticByProduct;
        const needsPassport = (isWakanowFlight && !isDomesticFlight) || duffelRequiresPassport;
        
        console.log('👶 Creating additional passengers with needsPassport:', {
          needsPassport,
          isWakanowFlight,
          isDomesticFlight,
          adults,
          children,
          infants,
          totalAdditional,
        });
        
        // Add extra adults (beyond the first one)
        for (let i = 0; i < adults - 1; i++) {
          initial.push({ 
            firstName: '', lastName: '', email: '', phone: '', 
            type: 'adult', title: 'mr', gender: 'm', dateOfBirth: '',
            ...(needsPassport && {
              passportNumber: '',
              passportExpiry: '',
              passportIssuingAuthority: '',
              passportIssueCountry: '',
              address: '',
              city: '',
              country: '',
              countryCode: '',
              postalCode: '',
            })
          });
        }
        
        // Add children
        for (let i = 0; i < children; i++) {
          initial.push({ 
            firstName: '', lastName: '', email: '', phone: '', 
            type: 'child', title: 'miss', gender: 'f', dateOfBirth: '',
            ...(needsPassport && {
              passportNumber: '',
              passportExpiry: '',  
              passportIssuingAuthority: '',
              passportIssueCountry: '',
              address: '',
              city: '',
              country: '',
              countryCode: '',
              postalCode: '',
            })
          });
        }
        
        // Add infants
        for (let i = 0; i < infants; i++) {
          initial.push({ 
            firstName: '', lastName: '', email: '', phone: '', 
            type: 'infant', title: 'miss', gender: 'f', dateOfBirth: '',
            ...(needsPassport && {
              passportNumber: '',
              passportExpiry: '',
              passportIssuingAuthority: '',
              passportIssueCountry: '',
              address: '',
              city: '',
              country: '',
              countryCode: '',
              postalCode: '',
            })
          });
        }
        
        setAdditionalPassengers(initial);
        sessionStorage.setItem('additional_passengers', JSON.stringify(initial)); 
        hasInitializedPassengersRef.current = true;
        
        console.log('👶 Created additional passengers:', initial.length);
      } else {
        console.log('✅ No additional passengers needed');
        // ✅ Clear any existing additional passengers if search is for 1 adult only
        if (additionalPassengers.length > 0) {
          setAdditionalPassengers([]);
          sessionStorage.removeItem('additional_passengers');
        }
      }
    }
  }, [searchParams, extBooking, actualItem, extendedItem, isFlight, isDomesticByAirport, isDomesticByProduct]);

  useEffect(() => {
    if (isHBXHotel && extendedItem?.realData?.rateKey && !extBooking) {
      const performQuote = async () => {
        setIsQuoting(true);
        setQuoteError(null);
        try {
          const rateKey = extendedItem.realData!.rateKey!;
          const result = await hotelApi.quoteHotelHBX({ rateKey });
          if (result.success) {
            setHbxQuote(result);
          } else {
            setQuoteError('Failed to verify rate');
          }
        } catch (err: any) {
          setQuoteError(err.message || 'Error verifying rate');
        } finally {
          setIsQuoting(false);
        }
      };
      performQuote();
    }
  }, [isHBXHotel, extendedItem, extBooking]);

  useEffect(() => {
    if (user) {
      const parts = (user.name || '').trim().split(/\s+/);
      setFirstName(parts[0] || '');
      setLastName(parts.slice(1).join(' ') || '');
      setEmail(user.email || '');
      setPhone(user.phone || '');
      if (user.dateOfBirth) setDateOfBirth(user.dateOfBirth);
      if (user.gender) setGender(user.gender as 'm' | 'f');
      if ((user as any).title) {
        setTitle((user as any).title as 'mr' | 'ms' | 'mrs' | 'miss' | 'dr');
      }
    }
  }, [user]);

  useEffect(() => {
    console.log('🔍🔍🔍 PASSPORT STATE DEBUG:', {
      passportNumber: passportNumber || '(empty)',
      passportExpiry: passportExpiry || '(empty)',
      passportExpiryType: typeof passportExpiry,
      passportExpiryLength: passportExpiry?.length || 0,
      passportIssuingAuthority: passportIssuingAuthority || '(empty)',
    });
  }, [passportNumber, passportExpiry, passportIssuingAuthority]);

  // ✅ DUFFEL: Skip passport loading
  useEffect(() => {
    if (shouldSkipPassport || extBooking) return;
    
    if (!passportRequired || !isLoggedIn) return;
    
    const load = async () => {
      setIsCheckingPassport(true);
      try {
        const listRes = await userApi.listTravelers();
        const items: any[] = Array.isArray(listRes) ? listRes : ((listRes as any)?.data ?? []);
        const defaultTraveler = items.find((t: any) => t.isDefault) ?? items[0] ?? null;
        if (!defaultTraveler) { setIsPassportIncomplete(true); return; }

        setDefaultTravelerId(defaultTraveler.id);

        const batchRes = await userApi.getTravelersBatch([defaultTraveler.id]);
        const unmasked: any = Array.isArray(batchRes)
          ? batchRes[0]
          : ((batchRes as any)?.data?.[0] ?? (batchRes as any)?.[0] ?? null);

        if (unmasked) {
          setPassportNumber(unmasked.passportNumber ?? '');
          setPassportExpiry(
            unmasked.passportExpiry
              ? new Date(unmasked.passportExpiry).toISOString().split('T')[0]
              : ''
          );
          setPassportIssueCountry(unmasked.passportCountry ?? '');
          const incomplete =
            !unmasked.passportNumber ||
            !unmasked.passportExpiry ||
            !unmasked.passportCountry;
          setIsPassportIncomplete(incomplete);
        } else {
          setIsPassportIncomplete(true);
        }
      } catch {
        setIsPassportIncomplete(true);
      } finally {
        setIsCheckingPassport(false);
      }
    };
    load();
  }, [passportRequired, isLoggedIn, extBooking, shouldSkipPassport]);

  useEffect(() => {
    // 1. Wakanow / Hotelbeds
    if (extendedItem?.terms_and_conditions?.TermsAndConditions) {
      setDisplayedTerms(extendedItem.terms_and_conditions.TermsAndConditions);
      return;
    }
    if ((actualItem as any)?.terms_and_conditions?.TermsAndConditions) {
      setDisplayedTerms((actualItem as any).terms_and_conditions.TermsAndConditions);
      return;
    }
  
    // 2. Duffel — unwrap { success, data: [...] } or direct offer/order
    let src: any =
      (actualItem as any)?.order ||
      (actualItem as any)?.realData ||
      (actualItem as any)?._duffelData ||
      (actualItem as any)?.duffelData ||
      actualItem;
  
    // ✅ Unwrap API envelope: { success: true, data: [...] }
    if (src?.data && Array.isArray(src.data) && src.data.length > 0) {
      src = src.data[0];
    }
  
    const duffelTerms: string[] = [];
  
    // Airline Conditions of Carriage URL
    const carriageUrl =
      src?.owner?.conditions_of_carriage_url ||
      src?.slices?.[0]?.segments?.[0]?.marketing_carrier?.conditions_of_carriage_url ||
      src?.slices?.[0]?.segments?.[0]?.operating_carrier?.conditions_of_carriage_url;
  
    if (carriageUrl) {
      duffelTerms.push(`Airline Conditions of Carriage apply: ${carriageUrl}`);
    }
  
    // Airline name & fare brand
    const airlineName =
      src?.owner?.name ||
      src?.slices?.[0]?.segments?.[0]?.marketing_carrier?.name;
    const fareBrand = src?.slices?.[0]?.fare_brand_name;
  
    if (airlineName) {
      duffelTerms.push(
        `Operated by ${airlineName}${fareBrand ? ` — Fare: ${fareBrand}` : ''}.`
      );
    }
  
    // Refund policy
    const refund = src?.conditions?.refund_before_departure;
    if (refund) {
      duffelTerms.push(
        refund.allowed
          ? `Refund before departure allowed${
              refund.penalty_amount
                ? ` (penalty: ${refund.penalty_currency || ''} ${refund.penalty_amount})`
                : ''
            }.`
          : 'Refund before departure is not allowed.'
      );
    }
  
    // Change policy
    const change = src?.conditions?.change_before_departure;
    if (change) {
      duffelTerms.push(
        change.allowed
          ? `Changes before departure allowed${
              change.penalty_amount && change.penalty_amount !== '0'
                ? ` (penalty: ${change.penalty_currency || ''} ${change.penalty_amount})`
                : ''
            }.`
          : 'Changes before departure are not allowed.'
      );
    }
  
    // Slice-level perks (priority check-in, priority boarding, seat selection)
    const sliceCond = src?.slices?.[0]?.conditions;
    if (sliceCond) {
      if (sliceCond.priority_check_in) duffelTerms.push('Priority check-in included.');
      if (sliceCond.priority_boarding) duffelTerms.push('Priority boarding included.');
      if (sliceCond.advance_seat_selection)
        duffelTerms.push('Advance seat selection available.');
    }
  
    // Baggage allowance (from first segment passenger)
    const firstSegPassenger = src?.slices?.[0]?.segments?.[0]?.passengers?.[0];
    if (Array.isArray(firstSegPassenger?.baggages)) {
      firstSegPassenger.baggages.forEach((b: any) => {
        if (b?.type && b?.quantity) {
          duffelTerms.push(
            `${b.quantity} ${String(b.type).replace('_', ' ')} baggage included.`
          );
        }
      });
    }
  
    // Payment window
    const paymentDue =
      src?.payment_requirements?.payment_required_by ||
      src?.payment_status?.payment_required_by;
    if (paymentDue) {
      const due = new Date(paymentDue);
      if (!isNaN(due.getTime())) {
        duffelTerms.push(`Payment required by ${due.toLocaleString()}.`);
      }
    }
  
    // Seat disclosures (if a seat is selected)
    if (Array.isArray(firstSegPassenger?.seat?.disclosures)) {
      duffelTerms.push(...firstSegPassenger.seat.disclosures);
    }
  
    setDisplayedTerms(duffelTerms);
  }, [extendedItem, actualItem]);
  // ==================== PRICE CALCULATION ====================
  let basePrice = 0;
  let markupAmount = 0;
  let serviceFee = 0;
  let totalDue = 0;
  let markupPercentage = 10;
  let serviceFeePercentage = 5;
  let combinedTaxes = 0;
  let combinedTaxPercentage = 15;
  let breakdownDescription = '';

  // ✅ DUFFEL FLIGHT
  if (isDuffel) {
    console.log('💰 ReviewTrip - Duffel flight detected');
    
    if (extendedItem.totalAmount && extendedItem.totalAmount > 0) {
      totalDue = extendedItem.totalAmount;
      basePrice = extendedItem.basePrice || totalDue / 1.15;
      markupAmount = extendedItem.markupAmount || (totalDue * 0.10);
      serviceFee = extendedItem.serviceFee || (totalDue * 0.05);
      markupPercentage = extendedItem.markupPercentage || 10;
      serviceFeePercentage = extendedItem.serviceFeePercentage || 5;
      breakdownDescription = extendedItem.breakdown || `Total fare: ${extendedItem.currency || 'GBP'} ${totalDue.toFixed(2)}`;
      console.log('💰 ReviewTrip - Duffel: Using totalAmount', { totalDue });
    } else if (extendedItem.final_amount) {
      totalDue = parseFloat(extendedItem.final_amount);
      basePrice = extendedItem.basePrice || totalDue / 1.15;
      markupAmount = extendedItem.markupAmount || (totalDue * 0.10);
      serviceFee = extendedItem.serviceFee || (totalDue * 0.05);
      markupPercentage = extendedItem.markupPercentage || 10;
      serviceFeePercentage = extendedItem.serviceFeePercentage || 5;
      breakdownDescription = extendedItem.breakdown || `Total fare: ${extendedItem.currency || 'GBP'} ${totalDue.toFixed(2)}`;
      console.log('💰 ReviewTrip - Duffel: Using final_amount', { totalDue });
    } else if (extendedItem.final_price) {
      totalDue = parseFloat(extendedItem.final_price);
      basePrice = extendedItem.basePrice || totalDue / 1.15;
      markupAmount = extendedItem.markupAmount || (totalDue * 0.10);
      serviceFee = extendedItem.serviceFee || (totalDue * 0.05);
      markupPercentage = extendedItem.markupPercentage || 10;
      serviceFeePercentage = extendedItem.serviceFeePercentage || 5;
      breakdownDescription = extendedItem.breakdown || `Total fare: ${extendedItem.currency || 'GBP'} ${totalDue.toFixed(2)}`;
      console.log('💰 ReviewTrip - Duffel: Using final_price', { totalDue });
    } else if (extendedItem.price && typeof extendedItem.price === 'string') {
      const parsed = parseFloat(extendedItem.price.replace(/[^0-9.]/g, ''));
      if (parsed > 0) {
        totalDue = parsed;
        basePrice = extendedItem.basePrice || totalDue / 1.15;
        markupAmount = extendedItem.markupAmount || (totalDue * 0.10);
        serviceFee = extendedItem.serviceFee || (totalDue * 0.05);
        markupPercentage = extendedItem.markupPercentage || 10;
        serviceFeePercentage = extendedItem.serviceFeePercentage || 5;
        breakdownDescription = extendedItem.breakdown || `Total fare: ${extendedItem.currency || 'GBP'} ${totalDue.toFixed(2)}`;
        console.log('💰 ReviewTrip - Duffel: Using price string', { totalDue });
      }
    }
    
    if (totalDue === 0 && extendedItem.priceBreakdown) {
      const pb = extendedItem.priceBreakdown;
      totalDue = pb.totalAmount || 0;
      basePrice = pb.basePrice || 0;
      markupAmount = pb.markupAmount || 0;
      serviceFee = pb.serviceFee || 0;
      markupPercentage = pb.markupPercentage || 10;
      serviceFeePercentage = pb.serviceFeePercentage || 5;
      combinedTaxes = pb.taxes || 0;
      combinedTaxPercentage = pb.taxPercentage || 15;
      breakdownDescription = pb.breakdown || '';
      console.log('💰 ReviewTrip - Duffel: Using priceBreakdown', { totalDue, basePrice, markupAmount, serviceFee });
    }
    
    if (totalDue === 0 && extendedItem.calculatedTotal && extendedItem.calculatedTotal > 0) {
      totalDue = extendedItem.calculatedTotal;
      basePrice = extendedItem.calculatedBasePrice || totalDue / 1.15;
      markupAmount = extendedItem.calculatedMarkup || (totalDue * 0.10);
      serviceFee = extendedItem.calculatedServiceFee || (totalDue * 0.05);
      markupPercentage = extendedItem.markup_percentage || 10;
      serviceFeePercentage = extendedItem.service_fee_percentage || 5;
      breakdownDescription = `Total fare: ${extendedItem.currency || 'GBP'} ${totalDue.toFixed(2)}`;
      console.log('💰 ReviewTrip - Duffel: Using calculatedTotal', { totalDue });
    }
    
    if (extendedItem.currency) {
      offerCurrency = extendedItem.currency;
    } else if (extendedItem.priceBreakdown?.currency) {
      offerCurrency = extendedItem.priceBreakdown.currency;
    }
    
    combinedTaxes = markupAmount + serviceFee;
    combinedTaxPercentage = markupPercentage + serviceFeePercentage;
    
    console.log('💰 ReviewTrip - Duffel: Final prices', {
      basePrice,
      markupAmount,
      serviceFee,
      totalDue,
      combinedTaxes,
      combinedTaxPercentage,
      currency: offerCurrency,
      breakdown: breakdownDescription,
    });
  }
  // ✅ WAKANOW FLIGHTS
  else if (isWakanow) {
    console.log('💰 ReviewTrip - Wakanow flight detected', {
      hasWakanowData: !!extendedItem._wakanowData,
      hasPriceBreakdown: !!extendedItem._wakanowData?.priceBreakdown,
      itemBasePrice: extendedItem.basePrice,
      itemTotalAmount: extendedItem.totalAmount,
    });
    
    if (extendedItem._wakanowData?.priceBreakdown) {
      const pb = extendedItem._wakanowData.priceBreakdown;
      basePrice = pb.basePrice || 0;
      markupAmount = pb.markupAmount || 0;
      markupPercentage = pb.markupPercentage || 10;
      serviceFee = pb.serviceFee || 0;
      serviceFeePercentage = pb.serviceFeePercentage || 5;
      combinedTaxes = pb.taxes || 0;
      combinedTaxPercentage = pb.taxPercentage || 15;
      totalDue = pb.totalAmount || 0;
      breakdownDescription = pb.breakdown || '';
      offerCurrency = pb.currency || 'NGN';
      
      console.log('💰 ReviewTrip - Wakanow: Using _wakanowData.priceBreakdown:', {
        basePrice,
        markupAmount,
        serviceFee,
        combinedTaxes,
        totalDue,
      });
    } else if (extendedItem.priceBreakdown) {
      const pb = extendedItem.priceBreakdown;
      basePrice = pb.basePrice || 0;
      markupAmount = pb.markupAmount || 0;
      markupPercentage = pb.markupPercentage || 10;
      serviceFee = pb.serviceFee || 0;
      serviceFeePercentage = pb.serviceFeePercentage || 5;
      combinedTaxes = pb.taxes || 0;
      combinedTaxPercentage = pb.taxPercentage || 15;
      totalDue = pb.totalAmount || 0;
      breakdownDescription = pb.breakdown || '';
      offerCurrency = pb.currency || 'NGN';
      
      console.log('💰 ReviewTrip - Wakanow: Using priceBreakdown:', {
        basePrice,
        markupAmount,
        serviceFee,
        combinedTaxes,
        totalDue,
      });
    } else if (extendedItem.totalAmount && extendedItem.totalAmount > 0) {
      totalDue = extendedItem.totalAmount;
      markupPercentage = extendedItem.markupPercentage || 10;
      serviceFeePercentage = extendedItem.serviceFeePercentage || 5;
      combinedTaxPercentage = extendedItem.taxPercentage || 15;
      
      const totalFactor = 1 + (markupPercentage / 100) + (serviceFeePercentage / 100) + (combinedTaxPercentage / 100);
      basePrice = totalDue / totalFactor;
      markupAmount = (basePrice * markupPercentage) / 100;
      serviceFee = (basePrice * serviceFeePercentage) / 100;
      combinedTaxes = (basePrice * combinedTaxPercentage) / 100;
      offerCurrency = extendedItem.currency || 'NGN';
      
      console.log('💰 ReviewTrip - Wakanow: Calculated from totalAmount:', {
        totalDue,
        basePrice,
        markupAmount,
        serviceFee,
        combinedTaxes,
      });
    } else if (extendedItem.basePrice && extendedItem.basePrice > 0) {
      basePrice = extendedItem.basePrice;
      markupAmount = extendedItem.markupAmount || 0;
      markupPercentage = extendedItem.markupPercentage || 10;
      serviceFee = extendedItem.serviceFee || 0;
      serviceFeePercentage = extendedItem.serviceFeePercentage || 5;
      combinedTaxes = extendedItem.taxes ? parseFloat(extendedItem.taxes as any) : 0;
      combinedTaxPercentage = extendedItem.taxPercentage || 15;
      totalDue = extendedItem.totalAmount || 0;
      breakdownDescription = extendedItem.breakdown || '';
      offerCurrency = extendedItem.currency || 'NGN';
      
      console.log('💰 ReviewTrip - Wakanow: Using direct fields:', {
        basePrice,
        markupAmount,
        serviceFee,
        combinedTaxes,
        totalDue,
      });
    }
  }
// ✅ HOTELS AND CARS - FIXED FOR CARS (WITHOUT priceBreakdown OVERRIDE)
else if (isHotel || isCar) {
  console.log('💰 ReviewTrip - Hotel/Car detected');
  
  const effectiveItem = (item as ExtendedSearchResult) || extendedItem;
  
  console.log('💰 Effective item for hotel/car:', {
    totalAmount: effectiveItem?.totalAmount,
    originalPriceAmount: effectiveItem?.originalPriceAmount,
    final_amount: effectiveItem?.final_amount,
    final_price: effectiveItem?.final_price,
    selectedRoomData: effectiveItem?.selectedRoomData?.type,
    selectedRoomType: effectiveItem?.selectedRoomType,
    roomTypeName: effectiveItem?.roomTypeName,
    sourceTotalAmount: effectiveItem?.totalAmount,
    isCar: isCar,
  });
  
  if (extBooking && extBooking.id && extBooking.totalAmount > 0) {
    basePrice = extBooking.basePrice || 0;
    markupAmount = extBooking.markupAmount || 0;
    serviceFee = extBooking.serviceFee || 0;
    totalDue = extBooking.totalAmount || 0;
    markupPercentage = extBooking.markupPercentage || 10;
    serviceFeePercentage = extBooking.serviceFeePercentage || 5;
    combinedTaxes = extBooking.taxes || markupAmount + serviceFee || 0;
    combinedTaxPercentage = extBooking.taxPercentage || markupPercentage + serviceFeePercentage;
    breakdownDescription = extBooking.breakdown || '';
    console.log('💰 ReviewTrip - Using booking data:', { totalDue, basePrice });

    if (isCar && !carPriceBreakdown) {
      setCarPriceBreakdown({
        basePrice: basePrice,
        markupAmount: markupAmount,
        serviceFee: serviceFee,
        totalDue: totalDue,
        markupPercentage: markupPercentage,
        serviceFeePercentage: serviceFeePercentage,
        combinedTaxes: combinedTaxes,
        combinedTaxPercentage: combinedTaxPercentage,
      });
      console.log('💰 Stored car breakdown from extBooking:', {
        basePrice,
        markupAmount,
        serviceFee,
        totalDue,
        combinedTaxes,
      });
    }
  } else {
    let priceValue = 0;
    
    // ✅ PRIORITY 1: Use totalAmount from effectiveItem (most reliable)
    if (effectiveItem?.totalAmount && effectiveItem.totalAmount > 0) {
      priceValue = effectiveItem.totalAmount;
      console.log('💰 ReviewTrip - Using totalAmount from effectiveItem:', priceValue);
    }
    // ✅ PRIORITY 2: Use originalPriceAmount
    else if (effectiveItem?.originalPriceAmount && effectiveItem.originalPriceAmount > 0) {
      priceValue = effectiveItem.originalPriceAmount;
      console.log('💰 ReviewTrip - Using originalPriceAmount:', priceValue);
    }
    // ✅ PRIORITY 3: Use final_amount
    else if (effectiveItem?.final_amount) {
      priceValue = parseFloat(effectiveItem.final_amount);
      console.log('💰 ReviewTrip - Using final_amount:', priceValue);
    }
    // ✅ PRIORITY 4: Use final_price
    else if (effectiveItem?.final_price) {
      priceValue = typeof effectiveItem.final_price === 'string' 
        ? parseFloat(effectiveItem.final_price) 
        : effectiveItem.final_price;
      console.log('💰 ReviewTrip - Using final_price:', priceValue);
    }
    // ✅ PRIORITY 5: Use price string
    else if (effectiveItem?.price) {
      priceValue = typeof effectiveItem.price === 'string' 
        ? parseFloat(effectiveItem.price.replace(/[^0-9.]/g, '')) 
        : effectiveItem.price;
      console.log('💰 ReviewTrip - Using price:', priceValue);
    }
    
    // ✅ Get markup and service fee percentages from item
    const markupPercent = effectiveItem?.markup_percentage || effectiveItem?.markupPercentage || 10;
    const serviceFeePercent = effectiveItem?.service_fee_percentage || effectiveItem?.serviceFeePercentage || 5;
    const taxPercent = effectiveItem?.taxPercentage || 15;
    
    // ✅ Set the percentages
    markupPercentage = markupPercent;
    serviceFeePercentage = serviceFeePercent;
    combinedTaxPercentage = taxPercent;
    
    // ✅ Calculate base price from total
    const totalFactor = 1 + (markupPercentage / 100) + (serviceFeePercentage / 100) + (combinedTaxPercentage / 100);
    basePrice = priceValue / totalFactor;
    markupAmount = (basePrice * markupPercentage) / 100;
    serviceFee = (basePrice * serviceFeePercentage) / 100;
    combinedTaxes = (basePrice * combinedTaxPercentage) / 100;
    
    // ✅ CRITICAL FIX: totalDue MUST be the sum of all components
    totalDue = basePrice + markupAmount + serviceFee + combinedTaxes;
    
    // ✅ Get currency from the effective item
    if (effectiveItem?.currency) {
      offerCurrency = effectiveItem.currency;
    } else if (effectiveItem?.originalPriceCurrency) {
      offerCurrency = effectiveItem.originalPriceCurrency;
    } else if (effectiveItem?.selectedCurrency) {
      offerCurrency = effectiveItem.selectedCurrency;
    }
  
    
    console.log('💰 ReviewTrip - Final car/hotel price (WITHOUT priceBreakdown override):', { 
      basePrice, 
      markupAmount, 
      markupPercentage, 
      serviceFee, 
      serviceFeePercentage,
      combinedTaxes,
      combinedTaxPercentage,
      totalDue,  // ✅ Now correctly calculated as the sum
      currency: offerCurrency,
      isCar,
    });
    
    // ✅ Store car breakdown for later use
    if (isCar && !carPriceBreakdown) {
      setCarPriceBreakdown({
        basePrice,
        markupAmount,
        serviceFee,
        totalDue,  // ✅ Now correctly set to the sum
        markupPercentage,
        serviceFeePercentage,
        combinedTaxes,
        combinedTaxPercentage,
      });
    }
  }
}

useEffect(() => {
  if (isCar && extBooking && extBooking.totalAmount > 0 && !carPriceBreakdown) {
    console.log('💰 Setting carPriceBreakdown from extBooking in useEffect:', {
      basePrice: extBooking.basePrice,
      markupAmount: extBooking.markupAmount,
      serviceFee: extBooking.serviceFee,
      totalAmount: extBooking.totalAmount,
      taxes: extBooking.taxes,
    });
    
    setCarPriceBreakdown({
      basePrice: extBooking.basePrice || 0,
      markupAmount: extBooking.markupAmount || 0,
      serviceFee: extBooking.serviceFee || 0,
      totalDue: extBooking.totalAmount || 0,
      markupPercentage: extBooking.markupPercentage || 10,
      serviceFeePercentage: extBooking.serviceFeePercentage || 5,
      combinedTaxes: extBooking.taxes || (extBooking.markupAmount || 0) + (extBooking.serviceFee || 0) || 0,
      combinedTaxPercentage: extBooking.taxPercentage || 15,
    });
  }
}, [isCar, extBooking, carPriceBreakdown]);

useEffect(() => {
  if (isCar && extBooking && extBooking.totalAmount > 0) {
    const correctTotal = extBooking.totalAmount;
    const correctBase = extBooking.basePrice || 0;
    const correctMarkup = extBooking.markupAmount || 0;
    const correctService = extBooking.serviceFee || 0;
    const correctTaxes = extBooking.taxes || 0;
    
    console.log('🔄 FORCE SYNC - Setting carPriceBreakdown from extBooking:', {
      totalAmount: correctTotal,
      basePrice: correctBase,
      markupAmount: correctMarkup,
      serviceFee: correctService,
      taxes: correctTaxes,
    });

 
    
    setCarPriceBreakdown({
      basePrice: correctBase,
      markupAmount: correctMarkup,
      serviceFee: correctService,
      totalDue: correctTotal,
      markupPercentage: extBooking.markupPercentage || 10,
      serviceFeePercentage: extBooking.serviceFeePercentage || 5,
      combinedTaxes: correctTaxes,
      combinedTaxPercentage: extBooking.taxPercentage || 15,
    });
  }
}, [isCar, extBooking]);

useEffect(() => {
  if (isCar && extBooking && extBooking.totalAmount > 0) {
    console.log('🔄 Force refreshing car prices from extBooking');
  }
}, [isCar, extBooking]);


// ✅ Price conversion effect - FIXED FOR CARS
useEffect(() => {
  const convertPrices = async () => {
    const userCurrency = currency.code;
    const originalCurrency = offerCurrency || 'GBP';
    
    console.log('💰 Converting prices:', {
      isCar,
      carPriceBreakdown,
      totalDue,
      basePrice,
      serviceFee,
      markupAmount,
      combinedTaxes,
      originalCurrency,
      userCurrency,
    });
    
    // ✅ For cars: Use the stored breakdown
    if (isCar && carPriceBreakdown) {
      const { basePrice: bp, serviceFee: sf, combinedTaxes: ct, totalDue: td } = carPriceBreakdown;
      
      // If no price or same currency
      if (td <= 0) {
        setConvertedPrices({
          basePrice: 0,
          totalDue: 0,
          combinedTaxes: 0,
          serviceFee: 0,
          currency: userCurrency,
        });
        return;
      }
      
      // ✅ If same currency, use the values directly
      if (userCurrency === originalCurrency) {
        setConvertedPrices({
          basePrice: bp,
          totalDue: td,
          combinedTaxes: ct,
          serviceFee: sf,
          currency: userCurrency,
        });
        return;
      }
      
      setIsConverting(true);
      try {
        console.log('💰 Converting car prices from', originalCurrency, 'to', userCurrency);
        
        const [convertedBase, convertedService, convertedTaxes, convertedTotal] = await Promise.all([
          convertPrice(bp, originalCurrency),
          convertPrice(sf, originalCurrency),
          convertPrice(ct, originalCurrency),
          convertPrice(td, originalCurrency),
        ]);
        
        setConvertedPrices({
          basePrice: convertedBase || bp,
          totalDue: convertedTotal || td,
          combinedTaxes: convertedTaxes || ct,
          serviceFee: convertedService || sf,
          currency: userCurrency,
        });
        
        console.log('✅ Car prices converted to', userCurrency);
      } catch (error) {
        console.error('Failed to convert car prices:', error);
        setConvertedPrices({
          basePrice: bp,
          totalDue: td,
          combinedTaxes: ct,
          serviceFee: sf,
          currency: originalCurrency,
        });
      } finally {
        setIsConverting(false);
      }
      return;
    }
    
    // ✅ For flights and hotels
    if (totalDue <= 0) return;
    
    if (userCurrency === originalCurrency) {
      setConvertedPrices({
        basePrice: basePrice,
        totalDue: totalDue,
        combinedTaxes: combinedTaxes,
        serviceFee: serviceFee,
        currency: userCurrency,
      });
      return;
    }
    
    setIsConverting(true);
    try {
      console.log('💰 Converting prices from', originalCurrency, 'to', userCurrency);
      
      const [convertedBase, convertedTotal, convertedTaxes, convertedService] = await Promise.all([
        convertPrice(basePrice, originalCurrency),
        convertPrice(totalDue, originalCurrency),
        convertPrice(combinedTaxes, originalCurrency),
        convertPrice(serviceFee, originalCurrency),
      ]);
      
      setConvertedPrices({
        basePrice: convertedBase || basePrice,
        totalDue: convertedTotal || totalDue,
        combinedTaxes: convertedTaxes || combinedTaxes,
        serviceFee: convertedService || serviceFee,
        currency: userCurrency,
      });
      
      console.log('✅ Prices converted to', userCurrency);
    } catch (error) {
      console.error('Failed to convert prices:', error);
      setConvertedPrices({
        basePrice: basePrice,
        totalDue: totalDue,
        combinedTaxes: combinedTaxes,
        serviceFee: serviceFee,
        currency: originalCurrency,
      });
    } finally {
      setIsConverting(false);
    }
  };
  
  convertPrices();
  // ✅ Add extBooking to dependencies to re-run when booking changes
}, [basePrice, totalDue, combinedTaxes, serviceFee, offerCurrency, currency.code, isCar, carPriceBreakdown, extBooking]);

useEffect(() => {
  console.log('🔍 ADDITIONAL PASSENGERS STATE:', additionalPassengers.map((p, i) => ({
    index: i,
    type: p.type,
    firstName: p.firstName,
    passportNumber: p.passportNumber,
    passportExpiry: p.passportExpiry || '(empty)',
    passportIssuingAuthority: p.passportIssuingAuthority,
  })));
}, [additionalPassengers]);

  const displayCurrency = convertedPrices.currency || currency.code || 'GBP';
  const displayBasePrice = formatPrice(convertedPrices.basePrice, displayCurrency);
  const displayCombinedTaxes = formatPrice(convertedPrices.combinedTaxes, displayCurrency);
  const displayTotalDue = formatPrice(convertedPrices.totalDue, displayCurrency);
  const displayServiceFee = formatPrice(convertedPrices.serviceFee, displayCurrency);
  const formattedDiscountedTotal = appliedPromo?.discountAmount 
    ? formatPrice(appliedPromo.discountAmount, offerCurrency) 
    : '';

  const productTypeForVoucher = (() => {
    if (isHotel) return 'HOTEL';
    if (isCar) return 'CAR_RENTAL';
    return 'FLIGHT_INTERNATIONAL';
  })();

  const handleApplyVoucher = async () => {
    const code = voucherCode.trim();
    if (!code) {
      setVoucherError('Enter a voucher code');
      return;
    }
    setVoucherError(null);
    setIsValidatingVoucher(true);
    try {
      const result = await userApi.validateVoucher({
        voucherCode: code,
        productType: productTypeForVoucher,
        bookingAmount: basePrice,
        currency: offerCurrency,
      });
      if (!result.valid) {
        setVoucherApplied(null);
        setAppliedPromo(null);
        setVoucherError(result.message || 'Voucher is not valid for this booking');
      } else {
        setVoucherApplied(result);
        setAppliedPromo(result);
      }
    } catch (error: any) {
      console.error('Failed to validate voucher:', error);
      const msg = error instanceof ApiError ? error.message : (error?.message || 'Failed to validate voucher');
      setVoucherError(msg);
      setVoucherApplied(null);
      setAppliedPromo(null);
    } finally {
      setIsValidatingVoucher(false);
    }
  };

  // ✅ DUFFEL: Skip passport validation
  const validatePassport = (): boolean => {
    if (shouldSkipPassport) return true;
    if (!requiresPassport) return true;
    
    setPassportError(null);
    
    const passportRegex = /^[A-Za-z][0-9]{7,8}$|^[A-Za-z0-9]{6,9}$/;
    if (!passportNumber) {
      setPassportError('Passport number is required for North America travel');
      return false;
    }
    if (!passportRegex.test(passportNumber)) {
      setPassportError('Please enter a valid passport number (e.g., A12345678)');
      return false;
    }
    
    if (!passportExpiry) {
      setPassportError('Passport expiry date is required');
      return false;
    }
    
    const expiryDate = new Date(passportExpiry);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    let travelDate = new Date();
    if (searchParams?.segments?.[0]?.date) {
      travelDate = new Date(searchParams.segments[0].date);
    } else if (searchParams?.departureDate) {
      travelDate = new Date(searchParams.departureDate);
    }
    
    const sixMonthsFromTravel = new Date(travelDate);
    sixMonthsFromTravel.setMonth(sixMonthsFromTravel.getMonth() + 6);
    
    if (expiryDate < today) {
      setPassportError('Your passport has expired. Please renew your passport.');
      return false;
    }
    if (expiryDate < sixMonthsFromTravel) {
      setPassportError('Your passport must be valid for at least 6 months from your travel date');
      return false;
    }
    
    if (!passportIssuingAuthority) {
      setPassportError('Passport issuing authority/country is required');
      return false;
    }
    
    return true;
  };

  const validateAllPassengers = (): boolean => {
    const skipPassportValidation = shouldSkipPassport;
    const isInternationalWakanow = isWakanow && !isDomesticFlightResult && isFlight;
    
    // Get booking date (today)
    const bookingDate = new Date();
    const bookingDateStr = bookingDate.toISOString().split('T')[0];
    
    // Get return date
    let returnDateStr = '';
    if (searchParams?.segments && searchParams.segments.length > 1) {
      returnDateStr = searchParams.segments[1].date || '';
    } else if (searchParams?.returnDate) {
      returnDateStr = searchParams.returnDate;
    }
    const travelDateStr = returnDateStr || searchParams?.segments?.[0]?.date || bookingDateStr;
    
    for (let i = 0; i < additionalPassengers.length; i++) {
      const p = additionalPassengers[i];
      const passengerType = p.type || 'adult';
      const label = `${passengerType.toUpperCase()} #${i + 1}`;
      
      // ✅ Validate name fields
      if (!p.firstName || !p.firstName.trim()) {
        alert(`${label}: First name is required.`);
        return false;
      }
      if (!p.lastName || !p.lastName.trim()) {
        alert(`${label}: Last name is required.`);
        return false;
      }
  
      if (isFlight) {
        // ✅ Validate flight-specific fields
        if (!p.title) {
          alert(`${label}: Title is required.`);
          return false;
        }
        if (!p.gender) {
          alert(`${label}: Gender is required.`);
          return false;
        }
        
        // ✅ Date of Birth is required for all passengers
        if (!p.dateOfBirth || !p.dateOfBirth.trim()) {
          alert(`${label}: Date of Birth is required.`);
          return false;
        }
        
        const dateRegex = /^\d{1,2}\/\d{1,2}\/\d{4}$/;
if (!dateRegex.test(p.dateOfBirth)) {
  alert(`${label}: Date of birth must be in MM/DD/YYYY format.`);
  return false;
}
        
const dob = new Date(p.dateOfBirth);
if (isNaN(dob.getTime())) {
  alert(`${label}: Please enter a valid date of birth.`);
  return false;
}
        
        // Calculate age on booking date
        let ageOnBooking = new Date(bookingDateStr).getFullYear() - dob.getFullYear();
        const monthDiffBooking = new Date(bookingDateStr).getMonth() - dob.getMonth();
        if (monthDiffBooking < 0 || (monthDiffBooking === 0 && new Date(bookingDateStr).getDate() < dob.getDate())) {
          ageOnBooking--;
        }
        
        // Calculate age on travel date
        let ageOnTravel = new Date(travelDateStr).getFullYear() - dob.getFullYear();
        const monthDiffTravel = new Date(travelDateStr).getMonth() - dob.getMonth();
        if (monthDiffTravel < 0 || (monthDiffTravel === 0 && new Date(travelDateStr).getDate() < dob.getDate())) {
          ageOnTravel--;
        }
        
        // ✅ ADULT: Must be 12 or above on travel return date
        if (passengerType === 'adult') {
          if (ageOnTravel < 12) {
            alert(`${label}: Adult passenger must be at least 12 years old on the travel date. Current age: ${ageOnTravel} years.`);
            return false;
          }
        }
        
        // ✅ CHILD: Must be between 2 and 12 on travel return date
        if (passengerType === 'child') {
          if (ageOnTravel < 2 || ageOnTravel > 12) {
            alert(`${label}: Child passenger must be between 2 and 12 years old on the travel date. Current age: ${ageOnTravel} years.`);
            return false;
          }
        }
        
      // ✅ INFANT: Must be less than 2 on booking date AND on return travel date
if (passengerType === 'infant') {
  // ✅ Check age on booking date
  if (ageOnBooking >= 2) {
    alert(`${label}: Infant passenger must be less than 2 years old on the booking date. Current age: ${ageOnBooking} years.`);
    return false;
  }
  
  // ✅ Check age on return travel date (for return/multi-city flights)
  const isReturnOrMultiCity = 
    (searchParams?.segments && searchParams.segments.length > 1) || 
    !!searchParams?.returnDate;
  
  if (isReturnOrMultiCity && ageOnTravel >= 2) {
    const returnDateDisplay = returnDateStr 
      ? new Date(returnDateStr).toLocaleDateString('en-US', { 
          weekday: 'long', 
          year: 'numeric', 
          month: 'long', 
          day: 'numeric' 
        })
      : 'the return travel date';
    
    alert(
      `${label}: Infant passenger will be ${ageOnTravel} years old on ${returnDateDisplay}. ` +
      `Infants must be less than 2 years old for the entire duration of travel, including the return flight. ` +
      `Please book this passenger as a CHILD instead, or adjust the travel dates.`
    );
    return false;
  }
}
        
       // ✅ PASSPORT VALIDATION - FOR ALL PASSENGERS ON INTERNATIONAL FLIGHTS
const isAdult = passengerType === 'adult';
const isInfant = passengerType === 'infant';
const isChild = passengerType === 'child';

if (!skipPassportValidation && isInternationalWakanow) {
  if (isAdult || isInfant || isChild) {
    // ✅ Get DOM values for ALL passport fields
    const numberInput = document.querySelector(`#passenger-${i}-number`) as HTMLInputElement;
    const expiryInput = document.querySelector(`#passenger-${i}-expiry`) as HTMLInputElement;
    const issuingInput = document.querySelector(`#passenger-${i}-issuing`) as HTMLInputElement;
    
    const actualNumber = numberInput?.value || p.passportNumber;
    const actualExpiry = expiryInput?.value || p.passportExpiry;
    const actualIssuing = issuingInput?.value || p.passportIssuingAuthority;
    
    console.log(`🔍 Passenger ${i + 1} (${passengerType}) - Passport State:`, {
      number: actualNumber || '(empty)',
      expiry: actualExpiry || '(empty)',
      issuing: actualIssuing || '(empty)',
    });
    
    // ✅ Validate Passport Number
    if (!actualNumber || !actualNumber.trim()) {
      alert(`${label}: Passport number is required for international flights to North America.`);
      return false;
    }
    
   // ✅ Validate Passport Expiry - Check BOTH state AND DOM
const hasExpiry = p.passportExpiry && p.passportExpiry.trim();
const hasDomExpiry = actualExpiry && actualExpiry.trim();

console.log(`🔍 Passenger ${i + 1} (${passengerType}) - Expiry Check:`, {
  stateExpiry: p.passportExpiry || '(empty)',
  domExpiry: actualExpiry || '(empty)',
  hasExpiry,
  hasDomExpiry,
  // Check if the date is actually valid
  isValidDate: p.passportExpiry ? !isNaN(new Date(p.passportExpiry).getTime()) : false,
});

// ✅ If the date is in state but invalid, try to fix it
if (p.passportExpiry && isNaN(new Date(p.passportExpiry).getTime())) {
  console.warn(`⚠️ Passenger ${i + 1} has invalid expiry date:`, p.passportExpiry);
  alert(`${label}: Please enter a valid passport expiry date.`);
  return false;
}

if (!hasExpiry && !hasDomExpiry) {
  alert(`${label}: Passport expiry date is required for international flights to North America.`);
  return false;
}

    
    // ✅ Sync DOM values to state if needed
    if (!p.passportNumber && actualNumber) {
      const updated = [...additionalPassengers];
      updated[i] = { ...updated[i], passportNumber: actualNumber };
      setAdditionalPassengers(updated);
      sessionStorage.setItem('additional_passengers', JSON.stringify(updated));
    }
    if (!p.passportExpiry && actualExpiry) {
      console.log(`🔄 Syncing passenger ${i + 1} expiry from DOM to state:`, actualExpiry);
      const updated = [...additionalPassengers];
      updated[i] = { ...updated[i], passportExpiry: actualExpiry };
      setAdditionalPassengers(updated);
    }
    if (!p.passportIssuingAuthority && actualIssuing) {
      const updated = [...additionalPassengers];
      updated[i] = { ...updated[i], passportIssuingAuthority: actualIssuing };
      setAdditionalPassengers(updated);
    }
    
    // ✅ Validate Passport Issuing Authority
    if (!actualIssuing || !actualIssuing.trim()) {
      alert(`${label}: Passport issuing authority is required for international flights to North America.`);
      return false;
    }
  }
}
      }
    }
    return true;
  };

// ==================== HANDLE COMPLETE BOOKING ====================
const handleCompleteBooking = async () => {
  console.log('🔍🔍🔍 CRITICAL DEBUG - Passport State Values:', {
    passportNumber: passportNumber || '(empty)',
    passportExpiry: passportExpiry || '(empty)',
    passportIssuingAuthority: passportIssuingAuthority || '(empty)',
    passportIssueCountry: passportIssueCountry || '(empty)',
    isWakanowFlight: (actualItem as any)?.provider?.toUpperCase() === 'WAKANOW',
    isNorthAmerica: isNorthAmericanDestination(extendedItem, searchParams),
    isDomestic: isDomesticByAirport || isDomesticByProduct,
  });

  if (isBooking || isCreating) return;

  // Validate basic fields
  if (!firstName || !firstName.trim()) {
    alert('First name is required.');
    return;
  }
  if (!lastName || !lastName.trim()) {
    alert('Last name is required.');
    return;
  }
  if (!email || !email.trim()) {
    alert('Email is required.');
    return;
  }
  if (!phone || !phone.trim()) {
    alert('Phone number is required.');
    return;
  }

  if (isCar && !agreedToPolicy) {
    alert('Please agree to the Rental Terms & Conditions and Cancellation Policy to continue.');
    return;
  }

  // ✅ FLIGHT VALIDATION
  if (isFlight) {
    console.log('🔍 BEFORE VALIDATION - Form values:', {
      title: title,
      gender: gender,
      dateOfBirth: dateOfBirth,
      firstName: firstName,
      lastName: lastName,
      email: email,
      phone: phone,
    });

    if (!title) {
      alert('Title is required for flight bookings. Please select your title.');
      return;
    }

    if (!gender) {
      alert('Gender is required for flight bookings. Please select your gender.');
      return;
    }

    if (!dateOfBirth) {
      alert('Date of birth is required for flight bookings. Please enter your date of birth.');
      return;
    }

    // ✅ Accept MM/DD/YYYY format
const dateRegex = /^\d{1,2}\/\d{1,2}\/\d{4}$/;
if (!dateRegex.test(dateOfBirth)) {
  alert('Date of birth must be in MM/DD/YYYY format.');
  return;
}

    const dob = new Date(dateOfBirth);
    const today = new Date();
    const age = today.getFullYear() - dob.getFullYear();
    if (age < 2) {
      alert('Passenger must be at least 2 years old for flight bookings.');
      return;
    }

    const isWakanowFlight = (actualItem as any)?.provider?.toUpperCase() === 'WAKANOW' ||
                            (actualItem as any)?.type?.toLowerCase().includes('wakanow');
    const isDomesticFlight = isDomesticByAirport || isDomesticByProduct;
    const isInternational = isWakanowFlight && !isDomesticFlight;
    
   
// ✅ ✅ ✅ PASSPORT VALIDATION FOR LEAD PASSENGER (ADULT)
if (!shouldSkipPassport && isFlight && isInternational && !isDuffel) {
  console.log('🔍🔍🔍 DEBUG - Lead Passenger Passport State:', {
    passportNumber: passportNumber || '(empty)',
    passportExpiry: passportExpiry || '(empty)',
    passportExpiryType: typeof passportExpiry,
    passportExpiryLength: passportExpiry?.length || 0,
    passportIssuingAuthority: passportIssuingAuthority || '(empty)',
  });
  
  // ✅ Get DOM value as backup
  const expiryInput = document.querySelector('#lead-passport-expiry') as HTMLInputElement;
  const actualExpiryValue = expiryInput?.value || passportExpiry;
  
  console.log('🔍 DOM Expiry value:', actualExpiryValue);
  
  // ✅ Check what's missing
  const missingFields: string[] = [];
  
  if (!passportNumber || !passportNumber.trim()) {
    missingFields.push('Passport Number');
  }

 
  // ✅ Check BOTH state AND DOM
  const hasExpiry = passportExpiry && passportExpiry.trim();
  const hasDomExpiry = actualExpiryValue && actualExpiryValue.trim();
  
  if (!hasExpiry && !hasDomExpiry) {
    missingFields.push('Passport Expiry Date');
  }
  
  if (!passportIssuingAuthority || !passportIssuingAuthority.trim()) {
    missingFields.push('Passport Issuing Authority');
  }
  
  // ✅ Show ALL missing fields at once
  if (missingFields.length > 0) {
    alert(
      `Please fill in the following required fields:\n\n` +
      missingFields.map(f => `• ${f}`).join('\n') +
      `\n\nPlease go back and complete your passport details.`
    );
    return;
  }
  
  // ✅ If state is empty but DOM has value, sync it
  if (!hasExpiry && hasDomExpiry) {
    console.log('🔄 Syncing expiry from DOM to state:', actualExpiryValue);
    setPassportExpiry(actualExpiryValue);
  }
  
  // ✅ Use the actual value for validation
  const expiryToValidate = hasExpiry ? passportExpiry : actualExpiryValue;
  
  // ✅ Validate passport number format
  const passportRegex = /^[A-Za-z][0-9]{7,8}$|^[A-Za-z0-9]{6,9}$/;
  if (!passportRegex.test(passportNumber)) {
    alert('Please enter a valid passport number (e.g., A12345678)');
    return;
  }
  
  // ✅ Validate passport is not expired
  const expiryDate = new Date(expiryToValidate);
  if (isNaN(expiryDate.getTime())) {
    alert('Please enter a valid passport expiry date.');
    return;
  }
  
  const todayDate = new Date();
  todayDate.setHours(0, 0, 0, 0);
  if (expiryDate < todayDate) {
    alert('Your passport has expired. Please renew your passport.');
    return;
  }
  
  // ✅ Validate 6-month validity rule for North America
  if (isNorthAmericanDestination(extendedItem, searchParams)) {
    let travelDate = new Date();
    if (searchParams?.segments?.[0]?.date) {
      travelDate = new Date(searchParams.segments[0].date);
    } else if (searchParams?.departureDate) {
      travelDate = new Date(searchParams.departureDate);
    }
    const sixMonthsFromTravel = new Date(travelDate);
    sixMonthsFromTravel.setMonth(sixMonthsFromTravel.getMonth() + 6);
    
    if (expiryDate < sixMonthsFromTravel) {
      alert('Your passport must be valid for at least 6 months from your travel date for travel to North America.');
      return;
    }
  }
}
// ✅ ✅ ✅ DUFFEL PASSPORT VALIDATION
if (isDuffel && duffelRequiresPassport) {
  const missing: string[] = [];
  if (!duffelPassportNumber?.trim()) missing.push('Passport Number');
  if (!duffelPassportExpiry?.trim()) missing.push('Passport Expiry');
  if (
    !duffelPassportIssuingCountry?.trim() ||
    duffelPassportIssuingCountry.length !== 2
  ) {
    missing.push('Passport Issuing Country (2-letter code)');
  }
  if (missing.length > 0) {
    alert(
      `Please fill in the following Duffel passport fields:\n\n` +
        missing.map(f => `• ${f}`).join('\n')
    );
    return;
  }

  const expiryDate = new Date(duffelPassportExpiry);
  if (isNaN(expiryDate.getTime())) {
    alert('Please enter a valid passport expiry date.');
    return;
  }
  const todayCheck = new Date();
  todayCheck.setHours(0, 0, 0, 0);
  if (expiryDate < todayCheck) {
    alert('Your passport has expired. Please renew your passport.');
    return;
  }
}

    if (displayedTerms.length > 0 && !agreedToTerms) {
      alert('Please agree to the Terms & Conditions to continue.');
      return;
    }
  }

  if (isHotel && !agreedToPolicy) {
    alert('Please agree to the cancellation policy to continue.');
    return;
  }

  // ✅ Validate all additional passengers
  if (!validateAllPassengers()) {
    return;
  }

  setIsBooking(true);
  try {
    let passengerInfo: PassengerInfo;

    if (isHotel || isCar) {
      passengerInfo = {
        firstName,
        lastName,
        email,
        phone,
      };
    } 

if (isCar) {
  try {
    console.log("🚗 Creating car rental booking...");
    

    if (!flightNumber || !flightNumber.trim()) {
      alert('Flight number is required for car rental transfers. Please enter your flight number.');
      setIsBooking(false);
      return;
    }
    if (!flightDate || !flightDate.trim()) {
      alert('Flight date is required for car rental transfers. Please enter your flight date.');
      setIsBooking(false);
      return;
    }
    
    // ✅ Use the validated passenger info directly
    const passengerInfoForCar = {
      firstName: firstName || '',
      lastName: lastName || '',
      email: email || '',
      phone: phone || '',
    };
    
    let totalAmount = 0;
    if (extBooking && extBooking.totalAmount > 0) {
      totalAmount = extBooking.totalAmount;
      console.log("💰 Using extBooking.totalAmount:", totalAmount);
    } 

    else if (carPriceBreakdown && carPriceBreakdown.totalDue > 0) {
      totalAmount = carPriceBreakdown.totalDue;
      console.log("💰 Using carPriceBreakdown.totalDue:", totalAmount);
    }
  
    else if (extendedItem.totalAmount && extendedItem.totalAmount > 0) {
      totalAmount = extendedItem.totalAmount;
      console.log("💰 Using extendedItem.totalAmount:", totalAmount);
    }
    
    if (totalAmount <= 0) {
      console.warn("⚠️ No valid total amount found, using fallback");
      totalAmount = convertedPrices.totalDue || 0;
    }
    
    console.log("💰 FINAL totalAmount for payment:", totalAmount);
    console.log("✈️ Flight details:", { flightNumber, flightDate, airlineCode, flightTime });
  
    const paymentData = {
      ...passengerInfoForCar,
      totalAmount: totalAmount,
      amount: totalAmount,
      currency: offerCurrency || 'NGN',
      productType: 'CAR_RENTAL',
      flightNumber: flightNumber,
      flightDate: flightDate,
      airlineCode: airlineCode || undefined,
      flightTime: flightTime || undefined,
      priceBreakdown: {
        basePrice: carPriceBreakdown?.basePrice || extBooking?.basePrice || 0,
        markupAmount: carPriceBreakdown?.markupAmount || extBooking?.markupAmount || 0,
        serviceFee: carPriceBreakdown?.serviceFee || extBooking?.serviceFee || 0,
        taxes: carPriceBreakdown?.combinedTaxes || extBooking?.taxes || 0,
        totalAmount: totalAmount,
      }
    };
    
    const passengerWithFlight = {
      firstName: firstName || '',
      lastName: lastName || '',
      email: email || '',
      phone: phone || '',
      flightNumber: flightNumber,
      flightDate: flightDate,
      airlineCode: airlineCode || undefined,
      flightTime: flightTime || undefined,
    };
    
    await onProceedToPayment(
      passengerWithFlight,  
      voucherCode || undefined,
      undefined
    );
    
    setShowPayment(true);
    return;
  } catch (error: any) {
    console.error('Car rental booking error:', error);
    alert('Failed to create car rental booking. Please try again.');
    setIsBooking(false);
    return;
  }
}
    else {
const formatDateForWakanow = (dateStr: string): string => {
  if (!dateStr) return '';
  
  if (dateStr.match(/^\d{4}-\d{2}-\d{2}$/)) {
    return dateStr;
  }
  
  if (dateStr.match(/^\d{1,2}\/\d{1,2}\/\d{4}$/)) {
    const parts = dateStr.split('/');
    const month = String(parseInt(parts[0])).padStart(2, '0');
    const day = String(parseInt(parts[1])).padStart(2, '0');
    const year = parts[2];
    return `${year}-${month}-${day}`;
  }
  
  return dateStr;
};

if (isWakanow) {
  if (!passportAddress || !passportAddress.trim()) {
    alert('Address is required for booking. Please enter your address.');
    setIsBooking(false);
    return;
  }
  if (!passportCity || !passportCity.trim()) {
    alert('City is required for booking. Please enter your city.');
    setIsBooking(false);
    return;
  }
  if (!passportCountryCode || !passportCountryCode.trim()) {
    alert('Country is required for booking. Please select your country.');
    setIsBooking(false);
    return;
  }
  if (!passportPostalCode || !passportPostalCode.trim()) {
    alert('Postal code is required for booking. Please enter your postal code.');
    setIsBooking(false);
    return;
  }
  // ✅ Ensure the name matches the selected code
  if (!passportCountry || !passportCountry.trim()) {
    setPassportCountry(COUNTRY_CODE_TO_NAME[passportCountryCode] || '');
  }
}

passengerInfo = {
  firstName,
  middleName: middleName || undefined,
  lastName,
  email,
  phone,
  type: 'adult',
  title: title as 'mr' | 'ms' | 'mrs' | 'miss' | 'dr',
  gender: gender as 'm' | 'f',
  dateOfBirth: formatDateForWakanow(dateOfBirth),
  address: passportAddress,
  city: passportCity,
  country: passportCountry,
  countryCode: passportCountryCode,
  postalCode: passportPostalCode,
};      
      const isWakanowFlight = (actualItem as any)?.provider?.toUpperCase() === 'WAKANOW' ||
                              (actualItem as any)?.type?.toLowerCase().includes('wakanow');
      
      const isDomesticFlight = isDomesticByAirport || isDomesticByProduct;
      const needsPassport = (isWakanowFlight && !isDomesticFlight) || duffelRequiresPassport;
      
      console.log('🔍 Passport condition check in handleCompleteBooking:', {
        isWakanowFlight,
        isDomesticFlight,
        needsPassport,
        passportNumber,
        passportExpiry,
        passportIssuingAuthority,
      });
      
      if (needsPassport) {
        if (isDuffel) {
          // Duffel uses the separate Duffel fields
          (passengerInfo as any).PassportNumber = duffelPassportNumber;
          (passengerInfo as any).ExpiryDate = duffelPassportExpiry;
          (passengerInfo as any).PassportIssueCountryCode = duffelPassportIssuingCountry || 'NG';
          (passengerInfo as any).passportNumber = duffelPassportNumber;
          (passengerInfo as any).passportExpiry = duffelPassportExpiry;
          (passengerInfo as any).passportIssueCountry = duffelPassportIssuingCountry || 'NG';
        } else {
          // Wakanow uses the Wakanow fields
          (passengerInfo as any).PassportNumber = passportNumber;
          (passengerInfo as any).ExpiryDate = passportExpiry;
          (passengerInfo as any).PassportIssuingAuthority = passportIssuingAuthority;
          (passengerInfo as any).passportNumber = passportNumber;
          (passengerInfo as any).passportExpiry = passportExpiry;
          (passengerInfo as any).passportIssuingAuthority = passportIssuingAuthority;
        }
      
        
        console.log('📄 Adding passport fields to lead passenger:', {
          PassportNumber: (passengerInfo as any).PassportNumber,
          ExpiryDate: (passengerInfo as any).ExpiryDate,
          PassportIssuingAuthority: (passengerInfo as any).PassportIssuingAuthority,
        });
      }
    }
    
// ✅ Process additional passengers with proper passport mapping
if (additionalPassengers.length > 0) {
  const isWakanowFlightForTravellers = (actualItem as any)?.provider?.toUpperCase() === 'WAKANOW' ||
                                       (actualItem as any)?.type?.toLowerCase().includes('wakanow');
  const isDomesticFlightForTravellers = isDomesticByAirport || isDomesticByProduct;
  const needsPassportForTraveller = (isWakanowFlightForTravellers && !isDomesticFlightForTravellers) || duffelRequiresPassport;
  
  const travellers = additionalPassengers.map((p, index) => {
    let passengerType = 'Adult';
    const typeLower = (p.type || 'adult').toLowerCase();
    if (typeLower === 'child') {
      passengerType = 'Child';
    } else if (typeLower === 'infant') {
      passengerType = 'Infant';
    }
    
    // ✅ USE THE USER'S DATE OF BIRTH - KEEP IN MM/DD/YYYY FOR WAKANOW API
let dateOfBirth = p.dateOfBirth || '';

// ✅ Validate that date of birth is filled
if (!dateOfBirth || dateOfBirth === 'mm/dd/yyyy' || dateOfBirth === 'MM/DD/YYYY') {
  throw new Error(
    `Date of birth is required for ${passengerType} "${p.firstName || 'Passenger ' + (index + 1)}". ` +
    `Please go back and enter the date of birth.`
  );
}

// ✅ Format date to MM/DD/YYYY for Wakanow API
const formatDateToMMDDYYYY = (dateStr: string): string => {
  // If already in MM/DD/YYYY format, normalize
  if (dateStr.match(/^\d{1,2}\/\d{1,2}\/\d{4}$/)) {
    const parts = dateStr.split('/');
    return `${String(parseInt(parts[0])).padStart(2, '0')}/${String(parseInt(parts[1])).padStart(2, '0')}/${parts[2]}`;
  }
  // If in YYYY-MM-DD format, convert to MM/DD/YYYY
  if (dateStr.match(/^\d{4}-\d{2}-\d{2}$/)) {
    const parts = dateStr.split('-');
    return `${parts[1]}/${parts[2]}/${parts[0]}`;
  }
  // If year is 2 digits (MM/DD/YY), convert to MM/DD/YYYY
  if (dateStr.match(/^\d{1,2}\/\d{1,2}\/\d{2}$/)) {
    const parts = dateStr.split('/');
    const year = parseInt(parts[2]) < 100 ? 2000 + parseInt(parts[2]) : parseInt(parts[2]);
    return `${String(parseInt(parts[0])).padStart(2, '0')}/${String(parseInt(parts[1])).padStart(2, '0')}/${year}`;
  }
  return dateStr;
};

const formattedDateOfBirth = formatDateToMMDDYYYY(dateOfBirth);
console.log(`📅 Date of birth for ${passengerType} "${p.firstName || 'Unknown'}": ${formattedDateOfBirth}`);

// ✅ Validate date format (should now be MM/DD/YYYY)
const dateRegex = /^\d{2}\/\d{2}\/\d{4}$/;
if (!dateRegex.test(formattedDateOfBirth)) {
  throw new Error(
    `Invalid date of birth format for ${passengerType} "${p.firstName || 'Passenger ' + (index + 1)}". ` +
    `Date must be in MM/DD/YYYY format.`
  );
}
    
    console.log(`📅 Date of birth for ${passengerType} "${p.firstName || 'Unknown'}":`, dateOfBirth);
    
    const traveller: any = {
      PassengerType: passengerType,
      FirstName: p.firstName || '',
      MiddleName: (p as any).middleName || '',
      LastName: p.lastName || '',
      DateOfBirth: formattedDateOfBirth,
      PhoneNumber: p.phone || phone,
      Email: p.email || email,
      Gender: p.gender === 'f' ? 'Female' : 'Male',
      Title: p.title || 'Mr',
      Address: p.address || passportAddress,
      Country: p.country || passportCountry,
      CountryCode: p.countryCode || passportCountryCode,
      City: p.city || passportCity,
      PostalCode: p.postalCode || passportPostalCode,
    };
    
    if (needsPassportForTraveller) {
      traveller.PassportNumber = p.passportNumber || '';
      traveller.ExpiryDate = p.passportExpiry || '';
      traveller.PassportIssuingAuthority = p.passportIssuingAuthority || '';
      
      // Backup fields
      traveller.passportNumber = p.passportNumber || '';
      traveller.passportExpiry = p.passportExpiry || '';
      traveller.passportIssuingAuthority = p.passportIssuingAuthority || '';
      
      console.log(`📄 Added passport for ${passengerType} "${p.firstName}":`, {
        PassportNumber: traveller.PassportNumber,
        ExpiryDate: traveller.ExpiryDate,
      });
    }
    
    return traveller;
  });
  
  (passengerInfo as any).additionalPassengers = additionalPassengers;
  (passengerInfo as any).travellers = travellers;
  
  console.log('👤 Attached additional passengers:', {
    additionalCount: additionalPassengers.length,
    travellersCount: travellers.length,
    dateOfBirths: travellers.map(t => ({ type: t.PassengerType, dob: t.DateOfBirth })),
  });
}

    if (isFlight && displayedTerms.length > 0) {
      (passengerInfo as any).policyAccepted = agreedToTerms;
      (passengerInfo as any).policyAcceptedAt = new Date().toISOString();
    }
    
    let hbxMetadata: any = undefined;
    if (isHBXHotel && hbxQuote) {
      const quoteData = hbxQuote?.data?.data || hbxQuote?.data;
      const firstOfferData = quoteData?.offers?.[0];
      hbxMetadata = {
        totalAmount: totalDue,
        currency: (firstOfferData?.price?.currency || actualItem.currency || 'GBP').toUpperCase(),
        cancellationPolicySnapshot: "Standard policy",
        cancellationDeadline: firstOfferData?.policies?.cancellations?.[0]?.deadline || new Date().toISOString(),
        policyAccepted: true
      };
    }

    if (isHBXHotel && additionalPassengers.length > 0) {
      (passengerInfo as any).guests = [
        {
          name: { firstName, lastName, title: (title || 'mr').toUpperCase() },
          travelerId: 1
        },
        ...additionalPassengers.map((g, idx) => ({
          name: { firstName: g.firstName, lastName: g.lastName, title: (g.title || 'mr').toUpperCase() },
          travelerId: idx + 2
        }))
      ];
    }

    console.log('👥 Sending to payment with passengers:', {
      provider: isDuffel ? 'DUFFEL' : isWakanow ? 'WAKANOW' : 'OTHER',
      lead: `${firstName} ${lastName}`,
      additionalCount: (passengerInfo as any).additionalPassengers?.length || 0,
      travellersCount: (passengerInfo as any).travellers?.length || 0,
      hasPassport: !!(passengerInfo as any).PassportNumber,
    });
    
    console.log('🛫 FINAL passengerInfo BEFORE sending to onProceedToPayment:', {
      passengerInfo,
      hasAdditionalPassengers: !!(passengerInfo as any).additionalPassengers?.length,
      hasTravellers: !!(passengerInfo as any).travellers?.length,
      travellersCount: (passengerInfo as any).travellers?.length || 0,
      PassportNumber: (passengerInfo as any).PassportNumber,
      ExpiryDate: (passengerInfo as any).ExpiryDate,
    });

    await onProceedToPayment(
      passengerInfo,
      voucherApplied?.valid ? voucherCode.trim() : undefined,
      hbxMetadata
    );
  } catch (error: any) {
    console.error('Booking preparation error:', error);
  
    // 🔍 DIAGNOSTIC: Dump every possible error shape so we can see what's coming back
    console.log('🔍 ERROR DIAGNOSTIC:', {
      name: error?.name,
      message: error?.message,
      status: error?.status,
      statusCode: error?.statusCode,
      response: error?.response,
      responseData: error?.response?.data,
      responseDataMessage: error?.response?.data?.message,
      responseDataError: error?.response?.data?.error,
      data: error?.data,
      dataMessage: error?.data?.message,
      body: error?.body,
      bodyMessage: error?.body?.message,
      errorProp: error?.error,
      isApiError: error instanceof ApiError,
      apiErrorKeys: error instanceof ApiError ? Object.keys(error) : undefined,
      constructorName: error?.constructor?.name,
      stringified: (() => {
        try { return JSON.stringify(error); } catch { return '[unserializable]'; }
      })(),
    });
  
    // ✅ Extract the real backend error message from any shape
    const extractMessage = (err: any): string => {
      if (!err) return '';
      const candidates = [
        err?.response?.data?.message,
        err?.response?.data?.error,
        err?.response?.data?.detail,
        err?.response?.data,
        err?.response?.message,
        err?.data?.message,
        err?.data?.error,
        err?.data,
        err?.body?.message,
        err?.body?.error,
        err?.body,
        err?.message,
        err?.error,
      ];
      for (const c of candidates) {
        if (typeof c === 'string' && c.trim()) return c.trim();
        if (Array.isArray(c) && c.length > 0) {
          const joined = c.filter(Boolean).join('\n');
          if (joined.trim()) return joined.trim();
        }
        if (c && typeof c === 'object' && typeof c.message === 'string' && c.message.trim()) {
          return c.message.trim();
        }
      }
      // Fallback: stringify (helps when error is a plain object like { message: '...' } but nested oddly)
      try {
        const str = JSON.stringify(err);
        if (str && str !== '{}' && str !== 'null') return str;
      } catch { /* ignore */ }
      return '';
    };
  
    const msgStr = extractMessage(error);
    console.log('🔍 Extracted backend message:', msgStr);
  
    let errorMessage = 'Failed to prepare booking. Please try again.';
  
    if (msgStr) {
      // ✅ CHILD validation
      if (/Date of birth is not valid for Child/i.test(msgStr)) {
        errorMessage =
          '⚠️ Invalid Child Date of Birth\n\n' +
          'One of the passengers is being booked as a CHILD, but their date of birth makes them either:\n\n' +
          '• Under 2 years old, OR\n' +
          '• Over 12 years old\n\n' +
          'on the return travel date.\n\n' +
          'Children must be between 2 and 12 years old for the ENTIRE duration of travel (including the return flight).\n\n' +
          'Please check the date of birth, or change the passenger type (Adult / Child / Infant) and try again.';
      }
      // ✅ INFANT validation
      else if (/Date of birth is not valid for Infant/i.test(msgStr)) {
        errorMessage =
          '⚠️ Invalid Infant Date of Birth\n\n' +
          'One of the passengers is being booked as an INFANT, but their date of birth makes them 2 years or older on the return travel date.\n\n' +
          'Infants must be under 2 years old for the ENTIRE duration of travel (including the return flight).\n\n' +
          'Please book this passenger as a CHILD instead, or adjust the travel dates.';
      }
      // ✅ ADULT validation
      else if (/Date of birth is not valid for Adult/i.test(msgStr)) {
        errorMessage =
          '⚠️ Invalid Adult Date of Birth\n\n' +
          'One of the passengers is being booked as an ADULT, but their date of birth makes them under 12 years old on the travel date.\n\n' +
          'Adults must be 12 years or older for the ENTIRE duration of travel.\n\n' +
          'Please check the date of birth, or change the passenger type.';
      }
      else {
        errorMessage = msgStr;
      }
    }
  
    alert(errorMessage);
  } finally {
    setIsBooking(false);
  }
};

  const inputCls = 'w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:bg-white focus:ring-2 focus:ring-[#33a8da]/30 focus:border-[#33a8da] transition-all text-sm font-medium text-gray-900 placeholder-gray-400';
const tripNights = (() => {
  const fromItem = (actualItem as any)?.nights;
  if (typeof fromItem === 'number' && fromItem > 0) return fromItem;

  const checkIn = (actualItem as any)?.checkInDate || searchParams?.checkInDate;
  const checkOut = (actualItem as any)?.checkOutDate || searchParams?.checkOutDate;
  if (checkIn && checkOut) {
    try {
      const start = new Date(checkIn);
      const end = new Date(checkOut);
      const diff = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
      if (diff > 0) return diff;
    } catch { /* noop */ }
  }
  return 1;
})();
  const bookingReference = extBooking?.reference;

  if (isLoadingRates && !extBooking) {
    return (
      <div className="bg-[#f8fbfe] min-h-screen py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-center min-h-[400px]">
            <div className="text-center">
              <div className="w-10 h-10 border-4 border-blue-50 border-t-[#33a8da] rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-500">Loading exchange rates...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#f8fbfe] min-h-screen py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <button onClick={onBack} className="mb-8 flex items-center gap-2 text-xs font-medium text-gray-500 hover:text-[#33a8da] transition">
        <i className="fa-solid fa-coins text-sm" aria-hidden />
          Back to Selection
        </button>
  
        <h1 className="text-3xl font-bold text-gray-900 mb-8">
          {extBooking ? 'Complete your payment' : 'Complete your booking'}
        </h1>
  
        <div className="mb-6 p-3 bg-blue-50 border border-blue-100 rounded-lg">
          <p className="text-xs text-blue-700 flex items-center gap-2">
          <i className="fa-solid fa-chevron-left text-sm" aria-hidden />
            Prices displayed in {currency.code} ({currency.symbol}) using live exchange rates
          </p>
        </div>
  
        {/* ✅ ADD CUSTOM MESSAGES HERE - RIGHT AFTER PRICE DISCLAIMER */}
        {isWakanow && extendedItem?.custom_messages && extendedItem.custom_messages.length > 0 && (
          <div className="space-y-3 mb-6">
            {extendedItem.custom_messages.map((msg: { Title: string; Message: string; SeverityLevel: 'High' | 'Medium' | 'Low' }, index: number) => {
              const severityColors = {
                High: 'bg-red-50 border-red-200 text-red-800',
                Medium: 'bg-yellow-50 border-yellow-200 text-yellow-800',
                Low: 'bg-blue-50 border-blue-200 text-blue-800',
              };
              const iconColors = {
                High: 'text-red-500',
                Medium: 'text-yellow-500',
                Low: 'text-blue-500',
              };
              
              return (
                <div 
                  key={index} 
                  className={`p-4 rounded-xl border ${severityColors[msg.SeverityLevel as keyof typeof severityColors] || severityColors.Medium}`}
                >
                  <div className="flex items-start gap-3">
                  <i
  className={`fa-solid ${
    msg.SeverityLevel === 'High' ? 'fa-triangle-exclamation' : 'fa-circle-info'
  } text-base flex-shrink-0 mt-0.5 ${
    iconColors[msg.SeverityLevel as keyof typeof iconColors] || iconColors.Medium
  }`}
  aria-hidden
/>
                    <div className="flex-1">
                      <p className={`font-semibold text-sm ${
                        msg.SeverityLevel === 'High' ? 'text-red-800' : 
                        msg.SeverityLevel === 'Medium' ? 'text-yellow-800' : 
                        'text-blue-800'
                      }`}>
                        {msg.Title}
                      </p>
                      <p 
                        className="text-sm mt-0.5"
                        dangerouslySetInnerHTML={{ __html: msg.Message }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
  
        {isPassportMandatory && !extBooking && !shouldSkipPassport && (
          <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-start gap-3">
            <i className="fa-solid fa-circle-info text-blue-600 text-lg mt-0.5 flex-shrink-0" aria-hidden />
              <div>
                <p className="font-semibold text-blue-800">Important Travel Requirement</p>
                <p className="text-sm text-blue-700">
                  Flights to North America require a valid passport. Please ensure you have your passport ready
                  when providing passenger details. Passport must be valid for at least 6 months beyond your travel date.
                </p>
              </div>
            </div>
          </div>
        )}
  
        {passportRequired && isLoggedIn && isPassportIncomplete && !extBooking && !requiresPassport && !shouldSkipPassport && (
          <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3">
           <i className="fa-solid fa-triangle-exclamation text-amber-500 text-lg flex-shrink-0 mt-0.5" aria-hidden />
            <div className="flex-1">
              <p className="text-sm font-semibold text-amber-800">Passport details required</p>
              <p className="text-xs text-amber-700 mt-1">
                Passport information is required to complete this flight booking. Please add your travel documents to your profile, then return here to continue.
              </p>
              <button
                onClick={() => {
                  sessionStorage.setItem('authReturnTo', '/booking/review');
                  router.push('/profile?tab=travelers');
                }}
                className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold rounded-lg transition-colors"
              >
                <i className="fa-solid fa-user" aria-hidden />
                Complete Travel Profile
              </button>
            </div>
          </div>
        )}
  
        {bookingReference && (
          <div className="mb-6 p-4 bg-blue-50 border border-blue-100 rounded-lg">
            <p className="text-sm text-blue-800">
              <span className="font-semibold">Booking Reference:</span> {bookingReference}
            </p>
          </div>
        )}
  
        <div className="flex flex-col lg:flex-row gap-8">
          <div className="flex-1 space-y-6">
            {/* ========== YOUR DETAILS ========== */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900">Your details</h2>
                {isLoggedIn && user && (
                  <span className="text-xs text-green-600 bg-green-50 px-3 py-1 rounded-full">
                    Logged in
                  </span>
                )}
              </div>
  
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {isFlight && (
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">
                      Title <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={title}
                      onChange={(e) => {
                        console.log('🔄 Title changed to:', e.target.value);
                        setTitle(e.target.value as 'mr' | 'ms' | 'mrs' | 'miss' | 'dr');
                      }}
                      className={inputCls}
                      disabled={!!extBooking}
                      required
                    >
                      <option value="">Select Title</option>
                      <option value="mr">Mr</option>
                      <option value="ms">Ms</option>
                      <option value="mrs">Mrs</option>
                      <option value="miss">Miss</option>
                      <option value="dr">Dr</option>
                    </select>
                  </div>
                )}
  
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">
                    First name <span className="text-red-500">*</span>
                  </label>
                  <input 
                    value={firstName} 
                    onChange={e => setFirstName(e.target.value)} 
                    className={inputCls} 
                    placeholder="John" 
                    readOnly={!!extBooking} 
                    required
                  />
                </div>
  
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">
                    Last name <span className="text-red-500">*</span>
                  </label>
                  <input 
                    value={lastName} 
                    onChange={e => setLastName(e.target.value)} 
                    className={inputCls} 
                    placeholder="Doe" 
                    readOnly={!!extBooking} 
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">
                    Middle name
                  </label>
                  <input 
                    value={middleName} 
                    onChange={e => setMiddleName(e.target.value)} 
                    className={inputCls} 
                    placeholder="Tolu" 
                    readOnly={!!extBooking} 
                  />
                </div>
  
                {isFlight && (
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">
                      Gender <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value as 'm' | 'f')}
                      className={inputCls}
                      disabled={!!extBooking}
                      required
                    >
                      <option value="">Select Gender</option>
                      <option value="m">Male</option>
                      <option value="f">Female</option>
                    </select>
                  </div>
                )}
  
                {isFlight && (
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">
                      Date of Birth <span className="text-red-500">*</span>
                    </label>
                    <input
  type="date"
  value={(() => {
    // Convert MM/DD/YYYY back to YYYY-MM-DD for the date input
    if (dateOfBirth && dateOfBirth.match(/^\d{2}\/\d{2}\/\d{4}$/)) {
      const parts = dateOfBirth.split('/');
      return `${parts[2]}-${parts[0]}-${parts[1]}`;
    }
    return dateOfBirth;
  })()}
  onChange={(e) => {
    const value = e.target.value;
    console.log('🔄 Date of Birth changed to:', value);
    // Convert YYYY-MM-DD to MM/DD/YYYY for storage
    if (value) {
      const parts = value.split('-');
      const formattedDate = `${parts[1]}/${parts[2]}/${parts[0]}`;
      console.log('📅 Formatted date (MM/DD/YYYY):', formattedDate);
      setDateOfBirth(formattedDate);
    } else {
      setDateOfBirth('');
    }
  }}
  className={inputCls}
  readOnly={!!extBooking}
  required
  max={(() => {
    let travelDate = new Date();
    if (searchParams?.segments?.[0]?.date) {
      travelDate = new Date(searchParams.segments[0].date);
    } else if (searchParams?.departureDate) {
      travelDate = new Date(searchParams.departureDate);
    }
    // ✅ Infant must be LESS than 2 years old on travel date
    // So max date is 2 years AND 1 day before travel date
    const maxDate = new Date(travelDate);
    maxDate.setFullYear(maxDate.getFullYear() - 2);
    maxDate.setDate(maxDate.getDate() - 1);
    return maxDate.toISOString().split('T')[0];
  })()}
  
/>
                  </div>
                )}
  
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">
                    Email <span className="text-red-500">*</span>
                  </label>
                  <input 
                    value={email} 
                    onChange={e => setEmail(e.target.value)} 
                    className={inputCls} 
                    placeholder="john@example.com" 
                    readOnly={!!extBooking} 
                    required
                  />
                </div>
  
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">
                    Phone <span className="text-red-500">*</span>
                  </label>
                  <input 
                    value={phone} 
                    onChange={e => setPhone(e.target.value)} 
                    className={inputCls} 
                    placeholder="+44 7911 123456" 
                    readOnly={!!extBooking} 
                    required
                  />
                </div>
              </div>

              {/* ✅ ADDRESS FIELDS — required for booking */}
              {isFlight && isWakanow && !extBooking && (
                <div className="mt-4 pt-4 border-t border-gray-100">
                  <h3 className="text-md font-semibold text-gray-900 mb-3">
                    Your Address <span className="text-red-500">*</span>
                  </h3>
                  <p className="text-sm text-gray-500 mb-4">
                    Please provide your residential address. This is required for the airline booking.
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="md:col-span-2">
                      <label className="block text-xs font-medium text-gray-500 mb-1">
                        Street Address <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={passportAddress}
                        onChange={(e) => setPassportAddress(e.target.value)}
                        className={inputCls}
                        placeholder="12 Adeola Odeku Street"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-1">
                        City <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={passportCity}
                        onChange={(e) => setPassportCity(e.target.value)}
                        className={inputCls}
                        placeholder="Lagos"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-1">
                        Postal Code <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={passportPostalCode}
                        onChange={(e) => setPassportPostalCode(e.target.value)}
                        className={inputCls}
                        placeholder="100001"
                        required
                      />
                    </div>
                    <div className="md:col-span-2">
  <label className="block text-xs font-medium text-gray-500 mb-1">
    Country <span className="text-red-500">*</span>
  </label>
  <select
    value={passportCountryCode}
    onChange={(e) => {
      const code = e.target.value;
      setPassportCountryCode(code);
      setPassportCountry(COUNTRY_CODE_TO_NAME[code] || '');
    }}
    className={inputCls}
    required
  >
    <option value="">Select your country</option>
    {COUNTRY_OPTIONS.map(c => (
      <option key={c.code} value={c.code}>
        {c.name}
      </option>
    ))}
  </select>
  <p className="text-[10px] text-gray-400 mt-1">
    This sets both the country name and ISO 2-letter code sent to the airline.
  </p>
</div>
                  </div>
                </div>
              )}
                    {/* ✅ CAR RENTAL FLIGHT DETAILS - REQUIRED FOR AMADEUS */}
{isCar && !extBooking && (
  <div className="mt-4 pt-4 border-t border-gray-100">
    <h3 className="text-md font-semibold text-gray-900 mb-3">
      Flight Details <span className="text-red-500">*</span>
    </h3>
    <p className="text-sm text-gray-500 mb-4">
      Please provide your flight details for the transfer service.
    </p>
    
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div>
        <label className="block text-xs font-medium text-gray-500 mb-1">
          Flight Number <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          value={flightNumber}
          onChange={(e) => setFlightNumber(e.target.value.toUpperCase())}
          className={inputCls}
          placeholder="AF380"
          required
        />
      </div>
      
      <div>
        <label className="block text-xs font-medium text-gray-500 mb-1">
          Flight Date <span className="text-red-500">*</span>
        </label>
        <input
          type="date"
          value={flightDate}
          onChange={(e) => setFlightDate(e.target.value)}
          className={inputCls}
          required
          min={new Date().toISOString().split('T')[0]}
        />
      </div>
      
      <div>
        <label className="block text-xs font-medium text-gray-500 mb-1">
          Airline Code (Optional)
        </label>
        <input
          type="text"
          value={airlineCode}
          onChange={(e) => setAirlineCode(e.target.value.toUpperCase())}
          className={inputCls}
          placeholder="AF"
        />
      </div>
      
      <div>
        <label className="block text-xs font-medium text-gray-500 mb-1">
          Flight Time (Optional)
        </label>
        <input
          type="time"
          value={flightTime}
          onChange={(e) => setFlightTime(e.target.value)}
          className={inputCls}
        />
      </div>
    </div>
  </div>
)}
            </div>
  
{/* ========== PASSPORT FIELDS - WAKANOW INTERNATIONAL FLIGHTS ========== */}
{isFlight && isWakanow && !isDomesticFlightResult && !extBooking && !shouldSkipPassport && (
  <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
    <h3 className="text-md font-semibold text-gray-900 mb-3">
      Passport Details <span className="text-red-500">*</span>
    </h3>
    <p className="text-sm text-gray-500 mb-4">
      Passport details are required for international flights.
    </p>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div>
        <label className="block text-xs font-medium text-gray-500 mb-1">
          Passport Number <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          value={passportNumber}
          onChange={(e) => {
            console.log('🛂 Passport number set to:', e.target.value);
            setPassportNumber(e.target.value);
          }}
          className={inputCls}
          placeholder="A12345678"
          required
        />
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-500 mb-1">
          Passport Expiry <span className="text-red-500">*</span>
        </label>
        <input
          type="date"
          id="lead-passport-expiry"
          name="lead-passport-expiry"
          value={passportExpiry || ''}
          onChange={(e) => {
            const value = e.target.value;
            console.log('📅 Passport expiry set to:', value);
            setPassportExpiry(value);
          }}
          onBlur={(e) => {
            const value = e.target.value;
            if (value && value !== passportExpiry) {
              console.log('📅 Passport expiry synced on blur:', value);
              setPassportExpiry(value);
            }
          }}
          className={inputCls}
          required
          min={new Date().toISOString().split('T')[0]}
        />
      </div>
      <div className="md:col-span-2">
        <label className="block text-xs font-medium text-gray-500 mb-1">
          Passport Issuing Authority <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          value={passportIssuingAuthority}
          onChange={(e) => {
            console.log('🏛️ Passport issuing authority set to:', e.target.value);
            setPassportIssuingAuthority(e.target.value);
          }}
          className={inputCls}
          placeholder="e.g., Lagos"
          required
        />
        <p className="text-[10px] text-gray-400 mt-1">
          City or office that issued the passport (e.g., Lagos, Abuja, London)
        </p>
      </div>
      <div className="md:col-span-2">
  <label className="block text-xs font-medium text-gray-500 mb-1">
    Passport Issue Country
  </label>
  <select
    value={passportIssueCountry}
    onChange={(e) => setPassportIssueCountry(e.target.value)}
    className={inputCls}
  >
    <option value="">Select country</option>
    {COUNTRY_OPTIONS.map(c => (
      <option key={c.code} value={c.code}>
        {c.name} ({c.code})
      </option>
    ))}
  </select>
  <p className="text-[10px] text-gray-400 mt-1">
    Country that issued your passport.
  </p>
</div>
    </div>
  </div>
)}
  
          {/* ✅ DUFFEL PASSPORT - only for Duffel flights that require passport */}
{isDuffel && isFlight && !extBooking && duffelRequiresPassport && (
  <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
    <h3 className="text-md font-semibold text-gray-900 mb-3">
      Passport Details <span className="text-red-500">*</span>
    </h3>
    <p className="text-sm text-gray-500 mb-4">
      Passport details are required for this international flight.
    </p>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div>
        <label className="block text-xs font-medium text-gray-500 mb-1">
          Passport Number <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          value={duffelPassportNumber}
          onChange={(e) => setDuffelPassportNumber(e.target.value.toUpperCase())}
          className={inputCls}
          placeholder="A12345678"
          required
        />
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-500 mb-1">
          Passport Expiry <span className="text-red-500">*</span>
        </label>
        <input
          type="date"
          value={duffelPassportExpiry}
          onChange={(e) => setDuffelPassportExpiry(e.target.value)}
          className={inputCls}
          required
          min={new Date().toISOString().split('T')[0]}
        />
      </div>
      <div className="md:col-span-2">
  <label className="block text-xs font-medium text-gray-500 mb-1">
    Passport Issuing Country <span className="text-red-500">*</span>
  </label>
  <select
    value={duffelPassportIssuingCountry}
    onChange={(e) => setDuffelPassportIssuingCountry(e.target.value)}
    className={inputCls}
    required
  >
    <option value="">Select country</option>
    {COUNTRY_OPTIONS.map(c => (
      <option key={c.code} value={c.code}>
        {c.name} ({c.code})
      </option>
    ))}
  </select>
  <p className="text-[10px] text-gray-400 mt-1">
    Country that issued your passport.
  </p>
</div>    </div>
  </div>
)}

{/* ✅ DUFFEL: "not required" message when offer doesn't require passport */}
{isDuffel && isFlight && !extBooking && !duffelRequiresPassport && (
  <div className="bg-white rounded-2xl p-6 shadow-sm border border-green-100">
    <h3 className="text-md font-semibold text-gray-900 mb-2">Passport Details</h3>
    <p className="text-sm text-gray-500">
      Passport details are not required for this flight. You can proceed without providing passport information.
    </p>
  </div>
)}
  
            {/* ========== ADDITIONAL PASSENGERS ========== */}
            {additionalPassengers.length > 0 && (
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                <h3 className="text-md font-semibold text-gray-900 mb-4">
                  Additional Passengers ({additionalPassengers.length})
                </h3>
                
                {additionalPassengers.map((p, index) => {
  const passengerType = p.type || 'adult';
  const label = `${passengerType.toUpperCase()} #${index + 1}`;
  const showPassport = isFlight && (
    (isWakanow && !isDomesticFlightResult) ||
    (isDuffel && duffelRequiresPassport)
  );
  
  return (
    <div key={index} className="border border-gray-200 rounded-xl p-4 mb-4 last:mb-0">
      <h4 className="font-semibold text-gray-800 mb-3">{label}</h4>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">
            First Name <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={p.firstName || ''}
            onChange={(e) => {
              const updated = [...additionalPassengers];
              updated[index] = { ...updated[index], firstName: e.target.value };
              setAdditionalPassengers(updated);
            }}
            className={inputCls}
            placeholder="John"
            required
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">
            Last Name <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={p.lastName || ''}
            onChange={(e) => {
              const updated = [...additionalPassengers];
              updated[index] = { ...updated[index], lastName: e.target.value };
              setAdditionalPassengers(updated);
            }}
            className={inputCls}
            placeholder="Doe"
            required
          />
        </div>
        
        {isFlight && (
          <>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">
                Title <span className="text-red-500">*</span>
              </label>
              <select
                value={p.title || 'mr'}
                onChange={(e) => {
                  const updated = [...additionalPassengers];
                  updated[index] = { ...updated[index], title: e.target.value as any };
                  setAdditionalPassengers(updated);
                }}
                className={inputCls}
                required
              >
                <option value="mr">Mr</option>
                <option value="ms">Ms</option>
                <option value="mrs">Mrs</option>
                <option value="miss">Miss</option>
                <option value="dr">Dr</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">
                Gender <span className="text-red-500">*</span>
              </label>
              <select
                value={p.gender || 'm'}
                onChange={(e) => {
                  const updated = [...additionalPassengers];
                  updated[index] = { ...updated[index], gender: e.target.value as any };
                  setAdditionalPassengers(updated);
                }}
                className={inputCls}
                required
              >
                <option value="m">Male</option>
                <option value="f">Female</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">
                Date of Birth <span className="text-red-500">*</span>
              </label>
              <input
  type="date"
  value={(() => {
    // If date is in MM/DD/YYYY format, convert to YYYY-MM-DD for the date picker
    if (p.dateOfBirth && p.dateOfBirth.match(/^\d{1,2}\/\d{1,2}\/\d{4}$/)) {
      const parts = p.dateOfBirth.split('/');
      const month = String(parseInt(parts[0])).padStart(2, '0');
      const day = String(parseInt(parts[1])).padStart(2, '0');
      const year = parts[2];
      const result = `${year}-${month}-${day}`;
      console.log(`🔍 Passenger ${index + 1} date conversion: ${p.dateOfBirth} -> ${result}`);
      return result;
    }
    // If date is already in YYYY-MM-DD format, return as is
    if (p.dateOfBirth && p.dateOfBirth.match(/^\d{4}-\d{2}-\d{2}$/)) {
      return p.dateOfBirth;
    }
    // If no date, return empty string
    console.log(`🔍 Passenger ${index + 1} has NO date:`, p.dateOfBirth);
    return '';
  })()}
  onChange={(e) => {
    const value = e.target.value;
    console.log(`🔄 Passenger ${index + 1} (${passengerType}) Date of Birth changed to:`, value);
    if (value) {
      // Convert YYYY-MM-DD to MM/DD/YYYY for storage
      const parts = value.split('-');
      const formattedDate = `${parts[1]}/${parts[2]}/${parts[0]}`;
      console.log(`📅 Formatted date (MM/DD/YYYY):`, formattedDate);
      const updated = [...additionalPassengers];
      updated[index] = { ...updated[index], dateOfBirth: formattedDate };
      setAdditionalPassengers(updated);
    } else {
      const updated = [...additionalPassengers];
      updated[index] = { ...updated[index], dateOfBirth: '' };
      setAdditionalPassengers(updated);
    }
  }}
  className={inputCls}
  required
  placeholder="Select date"
  max={(() => {
    // ✅ Get travel date and subtract 2 years
    let travelDate = new Date();
    if (searchParams?.segments?.[0]?.date) {
      travelDate = new Date(searchParams.segments[0].date);
    } else if (searchParams?.departureDate) {
      travelDate = new Date(searchParams.departureDate);
    }
    const minAgeDate = new Date(travelDate);
    minAgeDate.setFullYear(minAgeDate.getFullYear() - 2);
    return minAgeDate.toISOString().split('T')[0];
  })()}
/>

            </div>
          </>
        )}
      </div>

{/* Passport fields for additional passengers */}
{showPassport && (
  <div className="mt-4 pt-4 border-t border-gray-200">
    <h5 className="text-sm font-semibold text-gray-700 mb-3">
  Passport Details for {p.firstName || 'Passenger'}
  <span className="text-red-500 ml-1">*</span>
</h5>
<p className="text-xs text-red-500 mb-3">

</p>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div>
        <label className="block text-xs font-medium text-gray-500 mb-1">
          Passport Number 
          <span className="text-red-500 ml-1">
            {isNorthAmerica ? '*' : (p.type === 'adult' ? '*' : '')}
          </span>
        </label>
        <input
  type="text"
  id={`passenger-${index}-number`}
  name={`passenger-${index}-number`}
  value={p.passportNumber || ''}
  onChange={(e) => {
    const value = e.target.value;
    console.log(`📄 Passenger ${index + 1} passport number set to:`, value);
    const updated = [...additionalPassengers];
    updated[index] = { ...updated[index], passportNumber: value };
    setAdditionalPassengers(updated);
  }}
  onBlur={(e) => {
    const value = e.target.value;
    if (value && value !== p.passportNumber) {
      console.log(`📄 Passenger ${index + 1} passport number synced on blur:`, value);
      const updated = [...additionalPassengers];
      updated[index] = { ...updated[index], passportNumber: value };
      setAdditionalPassengers(updated);
    }
  }}
  className={inputCls}
  placeholder={p.type === 'adult' ? "A2003341" : "A2003341"}
  required={isNorthAmerica || p.type === 'adult'}
/>
        {isNorthAmerica ? (
          <p className="text-[10px] text-red-500 mt-1">
            Required for North America travel
          </p>
        ) : (
          p.type !== 'adult' && (
            <p className="text-[10px] text-gray-400 mt-1">
              {p.type === 'child' ? 'Optional - can travel on parent\'s passport' : 'Not required for infants'}
            </p>
          )
        )}
      </div>
    <div>
  <label className="block text-xs font-medium text-gray-500 mb-1">
    Passport Expiry
    <span className="text-red-500 ml-1">
      {isNorthAmerica ? '*' : (p.type === 'adult' ? '*' : '')}
    </span>
  </label>
  <input
  type="date"
  id={`passenger-${index}-expiry`}
  name={`passenger-${index}-expiry`}
  key={`expiry-${index}-${p.passportExpiry}`}
  value={p.passportExpiry || ''}
  onChange={(e) => {
    const value = e.target.value;
    console.log(`📅 Passenger ${index + 1} (${passengerType}) expiry set to:`, value);
    const updated = additionalPassengers.map((passenger, idx) => {
      if (idx === index) {
        return { ...passenger, passportExpiry: value };
      }
      return passenger;
    });
    setAdditionalPassengers(updated);
  }}
  onBlur={(e) => {
    const value = e.target.value;
    if (value && value !== p.passportExpiry) {
      console.log(`📅 Passenger ${index + 1} (${passengerType}) expiry synced on blur:`, value);
      const updated = additionalPassengers.map((passenger, idx) => {
        if (idx === index) {
          return { ...passenger, passportExpiry: value };
        }
        return passenger;
      });
      setAdditionalPassengers(updated);
    }
  }}
  className={inputCls}
  required={isNorthAmerica}  // ✅ Always required for North America
  disabled={false}  // ✅ Never disabled for North America
  min={new Date().toISOString().split('T')[0]}
/>

</div>

      <div className="md:col-span-2">
        <label className="block text-xs font-medium text-gray-500 mb-1">
          Passport Issuing Authority
          <span className="text-red-500 ml-1">
            {isNorthAmerica ? '*' : (p.type === 'adult' ? '*' : '')}
          </span>
        </label>
       <input
  type="text"
  id={`passenger-${index}-issuing`}
  name={`passenger-${index}-issuing`}
  value={p.passportIssuingAuthority || ''}
  onChange={(e) => {
    const value = e.target.value;
    console.log(`🏛️ Passenger ${index + 1} (${passengerType}) issuing authority set to:`, value);
    const updated = [...additionalPassengers];
    updated[index] = { ...updated[index], passportIssuingAuthority: value };
    setAdditionalPassengers(updated);
  }}
  onBlur={(e) => {
    const value = e.target.value;
    if (value && value !== p.passportIssuingAuthority) {
      console.log(`🏛️ Passenger ${index + 1} (${passengerType}) issuing authority synced on blur:`, value);
      const updated = [...additionalPassengers];
      updated[index] = { ...updated[index], passportIssuingAuthority: value };
      setAdditionalPassengers(updated);
    }
  }}
  className={inputCls}
  placeholder="e.g., Nigerian Immigration Service"
  required={isNorthAmerica} 
  disabled={false}  
/>
      </div>
     <div className="md:col-span-2">
  <label className="block text-xs font-medium text-gray-500 mb-1">
    Passport Issue Country
  </label>
  <input
    type="text"
    id={`passenger-${index}-country`}
    name={`passenger-${index}-country`}
    value={p.passportIssueCountry || ''}
    onChange={(e) => {
      const value = e.target.value;
      console.log(`🌍 Passenger ${index + 1} (${passengerType}) issue country set to:`, value);
      const updated = [...additionalPassengers];
      updated[index] = { ...updated[index], passportIssueCountry: value };
      setAdditionalPassengers(updated);
    }}
    onBlur={(e) => {
      const value = e.target.value;
      if (value && value !== p.passportIssueCountry) {
        console.log(`🌍 Passenger ${index + 1} (${passengerType}) issue country synced on blur:`, value);
        const updated = [...additionalPassengers];
        updated[index] = { ...updated[index], passportIssueCountry: value };
        setAdditionalPassengers(updated);
      }
    }}
    className={inputCls}
    placeholder="Nigeria"
    disabled={false}
  />
</div>

    </div>
  </div>
)}

    </div>
  );
})}
              </div>
            )}
  
           {/* ========== TRIP SUMMARY ========== */}
<div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
  <h2 className="text-lg font-semibold text-gray-900 mb-4">Trip summary</h2>
  <div className="flex items-start gap-4">
    <div className="w-12 h-12 rounded-xl bg-gray-100 flex items-center justify-center">
    {isHotel ? (
  <i className="fa-solid fa-hotel text-orange-600 text-2xl" aria-hidden />
) : isFlight ? (
  <i className="fa-solid fa-plane text-blue-600 text-2xl" aria-hidden />
) : (
  <i className="fa-solid fa-car text-emerald-600 text-2xl" aria-hidden />
)}
    </div>
    <div className="flex-1">

    <h3 className="font-semibold text-gray-900">
      {(actualItem as any)?.isMultiCity
        ? 'Multi-City Flight'
        : isHotel
          ? (
              (actualItem as any).hotelName ||
              (actualItem as any).hotel?.title ||
              (actualItem as any).hotel?.name ||
              (actualItem as any).name ||
              actualItem.title ||
              'Hotel'
            )
          : actualItem.title}
    </h3>

    {/* ✅ Subtitle: for hotels show the address, otherwise route/subtitle */}
    <p className="text-sm text-gray-500">
      {(actualItem as any)?.isMultiCity && (actualItem as any)?.allSegments ? (
        (actualItem as any).allSegments.map((s: any, i: number, arr: any[]) => 
          `${s.from || s.Departure} → ${s.to || s.Destination}${i < arr.length - 1 ? ', ' : ''}`
        )
      ) : isHotel ? (
        [
          (actualItem as any).hotelAddress,
          (actualItem as any).hotelCity,
          (actualItem as any).hotelCountry,
        ]
          .filter(Boolean)
          .join(', ') ||
        (actualItem as any).hotel?.address ||
        (actualItem as any).address ||
        actualItem.subtitle ||
        'Hotel booking'
      ) : actualItem.subtitle}
    </p>

    {/* ✅ Check-in / Check-out dates for hotels */}
{isHotel && (() => {
  const ci = (actualItem as any).checkInDate || searchParams?.checkInDate;
  const co = (actualItem as any).checkOutDate || searchParams?.checkOutDate;
  if (!ci || !co) return null;

  const fmt = (d: string) => {
    try {
      return new Date(d).toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return d;
    }
  };

  return (
    <p className="text-xs text-gray-600 mt-1 flex items-center gap-1.5 flex-wrap">
      <i className="fa-solid fa-calendar-days text-gray-400 text-xs shrink-0" aria-hidden />
      <span>{fmt(ci)}</span>
      <span className="text-gray-400">→</span>
      <span>{fmt(co)}</span>
      <span className="text-gray-400">·</span>
      <span>{tripNights} night{tripNights > 1 ? 's' : ''}</span>
    </p>
  );
})()}

    </div>
  </div>

  {/* ✅ NEW: Multi-room breakdown */}
  {isHotel &&
    (actualItem as any)?.isMultiRoom &&
    Array.isArray((actualItem as any)?.rooms) &&
    (actualItem as any).rooms.length > 0 && (
      <div className="mt-4 pt-4 border-t border-gray-100">
        <h4 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
        <i className="fa-solid fa-hotel text-[#33a8da]" aria-hidden />
          {(actualItem as any).totalRooms ||
            (actualItem as any).rooms.reduce(
              (sum: number, r: any) => sum + (r?.quantity || 1),
              0
            )}{' '}
          Room
          {((actualItem as any).totalRooms ||
            (actualItem as any).rooms.reduce(
              (sum: number, r: any) => sum + (r?.quantity || 1),
              0
            )) > 1
            ? 's'
            : ''}{' '}
          Selected
        </h4>

        <div className="space-y-2">
          {((actualItem as any).rooms as any[]).map((r: any, idx: number) => {
            const rate = r?.rate || {};
            const qty = r?.quantity || 1;
            const roomPrice = rate?.price?.total || 0;
            const roomCurrency = rate?.price?.currency || offerCurrency;
            const lineTotal = roomPrice * qty;

            const bedTypes = Array.isArray(rate?.bedTypes) ? rate.bedTypes : [];
            const bedDisplay = bedTypes
              .map(
                (b: any) =>
                  `${b.quantity > 1 ? `${b.quantity} × ` : ''}${b.type || 'Bed'}`
              )
              .join(' • ');

            const desc = String(rate?.description || '').toUpperCase();
            const boardLabel =
              /BED\s*&\s*BREAKFAST|BED AND BREAKFAST/.test(desc)
                ? 'Breakfast Included'
                : /HALF\s*BOARD/.test(desc)
                ? 'Half Board'
                : /FULL\s*BOARD/.test(desc)
                ? 'Full Board'
                : /ROOM\s*ONLY/.test(desc)
                ? 'Room Only'
                : '';

            return (
              <div
                key={idx}
                className="flex items-start justify-between p-3 bg-gray-50 rounded-lg border border-gray-100"
              >
                <div className="flex-1 min-w-0 pr-3">
                  <p className="text-sm font-semibold text-gray-900">
                    {qty} × {rate?.name || rate?.type || 'Room'}
                  </p>
                  {bedDisplay && (
                   <p className="text-xs text-gray-500 mt-0.5 inline-flex items-center gap-1">
                   <i className="fa-solid fa-bed" aria-hidden /> {bedDisplay}
                 </p>
                  )}
                  {boardLabel && (
                    <p className="text-xs text-gray-500 mt-0.5 inline-flex items-center gap-1">
                    <i className="fa-solid fa-utensils" aria-hidden /> {boardLabel}
                  </p>
                  )}
                  {rate?.cancellationDeadline && (
                    <p className="text-xs text-green-600 mt-0.5 inline-flex items-center gap-1">
                    <i className="fa-solid fa-circle-check" aria-hidden /> Free cancellation
                  </p>
                  )}
                </div>
                <p className="text-sm font-bold text-gray-900 flex-shrink-0">
                  {roomCurrency} {Math.round(lineTotal).toLocaleString()}
                </p>
              </div>
            );
          })}

          {/* Subtotal */}
          <div className="flex justify-between items-center pt-3 border-t border-gray-200 mt-2">
            <span className="text-xs font-semibold text-gray-600">
              Total for {tripNights} night{tripNights > 1 ? 's' : ''}
            </span>
            <span className="text-base font-black text-[#33a8da]">
              {displayTotalDue}
            </span>
          </div>
        </div>
      </div>
    )}

  {/* ========== FLIGHT ROUTE WITH STOPS ========== */}
  {isFlight && (actualItem as any)?.stopInformation && (
    <div className="mt-4 pt-4 border-t border-gray-100">
      <h4 className="text-sm font-semibold text-gray-700 mb-3">Route</h4>
      
      {/* Get departure and arrival codes */}
      {(() => {
        const depCode = extendedItem.departureAirport?.substring(0, 3) || 
                        extendedItem.origin?.substring(0, 3) || 
                        searchParams?.segments?.[0]?.from?.substring(0, 3) || 
                        'DEP';
                        
        const arrCode = extendedItem.arrivalAirport?.substring(0, 3) || 
                        extendedItem.destination?.substring(0, 3) || 
                        searchParams?.segments?.[0]?.to?.substring(0, 3) || 
                        'ARR';
        
        const depName = extendedItem.departureAirport || 
                        extendedItem.origin || 
                        searchParams?.segments?.[0]?.from || 
                        'Departure';
                        
        const arrName = extendedItem.arrivalAirport || 
                        extendedItem.destination || 
                        searchParams?.segments?.[0]?.to || 
                        'Arrival';
        
        const stops = (actualItem as any)?.stopInformation?.stopsList || [];
        const totalStops = (actualItem as any)?.stopInformation?.totalStops || 0;
        
        return (
          <div>
            {/* Route visualization */}
            <div className="relative">
              {/* Flight path line */}
              <div className="absolute top-1/2 left-0 right-0 h-[2px] bg-gray-300 -translate-y-1/2 z-0"></div>
              
              <div className="relative z-10 flex items-center justify-between">
                {/* Departure */}
                <div className="text-center flex-shrink-0">
                  <div className="w-12 h-12 rounded-full bg-blue-100 border-2 border-blue-400 flex items-center justify-center mx-auto shadow-sm">
                    <span className="text-xs font-bold text-blue-700">{depCode}</span>
                  </div>
                  <p className="text-[10px] font-medium text-gray-600 mt-1 max-w-[80px] truncate">{depName}</p>
                  <p className="text-[8px] text-gray-400">Departure</p>
                </div>
                
                {/* Stops */}
                {stops.length > 0 ? (
                  <div className="flex-1 flex items-center justify-center px-2">
                    {stops.map((stop: any, idx: number) => (
                      <div key={idx} className="flex items-center flex-1">
                        <div className="flex flex-col items-center flex-1">
                          <div className="relative">
                            <div className="w-4 h-4 rounded-full bg-amber-500 border-2 border-white shadow-md z-10"></div>
                            <div className="absolute -top-1 -right-1 w-3 h-3">
                              <div className="animate-ping absolute w-3 h-3 rounded-full bg-amber-400 opacity-75"></div>
                            </div>
                          </div>
                          <p className="text-[10px] font-medium text-amber-700 mt-1">{stop.location?.substring(0, 15) || 'Stop'}</p>
                          <p className="text-[8px] text-gray-400">{stop.duration || 'N/A'}</p>
                          <p className="text-[8px] text-gray-400">{stop.airline} {stop.flightNumber}</p>
                        </div>
                        
                        {idx < stops.length - 1 && (
                          <div className="flex-1 h-[2px] bg-gray-300 relative">
                            <div className="absolute -top-1 left-1/2 transform -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-gray-400"></div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  /* Non-stop flight */
                  <div className="flex-1 flex items-center justify-center px-4">
                    <div className="flex-1 h-[2px] bg-green-400 relative">
                      <div className="absolute -top-1 left-1/2 transform -translate-x-1/2">
                      <i className="fa-solid fa-check text-green-500 text-sm" aria-hidden />
                      </div>
                    </div>
                    <span className="text-[10px] font-medium text-green-600 bg-green-50 px-3 py-1 rounded-full ml-2 whitespace-nowrap inline-flex items-center gap-1">
  <i className="fa-solid fa-plane" aria-hidden /> Non-stop
</span>
                  </div>
                )}
                
                {/* Arrival */}
                <div className="text-center flex-shrink-0">
                  <div className="w-12 h-12 rounded-full bg-green-100 border-2 border-green-400 flex items-center justify-center mx-auto shadow-sm">
                    <span className="text-xs font-bold text-green-700">{arrCode}</span>
                  </div>
                  <p className="text-[10px] font-medium text-gray-600 mt-1 max-w-[80px] truncate">{arrName}</p>
                  <p className="text-[8px] text-gray-400">Arrival</p>
                </div>
              </div>
            </div>
            
            {/* Stop summary */}
            {stops.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                <span className="text-xs text-amber-600 bg-amber-50 px-3 py-1 rounded-full flex items-center gap-1">
                <i className="fa-solid fa-suitcase-rolling" aria-hidden />
                  {stops.length} stop{stops.length > 1 ? 's' : ''}
                </span>
                <span className="text-xs text-gray-500">
                  {stops.map((s: any) => s.location).join(' → ')}
                </span>
              </div>
            )}
          </div>
        );
      })()}
    </div>
  )}

  {/* ========== MULTI-CITY ROUTE DISPLAY ========== */}
  {isFlight && (actualItem as any)?.isMultiCity && (actualItem as any)?.allSegments && (
    <div className="mt-4 pt-4 border-t border-gray-100">
      <h4 className="text-sm font-semibold text-gray-700 mb-3">Multi-City Route</h4>
      <div className="space-y-3">
        {(actualItem as any).allSegments.map((segment: any, idx: number) => (
          <div key={idx} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border border-gray-100">
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-xs font-bold text-blue-700">
              {idx + 1}
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-gray-900">{segment.from || segment.Departure}</span>
                <i className="fa-solid fa-arrow-right text-gray-400 text-sm" aria-hidden />
                <span className="font-semibold text-gray-900">{segment.to || segment.Destination}</span>
              </div>
              <p className="text-xs text-gray-500">
                {segment.date || segment.DepartureDate ? new Date(segment.date || segment.DepartureDate).toLocaleDateString(undefined, { 
                  weekday: 'short', 
                  month: 'short', 
                  day: 'numeric' 
                }) : 'Date TBD'}
              </p>
            </div>
          </div>
        ))}
        <div className="text-xs text-gray-400 italic">
          {(actualItem as any).allSegments.length} segments • Multi-city booking
        </div>
      </div>
    </div>
  )}

  {/* ✅ CAR RENTAL DETAILS */}
  {isCar && (
    <div className="mt-4 pt-4 border-t border-gray-100">
      <h3 className="text-md font-semibold text-gray-900 mb-3">Vehicle Details</h3>
      
      {/* Vehicle Specs - Compact Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
        <div className="bg-gray-50 rounded-lg p-2 text-center">
          <p className="text-[10px] text-gray-500">Category</p>
          <p className="text-sm font-medium text-gray-900">
            {extendedItem.vehicle?.category === 'ST' ? 'Standard' : 
             extendedItem.vehicle?.category === 'BU' ? 'Business' : 
             extendedItem.vehicle?.category === 'FC' ? 'First Class' : 
             extendedItem.vehicle?.category || 'Standard'}
          </p>
        </div>
        <div className="bg-gray-50 rounded-lg p-2 text-center">
          <p className="text-[10px] text-gray-500">Seats</p>
          <p className="text-sm font-medium text-gray-900">
            {extendedItem.vehicle?.seats?.[0]?.count || 'N/A'}
          </p>
        </div>
        <div className="bg-gray-50 rounded-lg p-2 text-center">
          <p className="text-[10px] text-gray-500">Baggage</p>
          <p className="text-sm font-medium text-gray-900">
            {extendedItem.vehicle?.baggages?.[0]?.count || 'N/A'}
          </p>
        </div>
        <div className="bg-gray-50 rounded-lg p-2 text-center">
          <p className="text-[10px] text-gray-500">Provider</p>
          <p className="text-sm font-medium text-gray-900">
            {extendedItem.serviceProvider?.name || extendedItem.provider || 'N/A'}
          </p>
        </div>
      </div>
      
      {/* Pickup & Dropoff - Compact */}
<div className="grid grid-cols-2 gap-3 mb-3">
  <div className="bg-gray-50 rounded-lg p-2">
    <p className="text-[10px] text-gray-500">Pickup</p>
    <p className="text-sm font-medium text-gray-900">
      {extendedItem.start?.locationCode || 'N/A'}
    </p>
    <p className="text-[10px] text-gray-400">
      {extendedItem.start?.dateTime ? new Date(extendedItem.start.dateTime).toLocaleString() : ''}
    </p>
    {/* ✅ Only render address if it's a string, not an object */}
    {extendedItem.start?.address && typeof extendedItem.start.address === 'string' && (
      <p className="text-[10px] text-gray-400">
        {extendedItem.start.address}
      </p>
    )}
    {/* ✅ If address is an object with countryCode, render it properly */}
    {extendedItem.start?.address && typeof extendedItem.start.address === 'object' && (
      <p className="text-[10px] text-gray-400">
        {extendedItem.start.address.countryCode || ''}
      </p>
    )}
  </div>
  <div className="bg-gray-50 rounded-lg p-2">
    <p className="text-[10px] text-gray-500">Dropoff</p>
    <p className="text-sm font-medium text-gray-900">
      {extendedItem.end?.locationCode || 'N/A'}
    </p>
    <p className="text-[10px] text-gray-400">
      {extendedItem.end?.dateTime ? new Date(extendedItem.end.dateTime).toLocaleString() : ''}
    </p>
    {/* ✅ Only render address if it's a string, not an object */}
    {extendedItem.end?.address && typeof extendedItem.end.address === 'string' && (
      <p className="text-[10px] text-gray-400">
        {extendedItem.end.address}
      </p>
    )}
    {/* ✅ If address is an object with countryCode, render it properly */}
    {extendedItem.end?.address && typeof extendedItem.end.address === 'object' && (
      <p className="text-[10px] text-gray-400">
        {extendedItem.end.address.countryCode || ''}
      </p>
    )}
  </div>
</div>
      
      {/* ✅ CANCELLATION POLICY - FULL DETAILS */}
      {extendedItem.cancellationRules && extendedItem.cancellationRules.length > 0 && (
        <div className="mt-3">
          <h4 className="text-sm font-semibold text-gray-700 mb-2">Cancellation Policy</h4>
          <div className="space-y-2">
            {extendedItem.cancellationRules.map((rule: {
              ruleDescription: string;
              feeType?: string;
              feeValue?: string;
              metricType?: string;
              metricMin?: string;
              metricMax?: string;
            }, idx: number) => (
              <div key={idx} className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                <p className="text-sm text-gray-700">{rule.ruleDescription}</p>
                {rule.feeType && (
                  <p className="text-xs text-gray-500 mt-1">
                    {rule.feeValue === '0' || (rule.feeValue === '0%') ? (
                     <span className="text-green-600 font-medium inline-flex items-center gap-1">
                     <i className="fa-solid fa-circle-check" aria-hidden /> Free cancellation
                   </span>
                    ) : (
                      <span>Fee: {rule.feeValue}% {rule.feeType} 
                        {rule.metricMin && rule.metricMax && ` (${rule.metricMin} - ${rule.metricMax} ${rule.metricType})`}
                        {rule.metricMin && !rule.metricMax && ` (${rule.metricMin}+ ${rule.metricType})`}
                      </span>
                    )}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}


      
      
{/* Car Rental Agreement Checkbox */}
<div className="mt-3 flex items-start gap-2 p-3 bg-gray-50 rounded-lg">
  <input
    type="checkbox"
    id="carRentalPolicy"
    checked={agreedToPolicy}  // ✅ This should be linked
    onChange={(e) => setAgreedToPolicy(e.target.checked)}  // ✅ This updates the state
    className="mt-0.5 w-4 h-4 text-[#33a8da] border-gray-300 rounded focus:ring-[#33a8da]"
    required
    disabled={!!extBooking}
  />
  <label htmlFor="carRentalPolicy" className="text-xs text-gray-700">
    I have read and agree to the <span className="font-semibold">Rental Terms & Conditions</span> and 
    <span className="font-semibold"> Cancellation Policy</span>.
  </label>
</div>
    </div>
  )}

  {/* ✅ HOTEL CANCELLATION POLICY - ONLY FOR HOTELS */}
  {isHotel && (
    <div className="mt-6 pt-6 border-t border-gray-100">
      <h3 className="text-md font-semibold text-gray-900 mb-3">Cancellation Policy</h3>
      <div className="space-y-3">
        {(actualItem as any)?.cancellationPolicy ? (
          <div className="p-4 bg-gray-50 rounded-xl border border-gray-200">
            <p className="text-sm text-gray-700 leading-relaxed">
              {(actualItem as any).cancellationPolicy}
            </p>
          </div>
        ) : (
          <p className="text-sm text-gray-600">Please review the cancellation policy carefully.</p>
        )}
        
        {(actualItem as any)?.policies && (actualItem as any).policies.length > 0 && (
          <div className="mt-3 p-4 bg-blue-50 rounded-xl border border-blue-100">
            <p className="text-xs font-semibold text-blue-800 mb-2">Additional Policies:</p>
            <ul className="space-y-1">
              {(actualItem as any).policies.map((policy: any, idx: number) => (
                <li key={idx} className="text-xs text-blue-700">
                  • {policy.type?.replace(/_/g, ' ')}: {policy.text}
                </li>
              ))}
            </ul>
          </div>
        )}
        
        <div className="flex items-start gap-2 mt-4 p-3 bg-gray-50 rounded-lg">
          <input
            type="checkbox"
            id="cancellationPolicy"
            checked={agreedToPolicy}
            onChange={(e) => setAgreedToPolicy(e.target.checked)}
            className="mt-1 w-4 h-4 text-[#33a8da] border-gray-300 rounded focus:ring-[#33a8da]"
            required
            disabled={!!extBooking}
          />
          <label htmlFor="cancellationPolicy" className="text-sm text-gray-700">
            I have read and agree to the cancellation policy.
          </label>
        </div>
      </div>
    </div>
  )}

  {/* ✅ TERMS & CONDITIONS - ONLY FOR FLIGHTS */}
  {displayedTerms.length > 0 && !extBooking && isFlight && (
    <div className="mt-6 pt-6 border-t border-gray-100">
      <h3 className="text-md font-semibold text-gray-900 mb-3">Terms & Conditions</h3>
      <div className="max-h-60 overflow-y-auto bg-gray-50 rounded-xl p-4 mb-4">
        <ul className="space-y-2">
          {displayedTerms.map((term, idx) => (
            <li key={idx} className="text-xs text-gray-600 flex gap-2">
              <span className="text-[#33a8da] font-bold">•</span>
              <span>{term}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )}
</div>
          </div>
  
{/* ========== PRICE SIDEBAR ========== */}
<aside className="w-full lg:w-[380px]">
  <div className="bg-white rounded-2xl shadow-lg p-6 sticky top-24 border border-gray-100">
    <h3 className="text-lg font-semibold text-gray-900 mb-4">Price details</h3>
    {isHotel && (actualItem as any)?.isMultiRoom && (
  <div className="mb-3 px-3 py-2 bg-[#33a8da]/10 border border-[#33a8da]/20 rounded-lg text-xs font-semibold text-[#33a8da] inline-flex items-center gap-1.5">
  <i className="fa-solid fa-hotel" aria-hidden />
  {(actualItem as any).totalRooms} room
    {(actualItem as any).totalRooms > 1 ? 's' : ''} • {tripNights} night
    {tripNights > 1 ? 's' : ''}
  </div>
)}

    <div className="mb-4 text-xs text-gray-500 flex items-center gap-1">
      <span> All prices in {currency.code} ({currency.symbol})</span>
    </div>

    <div className="space-y-3 mb-6">
      {/* Base Price */}
      <div className="flex justify-between items-center">
        <span className="text-xs font-medium text-gray-500">
          {isCar ? 'Base Rate' : isFlight ? 'Base Fare' : 'Base Price'}
        </span>
        <span className="text-sm font-semibold text-gray-900">{displayBasePrice}</span>
      </div>

{/* ✅ CAR RENTAL: Combined Service Fee + Taxes as ONE LINE */}
{isCar && carPriceBreakdown && (
  <>
    {(carPriceBreakdown.markupAmount > 0 || 
      carPriceBreakdown.serviceFee > 0 || 
      carPriceBreakdown.combinedTaxes > 0) && (
      <div className="flex justify-between items-center pt-1 border-t border-gray-100">
        <span className="text-xs font-medium text-gray-500">
          Service Fee
        </span>
        <span className="text-sm font-semibold text-gray-900">
          {formatPrice(
            (carPriceBreakdown.markupAmount || 0) + 
            (carPriceBreakdown.serviceFee || 0) + 
            (carPriceBreakdown.combinedTaxes || 0),
            displayCurrency
          )}
        </span>
      </div>
    )}
  </>
)}

      {/* Flight: Taxes */}
      {isFlight && combinedTaxes > 0 && (
        <div className="flex justify-between items-center pt-1 border-t border-gray-100">
          <span className="text-xs font-medium text-gray-500">Taxes</span>
          <span className="text-sm font-semibold text-gray-900">{displayCombinedTaxes}</span>
        </div>
      )}

      {/* Hotel: Service Fee */}
      {isHotel && serviceFee > 0 && (
        <div className="flex justify-between items-center pt-1 border-t border-gray-100">
          <span className="text-xs font-medium text-gray-500">Service Fee</span>
          <span className="text-sm font-semibold text-gray-900">{displayServiceFee}</span>
        </div>
      )}

      {/* Applied Promo/Discount */}
      {appliedPromo && (
        <div className="flex justify-between items-center text-xs font-bold text-green-600 pt-1">
          <span>Discount ({appliedPromo.code})</span>
          <span>- {formattedDiscountedTotal}</span>
        </div>
      )}

      {/* Total Fare */}
      <div className="flex justify-between items-center pt-3 border-t border-gray-100">
        <span className="text-sm font-bold text-gray-900">Total Fare</span>
        <span className="text-xl font-black text-[#33a8da]">{displayTotalDue}</span>
      </div>

      {breakdownDescription && !isDuffel && (
  <div className="mt-2 text-[10px] text-gray-400 border-t border-gray-50 pt-2 text-center">
    {breakdownDescription}
  </div>
)}
    </div>

    {/* Voucher Section */}
    {!extBooking && (
      <div className="pt-3 border-t border-gray-100">
        <label className="block text-xs font-medium text-gray-500 mb-2">Voucher code</label>
        <div className="flex gap-2">
          <input
            type="text"
            value={voucherCode}
            onChange={(e) => setVoucherCode(e.target.value.toUpperCase())}
            placeholder="Enter code"
            className="flex-1 px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#33a8da]/20 focus:border-[#33a8da]"
          />
          <button
            type="button"
            disabled={isValidatingVoucher || !voucherCode.trim()}
            onClick={handleApplyVoucher}
            className="px-4 py-2 bg-[#33a8da] text-white text-sm font-medium rounded-lg hover:bg-[#2c98c7] disabled:opacity-50"
          >
            Apply
          </button>
        </div>
        {voucherError && <p className="mt-1 text-xs text-red-500">{voucherError}</p>}
        {voucherApplied?.valid && (
          <p className="mt-1 text-xs text-green-600">
            Discount: {currencySymbol(offerCurrency)}{voucherApplied.discountAmount?.toLocaleString()} off
          </p>
        )}
      </div>
    )}

    {/* Terms & Conditions Checkbox (Flights only) */}
    {displayedTerms.length > 0 && !extBooking && isFlight && (
      <div className="mt-4 pt-4 border-t border-gray-100">
        <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-xl">
          <input
            type="checkbox"
            id="termsAndConditions"
            checked={agreedToTerms}
            onChange={(e) => setAgreedToTerms(e.target.checked)}
            className="mt-1 w-4 h-4 text-[#33a8da] border-gray-300 rounded focus:ring-[#33a8da]"
            required
          />
          <label htmlFor="termsAndConditions" className="text-sm text-gray-700">
            I have read and agree to the <span className="font-semibold">Terms & Conditions</span> and
            <span className="font-semibold"> Cancellation Policy</span>.
          </label>
        </div>
      </div>
    )}

    {/* Proceed Button */}
    <button
      onClick={handleCompleteBooking}
      disabled={
        isBooking || isCreating ||
        (isHotel && !agreedToPolicy) ||
        (isFlight && displayedTerms.length > 0 && !agreedToTerms) ||
        (passportRequired && isLoggedIn && isPassportIncomplete && !shouldSkipPassport) ||
        isCheckingPassport
      }
      className="w-full bg-[#33a8da] text-white font-medium py-3 rounded-xl hover:bg-[#2c98c7] transition disabled:opacity-50 mt-4"
    >
      {isCheckingPassport ? 'Checking passport...' :
        isCreating ? 'Creating Booking...' :
          isBooking ? 'Please wait...' :
            extBooking ? 'Proceed to Payment' : 'Continue to payment'}
    </button>

    {/* Secure Checkout */}
    <p className="mt-4 text-xs text-gray-400 text-center flex items-center justify-center gap-1.5">
  <i className="fa-solid fa-shield-halved text-green-500 text-xs" aria-hidden />
  Secure checkout
</p>
  </div>
</aside>
        </div>
      </div>
    </div>
  );
};
  
export default ReviewTrip;
'use client';
import React, { useState, useMemo, useEffect, useCallback } from "react";
import { useLanguage } from "../context/LanguageContext";
import type { SearchResult as BaseSearchResult } from "../lib/types";
import { type Airline, createAirlinesMap } from "../lib/duffel-airlines";
import { HotelListImage } from "./HotelListImage";
import CompactSearchBox from "./CompactSearchBox";
import { useRouter } from "next/navigation";
import { selectWakanowFlight } from "@/lib/wakanow-api";
import toast from "react-hot-toast";
import api from "@/lib/api";
import { extractAmenities } from "@/lib/amenities"; 
import {
  resolveCityName,
  getCityCenter,
  distanceMeters,
  formatDistance,
} from '@/lib/cities';


interface ExtendedSearchResult extends Omit<BaseSearchResult, 'price'> {
  amenities?: string[];
  price?: string | number | {
    total?: string;
    base?: string;
    currency?: string;
    original_total?: string;
    original_currency?: string;
  };
  technicalStops?: any[];
  hasTechnicalStops?: boolean;
  totalTechnicalStops?: number;
  stopInformation?: any;
  bookingId?: string;
  terms_and_conditions?: {
    TermsAndConditions: string[];
    TermsAndConditionImportantNotice: string;
  } | null;
  final_price?: string;
  original_price?: string;
  car_original_currency?: string;
  base_price?: string;
  start?: {
    locationCode?: string;
    dateTime?: string;
    address?: {
      countryCode?: string;
    };
  };
  end?: {
    locationCode?: string;
    dateTime?: string;
    address?: {
      countryCode?: string;
    };
  };
  quotation?: {
    monetaryAmount?: string;
    currencyCode?: string;
    base?: {
      monetaryAmount?: string;
    };
    totalTaxes?: {
      monetaryAmount?: string;
    };
  };
  vehicle?: {
    code?: string;
    category?: string;
    description?: string;
    imageURL?: string;
    baggages?: Array<{
      count?: number;
      size?: string;
    }>;
    seats?: Array<{
      count: number;
    }>;
  };
  serviceProvider?: {
    code?: string;
    name?: string;
    logoUrl?: string;
    settings?: string[];
    termsUrl?: string;
    isPreferred?: boolean;
  };
  partnerInfo?: {
    serviceProvider?: {
      code?: string;
      name?: string;
      termsUrl?: string;
      isPreferred?: boolean;
      logoUrl?: string;
    };
  };
  distance?: {
    value?: number;
    unit?: string;
  };
  converted?: {
    monetaryAmount?: string;
    currencyCode?: string;
    base?: {
      monetaryAmount?: string;
    };
    totalTaxes?: {
      monetaryAmount?: string;
    };
  };
  supportedPaymentInstruments?: Array<{
    vendorCode?: string;
    description?: string;
  }>;
  methodsOfPaymentAccepted?: string[];
  conditionSummary?: Array<{
    descriptions?: Array<{
      descriptionType?: string;
      text?: string;
    }>;
  }>;
  stops?: string;
  vehicleCode?: string;
  vehicleCategory?: string;
  seats?: number;
  transmission?: string;
  fuelType?: string;
  cancellationPolicy?: string;
  providerLogo?: string;
  termsUrl?: string;
  pickupLocation?: string;
  dropoffLocation?: string;
  pickupDateTime?: string;
  dropoffDateTime?: string;
  originalPrice?: string;
  originalCurrency?: string;
  conversionFee?: string;
  conversionNote?: string;
  duration?: string;
  isRefundable?: boolean;
  airlineCode?: string;
  offer_request_id?: string;
  offer_id?: string;
  total_amount?: string;
  total_currency?: string;
  base_amount?: string;
  base_currency?: string;
  tax_amount?: string;
  tax_currency?: string;
  original_amount?: string;
  original_currency?: string;
  conversion_fee?: string;
  conversion_fee_percentage?: number;
  price_after_conversion?: string;
  markup_percentage?: number;
  markup_amount?: string;
  final_amount?: string;
  currency?: string;
  owner?: {
    id?: string;
    name?: string;
    iata_code?: string;
    logo_symbol_url?: string;
    logo_lockup_url?: string;
    conditions_of_carriage_url?: string;
  };
  slices?: Array<{
    duration?: string;
    segments: Array<{
      departing_at: string;
      arriving_at: string;
      duration?: string;
      origin: {
        iata_code: string;
        name: string;
        city?: {
          name: string;
        };
        city_name?: string;
      };
      destination: {
        iata_code: string;
        name: string;
        city?: {
          name: string;
        };
        city_name?: string;
      };
      operating_carrier?: {
        name: string;
        iata_code: string;
        logo_symbol_url?: string;
      };
      marketing_carrier?: {
        name: string;
        iata_code: string;
        logo_symbol_url?: string;
      };
      flight_number?: string;
      marketing_carrier_flight_number?: string;
      passengers?: Array<{
        baggages?: Array<{
          type: string;
          quantity: number;
        }>;
        cabin_class_marketing_name?: string;
      }>;
    }>;
  }>;
  flightItineraries?: Array<{
    duration?: string;
    segments: Array<{
      departure?: {
        iataCode?: string;
        at?: string;
      };
      arrival?: {
        iataCode?: string;
        at?: string;
      };
      carrierCode?: string;
      number?: string;
      aircraft?: {
        code?: string;
      };
      operating?: {
        carrierCode?: string;
      };
    }>;
  }>;
  priceDetails?: {
    total?: string;
    currency?: string;
    base?: string;
    fees?: Array<{
      amount?: string;
      type?: string;
    }>;
    grandTotal?: string;
  };
  traveler_pricings?: Array<{
    traveler_id?: string;
    fare_option?: string;
    traveler_type?: string;
    price?: {
      currency?: string;
      total?: string;
      base?: string;
    };
    fare_details_by_segment?: Array<{
      segment_id?: string;
      cabin?: string;
      fare_basis?: string;
      branded_fare?: string;
      class?: string;
      included_checked_bags?: {
        quantity?: number;
      };
    }>;
  }>;
  payment_requirements?: {
    requires_instant_payment: boolean;
    price_guarantee_expires_at?: string | null;
    payment_required_by?: string;
  };
  created_at?: string;
  updated_at?: string;
  expires_at?: string;
  total_emissions_kg?: string;
  live_mode?: boolean;
  partial?: boolean;
  supported_passenger_identity_document_types?: string[];
  passenger_identity_documents_required?: boolean;
  supported_loyalty_programmes?: string[];
  conditions?: {
    refund_before_departure?: {
      allowed: boolean;
      penalty_amount?: string | null;
      penalty_currency?: string | null;
    };
    change_before_departure?: {
      allowed: boolean;
      penalty_amount?: string | null;
      penalty_currency?: string | null;
    };
  };
  departureAirport?: string;
  arrivalAirport?: string;
  departureCity?: string;
  arrivalCity?: string;
  departureTime?: string;
  arrivalTime?: string;
  airlineName?: string;
  airlineLogo?: string;
  stopCount?: number;
  stopText?: string;
  flightNumber?: string;
  cabin?: string;
  baggage?: string;
  displayPrice?: string;
  rawPrice?: number;
  isRoundTrip?: boolean;
  outboundTimeOfDay?: string;
  outboundArrivalTimeOfDay?: string;
  returnFlight?: {
    departureAirport?: string;
    arrivalAirport?: string;
    departureCity?: string;
    arrivalCity?: string;
    departureTime?: string;
    arrivalTime?: string;
    flightNumber?: string;
    duration?: string;
    stopCount?: number;
    timeOfDay?: string;
    arrivalTimeOfDay?: string;
  };
  realData?: {
    vehicle?: {
      imageURL?: string;
    };
    imageURL?: string;
    airlineCode?: string;
    airlineLogo?: string;
    departureTime?: string;
    arrivalTime?: string;
    departureAirport?: string;
    arrivalAirport?: string;
    slices?: Array<any>;
    [key: string]: any;
  };
  type?: "flights" | "hotels" | "car-rentals";
  provider: string;
  isWakanow?: boolean;
  isWakanowDomestic?: boolean;
  selectData?: string;
  originalSelectData?: string;
  originalShortToken?: string;
  bookingData?: {
    selectData?: string;
    bookingData?: string;
    wakanowSelectData?: string;
    bookingId?: string;
    originalShortToken?: string;
    [key: string]: any;
  };
  legs?: Array<{
    number: string;
    from: string;
    fromName: string;
    to: string;
    toName: string;
    departureTime: string;
    arrivalTime: string;
    duration: string;
    airline: string;
    flightNumber: string;
    cabinClass: string;
    bookingClass: string;
  }>;
  fareRules?: string[];
  penaltyRules?: string[] | null;
  originalPriceAmount?: number;
  originalPriceCurrency?: string;
  _isRealData?: boolean;
  _isBooking?: boolean;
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
  basePrice?: number;
  markupAmount?: number;
  serviceFee?: number;
  totalAmount?: number;
  markupPercentage?: number;
  serviceFeePercentage?: number;
  taxes?: string;
  taxPercentage?: number;
  offerData?: any;
  [key: string]: any;
}

interface SearchResultsProps {
  results: ExtendedSearchResult[] | { data: ExtendedSearchResult[]; meta?: any; message?: string };
  searchParams: any;
  onClear: () => void;
  onSelect?: (item: ExtendedSearchResult) => void;
  isLoading?: boolean;
  airlines?: Airline[];
  onNewSearch?: (searchData: any) => void;
}

const advertisements = [
  {
    id: 1,
    title: "Travel Smart. Travel Easy",
    description: "Unlock Your Global Dreams!",
    subText: "Your Journey, Our Expertise",
    imageUrl: "https://plus.unsplash.com/premium_photo-1661389225701-c3c2bcc4bf34?q=80&w=870&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
    buttonText: "BOOK NOW",
    link: "/flights",
    type: "payment",
    isTall: true,
    brand: "Ebony Bruce Travels",
    bgColor: "from-[#33a8da] to-[#2c98c7]",
  },
  {
    id: 2,
    title: "Exclusive Hotel Deals",
    description: "Save up to 40% on luxury hotels worldwide",
    imageUrl: "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=400&h=300&fit=crop",
    buttonText: "Book Now",
    link: "/hotels",
    type: "hotels",
    isTall: false,
    bgColor: "from-blue-500 to-blue-600",
  },
  {
    id: 3,
    title: "Travel Insurance",
    description: "Protect your journey with comprehensive coverage",
    imageUrl: "https://images.unsplash.com/photo-1450101499163-c8848c66ca85?w=400&h=300&fit=crop",
    buttonText: "Get Quote",
    link: "/contact",
    type: "insurance",
    isTall: false,
    bgColor: "from-green-500 to-green-600",
  },
];

/* ═══════════════════════════════════════════════════════════
   HOTEL FILTER HELPERS
   ═══════════════════════════════════════════════════════════ */

   const titleCaseHotel = (s: string): string =>
   String(s || '')
     .toLowerCase()
     .replace(/_/g, ' ')
     .replace(/\b\w/g, (c) => c.toUpperCase())
     .trim();
 
 const mapBoardTypeHotel = (bt?: string): string | null => {
   if (!bt) return null;
   const k = bt.toUpperCase().replace(/\s+/g, '_');
   if (/ROOM_ONLY/.test(k)) return 'Room Only';
   if (/BREAKFAST/.test(k)) return 'Breakfast Included';
   if (/HALF_BOARD/.test(k)) return 'Breakfast & Dinner Included';
   if (/FULL_BOARD/.test(k)) return 'Full Board';
   if (/ALL_INCLUSIVE/.test(k)) return 'All Inclusive';
   return null;
 };
 
 const AMENITY_PATTERNS: [RegExp, string][] = [
   [/\bwi[\s-]?fi|wireless|internet/i, 'Free WiFi'],
   [/\bpool|swimming/i, 'Swimming Pool'],
   [/\bspa\b/i, 'Spa'],
   [/\bgym|fitness/i, 'Gym'],
   [/\brestaurant/i, 'Restaurant'],
   [/\bbar\b|lounge/i, 'Bar/Lounge'],
   [/\bparking|garage/i, 'Parking available'],
   [/\bairport.*(shuttle|transfer)/i, 'Airport Transfer'],
   [/\bair.?condition|a\/c\b/i, 'Air Conditioning'],
   [/\bpet.?friendly|pets allowed/i, 'Pet Friendly'],
   [/\bnon.?smok/i, 'Non-Smoking'],
   [/\bkitchen|kitchenette/i, 'Kitchen'],
   [/\blaundry/i, 'Laundry Service'],
   [/\bbusiness.?(center|centre)/i, 'Business Center'],
   [/\bconcierge/i, 'Concierge'],
   [/\belevator|lift\b/i, 'Elevator'],
   [/\bprivate.?bathroom|en.?suite/i, 'Private bathroom'],
   [/\bprivate.?toilet/i, 'Private toilet'],
   [/\bbalcony/i, 'Balcony'],
   [/\bterrace/i, 'Terrace'],
   [/\bfamily.?room|family.?friendly/i, 'Family-friendly'],
 ];
 
 const ACCESS_PATTERNS: [RegExp, string][] = [
   [/wheelchair|wheel.?chair/i, 'Wheelchairs available'],
   [/accessible.?room|rooms? for disabled/i, 'Accessible rooms available'],
   [/accessible.?shower/i, 'Accessible shower'],
   [/braille/i, 'Braille signs'],
   [/handrails?.*stair/i, 'Handrails on stairs'],
   [/handrails?.*hallway/i, 'Handrails in hallways'],
   [/visual.?alarm/i, 'Visual alarm devices in hallways'],
   [/assistive.?listening/i, 'Assistive listening devices'],
   [/sign.?language/i, 'Employees proficient with sign language'],
   [/stair.?free/i, 'Stair-free main entrance'],
   [/pool.?hoist|pool.?lift/i, 'Pool hoist available'],
   [/pool.?ramp/i, 'Pool ramp available'],
   [/accessible.?facilit/i, 'Accessible facilities'],
 ];
 
 const ROOM_FACILITY_PATTERNS: [RegExp, string][] = [
   [/\bwi[\s-]?fi|wireless/i, 'Free WiFi'],
   [/\bair.?condition|a\/c\b/i, 'Air Conditioning'],
   [/\bprivate.?bathroom|en.?suite/i, 'Private bathroom'],
   [/\bprivate.?toilet/i, 'Private toilet'],
   [/\bbalcony/i, 'Balcony'],
   [/\bflat.?screen|smart.?tv|\btv\b/i, 'Flat-screen TV'],
   [/\bminibar|mini.?bar/i, 'Minibar'],
   [/\bsafe\b/i, 'In-Room Safe'],
   [/\bcoffee.?maker|nespresso/i, 'Coffee Maker'],
   [/\bhair.?dryer/i, 'Hair Dryer'],
   [/\bbathtub|bath.?tub/i, 'Bathtub'],
   [/\bshower/i, 'Shower'],
   [/\bkitchen|kitchenette/i, 'Kitchen'],
   [/\bdesk|workspace/i, 'Work Desk'],
   [/\biron\b/i, 'Iron & Board'],
 ];

const SearchResults: React.FC<SearchResultsProps> = ({
  results,
  searchParams,
  onClear,
  onSelect,
  isLoading = false,
  airlines = [],
  onNewSearch,
}) => {
  const router = useRouter();
  const { currency, formatPrice: formatPriceWithCurrency, isLoadingRates } = useLanguage();
  const rawSearchType = (searchParams?.type || "flights").toLowerCase();
  const searchType = rawSearchType === 'cars' ? 'car-rentals' : rawSearchType as "flights" | "hotels" | "car-rentals";
  const savedItemIdMapRef = React.useRef<Map<string, string>>(new Map());
  const compactTab = searchType === 'car-rentals' ? 'cars' : searchType;
  const [isSearchBoxLoading, setIsSearchBoxLoading] = useState(false);
  const [selectedStopFilter, setSelectedStopFilter] = useState<string>("all");
  const [selectedAirlineFilters, setSelectedAirlineFilters] = useState<Set<string>>(new Set());
  const [selectedOutboundDepartureTimeFilter, setSelectedOutboundDepartureTimeFilter] = useState<string>("all");
  const [selectedOutboundArrivalTimeFilter, setSelectedOutboundArrivalTimeFilter] = useState<string>("all");
  const [selectedReturnDepartureTimeFilter, setSelectedReturnDepartureTimeFilter] = useState<string>("all");
  const [selectedReturnArrivalTimeFilter, setSelectedReturnArrivalTimeFilter] = useState<string>("all");
  const [sortOption, setSortOption] = useState<string>("recommended");
  const [priceRange, setPriceRange] = useState<number>(5000000);
  const [sortBy, setSortBy] = useState<"match" | "price" | "rating">("match");
  const [visibleCount, setVisibleCount] = useState(6);
  const [flightVisibleCount, setFlightVisibleCount] = useState(15);
  const [savedItems, setSavedItems] = useState<Set<string>>(new Set());

 
  const [starRatings, setStarRatings] = useState<number[]>([]);
  const [amenitiesFilter, setAmenitiesFilter] = useState<string[]>([]);
  const [popularFilter, setPopularFilter] = useState<string[]>([]);
const [propertyTypeFilter, setPropertyTypeFilter] = useState<string[]>([]);
const [bedTypeFilter, setBedTypeFilter] = useState<string[]>([]);
const [roomFeatureFilter, setRoomFeatureFilter] = useState<string[]>([]);
const [mealFilter, setMealFilter] = useState<string[]>([]);
const [brandFilter, setBrandFilter] = useState<string[]>([]);
const [guestRatingFilter, setGuestRatingFilter] = useState<number | null>(null);
const [freeCancelFilter, setFreeCancelFilter] = useState(false);
const [payAtHotelFilter, setPayAtHotelFilter] = useState(false);
const [roomFacilityFilter, setRoomFacilityFilter] = useState<string[]>([]);
const [accessibilityFilter, setAccessibilityFilter] = useState<string[]>([]);
const [reviewCountFilter, setReviewCountFilter] = useState<string[]>([]);
const [propertyFacilityFilter, setPropertyFacilityFilter] = useState<string[]>([]);

  
  const [carTypeFilter, setCarTypeFilter] = useState<string[]>([]);
  const [transmissionFilter, setTransmissionFilter] = useState<string[]>([]);
  const [seatCapacityFilter, setSeatCapacityFilter] = useState<number[]>([]);
  const [providerFilter, setProviderFilter] = useState<string[]>([]);


  const [flightPrices, setFlightPrices] = useState<Record<string, string>>({});
  const [hotelCarPrices, setHotelCarPrices] = useState<Record<string, string>>({});
  const [processedFlights, setProcessedFlights] = useState<ExtendedSearchResult[]>([]);
  const [addressCache, setAddressCache] = useState<Record<string, string>>({});

 
  const [bookingFlightId, setBookingFlightId] = useState<string | null>(null);
  
  const handleAdClick = (ad: typeof advertisements[0]) => {
    if (ad.type === "hotels") {
      router.push(`${ad.link}?type=hotels&destination=${searchParams?.destination || 'London'}&checkIn=${searchParams?.departureDate || ''}&checkOut=${searchParams?.returnDate || ''}&guests=2`);
    } else if (ad.type === "insurance") {
      router.push(`${ad.link}?service=insurance&trip=${searchParams?.origin || 'Lagos'}-${searchParams?.destination || 'London'}`);
    } else if (ad.type === "payment") {
      router.push(`${ad.link}?origin=${searchParams?.origin || 'Lagos'}&destination=${searchParams?.destination || 'London'}&amount=${cheapestFlight?.rawPrice || ''}`);
    } else {
      router.push(ad.link);
    }
  };


  const resultsArray = useMemo(() => {
    if (Array.isArray(results)) return results;
    if (results && typeof results === 'object' && 'data' in results && Array.isArray(results.data)) {
      return results.data;
    }
    return [];
  }, [results]);

  useEffect(() => {
    console.log('🔍 SearchResults received:', {
      resultsType: typeof results,
      isArray: Array.isArray(results),
      hasData: results && typeof results === 'object' && 'data' in results,
      dataLength: results && typeof results === 'object' && 'data' in results && Array.isArray(results.data) ? results.data.length : 0,
      arrayLength: Array.isArray(results) ? results.length : 0,
      searchType,
      compactTab,
    });
  }, [results, searchParams, searchType]);

  useEffect(() => {
    // Load any hotels the user has already saved
    const loadSaved = async () => {
      try {
        const response = await api.userApi.getSavedItems('HOTEL');
        const items: any[] =
  Array.isArray(response) ? response
  : Array.isArray((response as any)?.data) ? (response as any).data
  : Array.isArray((response as any)?.data?.items) ? (response as any).data.items
  : Array.isArray((response as any)?.items) ? (response as any).items
  : Array.isArray((response as any)?.savedItems) ? (response as any).savedItems
  : Array.isArray((response as any)?.results) ? (response as any).results
  : [];
  
        const ids = new Set<string>();
        const map = new Map<string, string>();
  
        for (const s of items) {
          let rawTitle = typeof s.title === 'string' ? s.title : '';

          try {
            rawTitle = decodeURIComponent(rawTitle);
          } catch {
           
          }
          const parts = rawTitle.split('|||');
         
          const hotelId = parts[4] || s.metadata?.hotelId || s.hotelId || s.itemId;
          const savedId = s.id;
          if (hotelId && savedId) {
            ids.add(hotelId);
            map.set(hotelId, savedId);
          }
        }
  
        setSavedItems(ids);
        savedItemIdMapRef.current = map;
      } catch (err) {
        console.warn('Could not load saved hotels:', err);
      }
    };
    loadSaved();
  }, []);

  const handleNewSearch = (searchData: any) => {
    console.log('🔄 New search from compact box:', searchData);
    setIsSearchBoxLoading(true);
    
    const params = new URLSearchParams();
    
    if (searchData.type === 'flights') {
      params.set('type', 'flights');
      params.set('tripType', searchData.tripType);
      
      // ✅ Check if this is a multi-city search
      const isMultiCity = searchData.tripType === 'multi-city' && searchData.segments?.length > 1;
      
      if (isMultiCity) {
        // ✅ Store ALL segments as JSON
        params.set('segments', JSON.stringify(searchData.segments));
        
        // Set origin/destination from first and last for display
        params.set('origin', searchData.segments[0].from);
        params.set('destination', searchData.segments[searchData.segments.length - 1].to);
        params.set('departureDate', searchData.segments[0].date);
        
        console.log('🔄 Multi-city search with', searchData.segments.length, 'segments:', 
          searchData.segments.map((s: any) => `${s.from} → ${s.to}`).join(' | '));
        
      } else {
        // Regular round-trip or one-way
        params.set('origin', searchData.segments[0].from);
        params.set('destination', searchData.segments[0].to);
        params.set('departureDate', searchData.segments[0].date);
        if (searchData.returnDate) {
          params.set('returnDate', searchData.returnDate);
        }
      }
      
      params.set('adults', searchData.passengers.adults.toString());
      params.set('children', searchData.passengers.children.toString());
      params.set('infants', searchData.passengers.infants.toString());
      params.set('cabinClass', searchData.cabinClass);
      
    } else if (searchData.type === 'hotels') {
      params.set('type', 'hotels');
      params.set('destination', searchData.location);
      params.set('checkInDate', searchData.checkInDate);
      params.set('checkOutDate', searchData.checkOutDate);
      params.set('guests', searchData.travellers.adults.toString());
      
    } else if (searchData.type === 'car-rentals') {
      params.set('type', 'cars');
      params.set('pickupLocation', searchData.pickupLocationCode);
      params.set('dropoffLocation', searchData.dropoffLocationCode);
      params.set('pickupDate', searchData.pickupDateTime.split('T')[0]);
      params.set('dropoffDate', searchData.dropoffDateTime.split('T')[0]);
    }
    
    const newUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.pushState({}, '', newUrl);
    
    if (onNewSearch) {
      onNewSearch(searchData);
    }
    
    setTimeout(() => setIsSearchBoxLoading(false), 500);
  };

  const areResultsProcessed = useMemo(() => {
    if (searchType !== 'flights') return false;

    const resultsArray = Array.isArray(results) ? results :
      (results && typeof results === 'object' && 'data' in results) ? results.data : [];

    if (resultsArray.length === 0) return false;

    if (resultsArray[0] && 'FlightCombination' in resultsArray[0]) {
      return false;
    }

    const firstItem = resultsArray[0];
    const hasProcessedFields = !!(firstItem.departureAirport || firstItem.displayPrice || firstItem.stopCount !== undefined);

    return hasProcessedFields;
  }, [results, searchType]);



  const flightOffers = useMemo(() => {
    if (Array.isArray(results) && results.length > 0 && 'FlightCombination' in results[0]) {
      console.log('✅ Detected Wakanow response format with', results.length, 'combinations');
      return results;
    }

    if (areResultsProcessed) {
      if (Array.isArray(results)) {
        return results;
      }
      if (results && typeof results === 'object' && 'data' in results) {
        return results.data;
      }
    }

    if (results && typeof results === 'object' && 'data' in results && Array.isArray(results.data)) {
      return results.data;
    }
    if (Array.isArray(results)) {
      return results;
    }
    return [];
  }, [results, areResultsProcessed]);

  const airlinesMap = useMemo(() => createAirlinesMap(airlines), [airlines]);

  const formatDuration = (duration?: string): string => {
    if (!duration) return '';
  
  // ✅ Already formatted, but don't trust all-zero values
if (/^\d+h(\s\d+m)?$/.test(duration) && !/^0h\s*0+m$/.test(duration)) {
  return duration;
}
  
    let totalHours = 0;
    let totalMinutes = 0;

    // ✅ Handle Wakanow format: "14:05:00" (could be "33:20:00" for long flights)
    if (duration.includes(':')) {
      const parts = duration.split(':');
      if (parts.length >= 2) {
        totalHours = parseInt(parts[0], 10) || 0;
        totalMinutes = parseInt(parts[1], 10) || 0;
      }
    } 
    // ✅ Handle ISO format: "PT14H5M"
    else {
      const daysMatch = duration.match(/P(?:(\d+)D)?T(?:(\d+)H)?(?:(\d+)M)?/);
      if (daysMatch) {
        const days = parseInt(daysMatch[1]) || 0;
        const hours = parseInt(daysMatch[2]) || 0;
        const minutes = parseInt(daysMatch[3]) || 0;
        totalHours = (days * 24) + hours;
        totalMinutes = minutes;
      } else {
        const hours = duration.match(/(\d+)H/);
        const minutes = duration.match(/(\d+)M/);
        totalHours = hours ? parseInt(hours[1]) : 0;
        totalMinutes = minutes ? parseInt(minutes[1]) : 0;
      }
    }

    if (totalHours === 0 && totalMinutes === 0) return '';
    if (totalHours > 0 && totalMinutes > 0) return `${totalHours}h ${totalMinutes}m`;
    if (totalHours > 0) return `${totalHours}h`;
    return `${totalMinutes}m`;
  };

  const formatTime = (dateTimeStr?: string): string => {
    if (!dateTimeStr) return '--:--';
    
    // If already HH:mm, return as-is
    if (/^\d{2}:\d{2}$/.test(dateTimeStr)) return dateTimeStr;
    
    // If HH:mm:ss, truncate
    if (/^\d{2}:\d{2}:\d{2}$/.test(dateTimeStr)) return dateTimeStr.slice(0, 5);
    
    try {
      const date = new Date(dateTimeStr);
      if (isNaN(date.getTime())) {
        console.warn('⚠️ Unparseable time:', dateTimeStr);
        return '--:--';
      }
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
    } catch {
      return '--:--';
    }
  };

  const getTimeOfDay = (dateTimeStr?: string): string => {
    if (!dateTimeStr) return 'all';
    try {
      const date = new Date(dateTimeStr);
      if (isNaN(date.getTime())) return 'all';
      const hours = date.getHours();
      if (hours >= 0 && hours < 12) return 'morning';
      if (hours >= 12 && hours < 18) return 'afternoon';
      return 'evening';
    } catch {
      return 'all';
    }
  };

  const getArrivalTimeOfDay = (dateTimeStr?: string): string => {
    if (!dateTimeStr) return 'all';
    try {
      const date = new Date(dateTimeStr);
      if (isNaN(date.getTime())) return 'all';
      const hours = date.getHours();
      if (hours >= 0 && hours < 12) return 'morning';
      if (hours >= 12 && hours < 18) return 'afternoon';
      return 'evening';
    } catch {
      return 'all';
    }
  };

  const formatDate = (dateTimeStr?: string): string => {
    if (!dateTimeStr) return '';
    try {
      const date = new Date(dateTimeStr);
      if (isNaN(date.getTime())) return '';
      return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
    } catch {
      return '';
    }
  };

  const formatFullDate = (dateTimeStr?: string): string => {
    if (!dateTimeStr) return '';
    try {
      const date = new Date(dateTimeStr);
      if (isNaN(date.getTime())) return '';
      return date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: '2-digit' });
    } catch {
      return '';
    }
  };

  useEffect(() => {
    const processFlights = async () => {
      if (searchType !== 'flights') return;

      const processed: ExtendedSearchResult[] = [];

      const isWakanowResponse = Array.isArray(flightOffers) &&
        flightOffers.length > 0 &&
        'FlightCombination' in flightOffers[0];

      if (isWakanowResponse) {
        console.log('🛫 Processing Wakanow flights, count:', flightOffers.length);

        for (const combination of flightOffers as any[]) {
          const flightCombination = combination.FlightCombination;
          const selectData = combination.SelectData;
           const bookingId = combination.BookingId;
           console.log('🔑 combination keys:', Object.keys(combination));
          const flightModels = flightCombination?.FlightModels || [];

          if (flightModels.length === 0) continue;

          const isValidSelectData = 
          selectData && 
          typeof selectData === 'string' && 
          selectData.length > 10;
      
      if (!isValidSelectData) {
          console.log(`⏭️ Skipping flight - invalid SelectData format`);
          continue;
      }
      
      console.log(`✅ Processing flight with valid SelectData: ${selectData.length} chars`);
          console.log(`✅ SelectData preview: ${selectData.substring(0, 50)}...`);

          const outboundFlight = flightModels[0];
          const returnFlight = flightModels[1];
          const outboundLeg = outboundFlight.FlightLegs?.[0];

          let priceAmount = 0;
          let priceCurrency = 'NGN';

          if (flightCombination.Price) {
            priceAmount = parseFloat(flightCombination.Price.Amount || '0');
            priceCurrency = flightCombination.Price.CurrencyCode || 'NGN';
          }

          let airlineLogo = outboundFlight.AirlineLogoUrl || '';
          if (!airlineLogo && outboundFlight.Airline) {
            airlineLogo = `https://images.wakanow.com/Images/flight-logos/${outboundFlight.Airline}.gif`;
          }

          // ✅ FIXED: Use formatDuration which correctly handles Wakanow's "33:20:00" format
          const durationDisplay = formatDuration(outboundFlight.TripDuration);
          const returnDurationDisplay = returnFlight ? formatDuration(returnFlight.TripDuration) : '';

          let baggageText = '';
          if (outboundFlight.FreeBaggage) {
            if (outboundFlight.FreeBaggage.BagCount > 0) {
              baggageText = `${outboundFlight.FreeBaggage.BagCount} checked bag${outboundFlight.FreeBaggage.BagCount > 1 ? 's' : ''}`;
            } else if (outboundFlight.FreeBaggage.Weight > 0) {
              baggageText = `${outboundFlight.FreeBaggage.Weight} ${outboundFlight.FreeBaggage.WeightUnit || 'kg'} baggage`;
            }
          }
          const allTechnicalStops: any[] = [];

        
          const slices = combination.slices || flightCombination?.slices || [];
          for (const slice of slices) {
            const segments = slice.segments || [];
            for (const segment of segments) {
              
              const stops = segment.technical_stops || segment.technicalStops || [];
              if (Array.isArray(stops) && stops.length > 0) {
                stops.forEach((stop: any) => {
                  allTechnicalStops.push({
                    AirportCode: stop.AirportCode || stop.airportCode || '',
                    AirportName: stop.AirportName || stop.airportName || '',
                    ArrivalDate: stop.ArrivalDate || stop.arrivalDate || '',
                    DepartureDate: stop.DepartureDate || stop.departureDate || '',
                    Duration: stop.Duration || stop.duration || '',
                  });
                });
              }
            }
          }
      
          if (allTechnicalStops.length === 0) {
            outboundFlight.FlightLegs?.forEach((leg: any) => {
           
              const stops = leg.TechnicalStops || leg.technicalStops || [];
              if (Array.isArray(stops) && stops.length > 0) {
                stops.forEach((stop: any) => {
                  allTechnicalStops.push({
                    AirportCode: stop.AirportCode || stop.airportCode || '',
                    AirportName: stop.AirportName || stop.airportName || '',
                    ArrivalDate: stop.ArrivalDate || stop.arrivalDate || '',
                    DepartureDate: stop.DepartureDate || stop.departureDate || '',
                    Duration: stop.Duration || stop.duration || '',
                  });
                });
              }
            });
          }
          
          // ✅ 3. Also check return flight
          if (allTechnicalStops.length === 0 && returnFlight) {
            returnFlight.FlightLegs?.forEach((leg: any) => {
              const stops = leg.TechnicalStops || leg.technicalStops || [];
              if (Array.isArray(stops) && stops.length > 0) {
                stops.forEach((stop: any) => {
                  allTechnicalStops.push({
                    AirportCode: stop.AirportCode || stop.airportCode || '',
                    AirportName: stop.AirportName || stop.airportName || '',
                    ArrivalDate: stop.ArrivalDate || stop.arrivalDate || '',
                    DepartureDate: stop.DepartureDate || stop.departureDate || '',
                    Duration: stop.Duration || stop.duration || '',
                  });
                });
              }
            });
          }
          
          const hasTechnicalStops = allTechnicalStops.length > 0;
          const totalTechnicalStops = allTechnicalStops.length;
          
          if (allTechnicalStops.length > 0) {
            console.log(`🔍 Technical stops found: ${allTechnicalStops.length}`);
            console.log('📋 Technical stops details:', allTechnicalStops);
          } else {
            console.log('ℹ️ No technical stops found for this flight');
          }


          const processedOffer: ExtendedSearchResult = {
            id: `${outboundFlight.Airline}-${outboundFlight.Name}-${Date.now()}-${Math.random()}`,
            type: 'flights',
            isWakanow: true,
            isWakanowDomestic: true,
            selectData: selectData,
            originalSelectData: selectData,        
            originalShortToken: selectData,     
            bookingId: bookingId || selectData,
            BookingId: bookingId,  
            provider: 'wakanow',
            technicalStops: allTechnicalStops,     
  hasTechnicalStops: hasTechnicalStops,  
  totalTechnicalStops: totalTechnicalStops, 
  stopInformation: null,    
            airlineCode: outboundFlight.Airline || '',
            airlineName: outboundFlight.AirlineName || outboundFlight.Airline || 'Unknown Airline',
            airlineLogo: airlineLogo,
            flightNumber: outboundFlight.Name || '',
            departureAirport: outboundFlight.DepartureCode || '',
            departureCity: outboundFlight.DepartureName || '',
            departureTime: outboundFlight.DepartureTime || '',
            arrivalAirport: outboundFlight.ArrivalCode || '',
            arrivalCity: outboundFlight.ArrivalName || '',
            arrivalTime: outboundFlight.ArrivalTime || '',
            duration: durationDisplay,
            stopCount: outboundFlight.Stops || 0,
            stopText: outboundFlight.Stops === 0 ? 'Non stop' :
              outboundFlight.Stops === 1 ? '1 Stop' : `${outboundFlight.Stops} Stops`,
            originalPriceAmount: priceAmount,
            originalPriceCurrency: priceCurrency,
            displayPrice: '',
            rawPrice: priceAmount,
            price: '',
            original_amount: priceAmount.toString(),
            original_currency: priceCurrency,
            final_amount: priceAmount.toString(),
            currency: priceCurrency,
            cabin: outboundLeg?.CabinClassName || 'Economy',
            baggage: baggageText,
            title: `${outboundFlight.DepartureCode || ''} → ${outboundFlight.ArrivalCode || ''}`,
            subtitle: outboundFlight.AirlineName || 'Domestic Flight',
            image: airlineLogo,
            isRoundTrip: !!returnFlight,
            returnFlight: returnFlight ? {
              departureAirport: returnFlight.DepartureCode || '',
              arrivalAirport: returnFlight.ArrivalCode || '',
              departureCity: returnFlight.DepartureName || '',
              arrivalCity: returnFlight.ArrivalName || '',
              departureTime: returnFlight.DepartureTime || '',
              arrivalTime: returnFlight.ArrivalTime || '',
              flightNumber: returnFlight.Name || '',
              duration: returnDurationDisplay,
              stopCount: returnFlight.Stops || 0,
              timeOfDay: getTimeOfDay(returnFlight.DepartureTime),
              arrivalTimeOfDay: getArrivalTimeOfDay(returnFlight.ArrivalTime)
            } : undefined,
            outboundTimeOfDay: getTimeOfDay(outboundFlight.DepartureTime),
            outboundArrivalTimeOfDay: getArrivalTimeOfDay(outboundFlight.ArrivalTime),
            fareRules: flightCombination.FareRules || [],
            penaltyRules: flightCombination.PenaltyRules || null,
            isRefundable: flightCombination.IsRefundable || false,
            legs: outboundFlight.FlightLegs?.map((leg: any) => ({
              number: leg.FlightLegNumber || '',
              from: leg.DepartureCode || '',
              fromName: leg.DepartureName || '',
              to: leg.DestinationCode || '',
              toName: leg.DestinationName || '',
              departureTime: leg.StartTime || '',
              arrivalTime: leg.EndTime || '',
              duration: leg.Duration || '',
              airline: leg.OperatingCarrierName || '',
              flightNumber: leg.FlightNumber || '',
              cabinClass: leg.CabinClassName || '',
              bookingClass: leg.BookingClass || '',
            })) || [],
          };

          processed.push(processedOffer);
        }
      } else if (areResultsProcessed) {
        for (const offer of (flightOffers as ExtendedSearchResult[])) {
          let priceAmount = 0;
          let priceCurrency = 'GBP';

          if (offer.original_amount) {
            priceAmount = parseFloat(offer.original_amount);
            priceCurrency = offer.original_currency || 'GBP';
          } else if (offer.total_amount) {
            priceAmount = parseFloat(offer.total_amount);
            priceCurrency = offer.total_currency || 'GBP';
          } else if (offer.final_amount) {
            priceAmount = parseFloat(offer.final_amount);
            priceCurrency = offer.currency || 'GBP';
          }

          // ✅ RESTORED: Extract baggage directly from the Duffel slices
          let extractedBaggage = offer.baggage;
          if (!extractedBaggage && offer.slices && offer.slices.length > 0) {
            const firstSegment = offer.slices[0].segments?.[0];
            
            // 1. Check standard passenger baggages
            const passengerBags = firstSegment?.passengers?.[0]?.baggages;
            if (passengerBags && Array.isArray(passengerBags)) {
              const checked = passengerBags.find((b: any) => b.type === 'checked');
              if (checked) {
                extractedBaggage = `${checked.quantity} checked bag${checked.quantity > 1 ? 's' : ''}`;
              }
            }

            // 2. Check traveler_pricings fallback (for Qatar/Duffel)
            if (!extractedBaggage && offer.traveler_pricings?.[0]?.fare_details_by_segment?.[0]?.included_checked_bags) {
              const bags = offer.traveler_pricings[0].fare_details_by_segment[0].included_checked_bags;
              if (bags?.quantity) {
                extractedBaggage = `${bags.quantity} checked bag${bags.quantity > 1 ? 's' : ''}`;
              }
            }
          }

          processed.push({
            ...offer,
            originalPriceAmount: priceAmount,
            originalPriceCurrency: priceCurrency,
            displayPrice: '',
            baggage: extractedBaggage, // ✅ Assign the extracted baggage text
            duration: formatDuration(offer.duration),
            returnFlight: offer.returnFlight
              ? { ...offer.returnFlight, duration: formatDuration(offer.returnFlight.duration) }
              : undefined,
          });
        }
      } else {
        for (const offer of (flightOffers as ExtendedSearchResult[])) {
          let segments: any[] = [];
          let firstSlice: any = null;
          let firstSegment: any = null;
          let lastSegment: any = null;

          if (offer.slices && offer.slices.length > 0) {
            firstSlice = offer.slices[0];
            segments = firstSlice?.segments || [];
          } else if (offer.flightItineraries && offer.flightItineraries.length > 0) {
            firstSlice = offer.flightItineraries[0];
            segments = firstSlice?.segments || [];
          } else if (offer.realData?.slices && offer.realData.slices.length > 0) {
            firstSlice = offer.realData.slices[0];
            segments = firstSlice?.segments || [];
          }

          if (segments.length > 0) {
            firstSegment = segments[0];
            lastSegment = segments[segments.length - 1];
          }

          let airlineCode = '';
          let airlineName = 'Unknown Airline';
          let logoUrl = '';

          if (offer.owner) {
            airlineCode = offer.owner.iata_code || '';
            airlineName = offer.owner.name || 'Unknown Airline';
            logoUrl = offer.owner.logo_symbol_url || '';
          }

          if (firstSegment) {
            const carrier = firstSegment.operating_carrier || firstSegment.marketing_carrier;
            if (carrier) {
              airlineCode = carrier.iata_code || carrier.carrierCode || airlineCode;
              airlineName = carrier.name || airlineName;
              logoUrl = carrier.logo_symbol_url || logoUrl;
            }
          }

          if (!logoUrl && airlineCode) {
            const airlineFromMap = airlinesMap.get(airlineCode);
            if (airlineFromMap) {
              logoUrl = airlineFromMap.logo_symbol_url || '';
            }
          }

          const segmentCount = segments.length;
          const stopCount = segmentCount > 0 ? segmentCount - 1 : 0;

          let stopText = 'Non stop';
          if (stopCount === 1) stopText = '1 Stop';
          else if (stopCount > 1) stopText = `${stopCount} Stops`;

          let departureAirport = '---';
          let departureCity = '';
          let departureTime = '';
          let arrivalAirport = '---';
          let arrivalCity = '';
          let arrivalTime = '';
          let flightNumber = '';

          if (firstSegment) {
            if (firstSegment.origin) {
              departureAirport = firstSegment.origin.iata_code || departureAirport;
              departureCity = firstSegment.origin.city_name || firstSegment.origin.city?.name || '';
            }
            if (firstSegment.departure) {
              departureAirport = firstSegment.departure.iataCode || departureAirport;
              departureTime = firstSegment.departure.at || '';
            }
            departureTime = firstSegment.departing_at || firstSegment.departure?.at || departureTime;

            if (firstSegment.marketing_carrier_flight_number) {
              flightNumber = firstSegment.marketing_carrier_flight_number;
            } else if (firstSegment.flight_number) {
              flightNumber = firstSegment.flight_number;
            } else if (firstSegment.number) {
              flightNumber = firstSegment.number;
            }
          }

          if (lastSegment) {
            if (lastSegment.destination) {
              arrivalAirport = lastSegment.destination.iata_code || arrivalAirport;
              arrivalCity = lastSegment.destination.city_name || lastSegment.destination.city?.name || '';
            }
            if (lastSegment.arrival) {
              arrivalAirport = lastSegment.arrival.iataCode || arrivalAirport;
              arrivalTime = lastSegment.arrival.at || '';
            }
            arrivalTime = lastSegment.arriving_at || lastSegment.arrival?.at || arrivalTime;
          }

          const duration = formatDuration(firstSlice?.duration || '');

          let priceAmount = 0;
          let priceCurrency = 'GBP';

          if (offer.original_amount) {
            priceAmount = parseFloat(offer.original_amount);
            priceCurrency = offer.original_currency || 'GBP';
          } else if (offer.total_amount) {
            priceAmount = parseFloat(offer.total_amount);
            priceCurrency = offer.total_currency || 'GBP';
          } else if (offer.final_amount) {
            priceAmount = parseFloat(offer.final_amount);
            priceCurrency = offer.currency || 'GBP';
          }

          let baggageInfo: any[] = [];
          if (firstSegment?.passengers?.[0]?.baggages) {
            baggageInfo = firstSegment.passengers[0].baggages;
          } else if (offer.traveler_pricings?.[0]?.fare_details_by_segment?.[0]?.included_checked_bags) {
            const bags = offer.traveler_pricings[0].fare_details_by_segment[0].included_checked_bags;
            if (bags?.quantity) {
              baggageInfo = [{ type: 'checked', quantity: bags.quantity }];
            }
          }

          const baggageString = baggageInfo.length > 0 ? JSON.stringify(baggageInfo) : undefined;

          let cabin = 'Economy';
          if (firstSegment?.passengers?.[0]?.cabin_class_marketing_name) {
            cabin = firstSegment.passengers[0].cabin_class_marketing_name;
          } else if (offer.traveler_pricings?.[0]?.fare_details_by_segment?.[0]?.cabin) {
            cabin = offer.traveler_pricings[0].fare_details_by_segment[0].cabin;
          }

          processed.push({
            ...offer,
            type: 'flights',
            departureAirport,
            arrivalAirport,
            departureCity,
            arrivalCity,
            departureTime,
            arrivalTime,
            airlineCode,
            airlineName,
            airlineLogo: logoUrl,
            stopCount,
            stopText,
            duration,
            displayPrice: '',
            rawPrice: priceAmount,
            price: '',
            original_amount: offer.original_amount || priceAmount.toString(),
            original_currency: offer.original_currency || priceCurrency,
            final_amount: offer.final_amount,
            currency: priceCurrency,
            originalPriceAmount: priceAmount,
            originalPriceCurrency: priceCurrency,
            markup_percentage: offer.markup_percentage,
            markup_amount: offer.markup_amount,
            flightNumber: flightNumber,
            cabin,
            baggage: baggageString,
            title: `${departureAirport} → ${arrivalAirport}`,
            subtitle: airlineName,
            provider: airlineName,
            image: logoUrl,
            isRoundTrip: (offer.slices?.length || 0) > 1,
            outboundTimeOfDay: getTimeOfDay(departureTime),
            outboundArrivalTimeOfDay: getArrivalTimeOfDay(arrivalTime),
            returnFlight: (offer.slices?.length || 0) > 1 ? {
              departureAirport: offer.slices?.[1]?.segments?.[0]?.origin?.iata_code,
              arrivalAirport: offer.slices?.[1]?.segments?.[offer.slices[1].segments.length - 1]?.destination?.iata_code,
              departureCity: offer.slices?.[1]?.segments?.[0]?.origin?.city_name,
              arrivalCity: offer.slices?.[1]?.segments?.[offer.slices[1].segments.length - 1]?.destination?.city_name,
              departureTime: offer.slices?.[1]?.segments?.[0]?.departing_at,
              arrivalTime: offer.slices?.[1]?.segments?.[offer.slices[1].segments.length - 1]?.arriving_at,
              flightNumber: offer.slices?.[1]?.segments?.[0]?.marketing_carrier_flight_number,
              duration: formatDuration(offer.slices?.[1]?.duration || ''),
              stopCount: Math.max(0, (offer.slices?.[1]?.segments?.length || 1) - 1),
              timeOfDay: getTimeOfDay(offer.slices?.[1]?.segments?.[0]?.departing_at),
              arrivalTimeOfDay: getArrivalTimeOfDay(offer.slices?.[1]?.segments?.[offer.slices[1].segments.length - 1]?.arriving_at)
            } : undefined,
          });
        }
      }

      setProcessedFlights(processed);
    };

    processFlights();
  }, [searchType, flightOffers, areResultsProcessed, airlinesMap]);

  useEffect(() => {
    const convertFlightPrices = async () => {
      if (!formatPriceWithCurrency || processedFlights.length === 0) return;

      const newPrices: Record<string, string> = {};

      for (const flight of processedFlights) {
        const priceAmount = flight.originalPriceAmount ?? flight.rawPrice ?? 0;
        const currencyCode = flight.originalPriceCurrency ?? 'GBP';
        
        if (priceAmount <= 0) {
          newPrices[flight.id] = `${currency.symbol} --`;
          continue;
        }

        try {
          const converted = await formatPriceWithCurrency(priceAmount, currencyCode);
          newPrices[flight.id] = converted;
        } catch (error) {
          console.error('Failed to convert flight price:', error);
          newPrices[flight.id] = `${currency.symbol} ${priceAmount.toFixed(0)}`;
        }
      }

      setFlightPrices(newPrices);
    };

    convertFlightPrices();
  }, [processedFlights, currency.code, formatPriceWithCurrency, currency.symbol]);
  const outboundStopStats = useMemo(() => {
    const stops = {
      'Non stop': { count: 0, cheapestPrice: Infinity, cheapestFlight: null as ExtendedSearchResult | null },
      '1 Stop': { count: 0, cheapestPrice: Infinity, cheapestFlight: null as ExtendedSearchResult | null },
      '1+ Stops': { count: 0, cheapestPrice: Infinity, cheapestFlight: null as ExtendedSearchResult | null },
    };

    processedFlights.forEach(flight => {
      const stopCount = flight.stopCount || 0;
      let category = '';
      if (stopCount === 0) category = 'Non stop';
      else if (stopCount === 1) category = '1 Stop';
      else category = '1+ Stops';

      stops[category as keyof typeof stops].count++;

      const price = flight.originalPriceAmount || flight.rawPrice || Infinity;
      if (price < stops[category as keyof typeof stops].cheapestPrice) {
        stops[category as keyof typeof stops].cheapestPrice = price;
        stops[category as keyof typeof stops].cheapestFlight = flight;
      }
    });

    return stops;
  }, [processedFlights]);
  const returnStopStats = useMemo(() => {
    const stops = {
      'Non stop': { count: 0, cheapestPrice: Infinity, cheapestFlight: null as ExtendedSearchResult | null },
      '1 Stop': { count: 0, cheapestPrice: Infinity, cheapestFlight: null as ExtendedSearchResult | null },
      '1+ Stops': { count: 0, cheapestPrice: Infinity, cheapestFlight: null as ExtendedSearchResult | null },
    };

    processedFlights.forEach(flight => {
      if (flight.returnFlight) {
        const stopCount = flight.returnFlight.stopCount || 0;
        let category = '';
        if (stopCount === 0) category = 'Non stop';
        else if (stopCount === 1) category = '1 Stop';
        else category = '1+ Stops';

        stops[category as keyof typeof stops].count++;

        const price = flight.originalPriceAmount || flight.rawPrice || Infinity;
        if (price < stops[category as keyof typeof stops].cheapestPrice) {
          stops[category as keyof typeof stops].cheapestPrice = price;
          stops[category as keyof typeof stops].cheapestFlight = flight;
        }
      }
    });

    return stops;
  }, [processedFlights]);
  const outboundDepartureTimeCounts = useMemo(() => {
    const counts = { morning: 0, afternoon: 0, evening: 0 };
    processedFlights.forEach(flight => {
      const timeOfDay = flight.outboundTimeOfDay || getTimeOfDay(flight.departureTime);
      if (timeOfDay === 'morning') counts.morning++;
      else if (timeOfDay === 'afternoon') counts.afternoon++;
      else if (timeOfDay === 'evening') counts.evening++;
    });
    return counts;
  }, [processedFlights]);

  const outboundArrivalTimeCounts = useMemo(() => {
    const counts = { morning: 0, afternoon: 0, evening: 0 };
    processedFlights.forEach(flight => {
      const timeOfDay = flight.outboundArrivalTimeOfDay || getArrivalTimeOfDay(flight.arrivalTime);
      if (timeOfDay === 'morning') counts.morning++;
      else if (timeOfDay === 'afternoon') counts.afternoon++;
      else if (timeOfDay === 'evening') counts.evening++;
    });
    return counts;
  }, [processedFlights]);

  const returnDepartureTimeCounts = useMemo(() => {
    const counts = { morning: 0, afternoon: 0, evening: 0 };
    processedFlights.forEach(flight => {
      if (flight.returnFlight) {
        const timeOfDay = flight.returnFlight.timeOfDay || getTimeOfDay(flight.returnFlight.departureTime);
        if (timeOfDay === 'morning') counts.morning++;
        else if (timeOfDay === 'afternoon') counts.afternoon++;
        else if (timeOfDay === 'evening') counts.evening++;
      }
    });
    return counts;
  }, [processedFlights]);

  const returnArrivalTimeCounts = useMemo(() => {
    const counts = { morning: 0, afternoon: 0, evening: 0 };
    processedFlights.forEach(flight => {
      if (flight.returnFlight) {
        const timeOfDay = flight.returnFlight.arrivalTimeOfDay || getArrivalTimeOfDay(flight.returnFlight.arrivalTime);
        if (timeOfDay === 'morning') counts.morning++;
        else if (timeOfDay === 'afternoon') counts.afternoon++;
        else if (timeOfDay === 'evening') counts.evening++;
      }
    });
    return counts;
  }, [processedFlights]);
  const airlineList = useMemo(() => {
    const airlinesMap = new Map<string, number>();
    processedFlights.forEach(flight => {
      const airlineName = flight.airlineName || 'Unknown';
      airlinesMap.set(airlineName, (airlinesMap.get(airlineName) || 0) + 1);
    });
    return Array.from(airlinesMap.entries()).map(([name, count]) => ({ name, count }));
  }, [processedFlights]);
  const filteredAndSortedFlights = useMemo(() => {
    let filtered = processedFlights;

    if (selectedAirlineFilters.size > 0) {
      filtered = filtered.filter(flight =>
        selectedAirlineFilters.has(flight.airlineName || 'Unknown')
      );
    }

    if (selectedStopFilter !== 'all') {
      filtered = filtered.filter(flight => {
        const stopCount = flight.stopCount || 0;
        if (selectedStopFilter === 'Non stop') return stopCount === 0;
        if (selectedStopFilter === '1 Stop') return stopCount === 1;
        if (selectedStopFilter === '1+ Stops') return stopCount > 1;
        return true;
      });
    }

    if (selectedOutboundDepartureTimeFilter !== 'all') {
      filtered = filtered.filter(flight => {
        const timeOfDay = flight.outboundTimeOfDay || getTimeOfDay(flight.departureTime);
        return timeOfDay === selectedOutboundDepartureTimeFilter;
      });
    }

    if (selectedOutboundArrivalTimeFilter !== 'all') {
      filtered = filtered.filter(flight => {
        const timeOfDay = flight.outboundArrivalTimeOfDay || getArrivalTimeOfDay(flight.arrivalTime);
        return timeOfDay === selectedOutboundArrivalTimeFilter;
      });
    }

    if (selectedReturnDepartureTimeFilter !== 'all') {
      filtered = filtered.filter(flight => {
        if (!flight.returnFlight) return false;
        const timeOfDay = flight.returnFlight.timeOfDay || getTimeOfDay(flight.returnFlight.departureTime);
        return timeOfDay === selectedReturnDepartureTimeFilter;
      });
    }

    if (selectedReturnArrivalTimeFilter !== 'all') {
      filtered = filtered.filter(flight => {
        if (!flight.returnFlight) return false;
        const timeOfDay = flight.returnFlight.arrivalTimeOfDay || getArrivalTimeOfDay(flight.returnFlight.arrivalTime);
        return timeOfDay === selectedReturnArrivalTimeFilter;
      });
    }

    if (sortOption === 'cheapest') {
      filtered.sort((a, b) => (a.originalPriceAmount || a.rawPrice || 0) - (b.originalPriceAmount || b.rawPrice || 0));
    } else if (sortOption === 'fastest') {
      const getMinutes = (durationStr?: string) => {   
        if (!durationStr) return Infinity;
        
        // ✅ Handle Wakanow HH:MM:SS format
        if (durationStr.includes(':')) {
          const parts = durationStr.split(':');
          if (parts.length >= 2) {
            return (parseInt(parts[0], 10) * 60) + parseInt(parts[1], 10);
          }
        }

        let hours = 0;
        let minutes = 0;
        const hoursMatch = durationStr.match(/(\d+)h/);
        const minutesMatch = durationStr.match(/(\d+)m/);
        if (hoursMatch) hours = parseInt(hoursMatch[1]);
        if (minutesMatch) minutes = parseInt(minutesMatch[1]);
        return (hours * 60) + minutes;
      };
    
      filtered.sort((a, b) => {
        return getMinutes(a.duration) - getMinutes(b.duration);
      });
    } else {
      filtered.sort((a, b) => (a.departureTime || '').localeCompare(b.departureTime || ''));
    }

    return filtered;
  }, [processedFlights, selectedAirlineFilters, selectedStopFilter, selectedOutboundDepartureTimeFilter, selectedOutboundArrivalTimeFilter, selectedReturnDepartureTimeFilter, selectedReturnArrivalTimeFilter, sortOption]);

  const cheapestFlight = useMemo(() => {
    if (filteredAndSortedFlights.length === 0) return null;
    return filteredAndSortedFlights.reduce((min, flight) =>
      (flight.originalPriceAmount || flight.rawPrice || Infinity) < (min.originalPriceAmount || min.rawPrice || Infinity) ? flight : min
    );
  }, [filteredAndSortedFlights]);

  const fastestFlight = useMemo(() => {
    if (filteredAndSortedFlights.length === 0) return null;
    
    const getMinutes = (durationStr?: string) => {   
      if (!durationStr) return Infinity;

      
      if (durationStr.includes(':')) {
        const parts = durationStr.split(':');
        if (parts.length >= 2) {
          return (parseInt(parts[0], 10) * 60) + parseInt(parts[1], 10);
        }
      }
      
      // ✅ Handle ISO format
      let hours = 0, minutes = 0;
      const h = durationStr.match(/(\d+)h/);
      const m = durationStr.match(/(\d+)m/);
      if (h) hours = parseInt(h[1]);
      if (m) minutes = parseInt(m[1]);
      return (hours * 60) + minutes;
    };
    
    return filteredAndSortedFlights.reduce((min, flight) => 
      getMinutes(flight.duration) < getMinutes(min.duration) ? flight : min
    );
  }, [filteredAndSortedFlights]);

  const toggleAirlineFilter = (airline: string) => {
    setSelectedAirlineFilters(prev => {
      const newSet = new Set(prev);
      if (newSet.has(airline)) {
        newSet.delete(airline);
      } else {
        newSet.add(airline);
      }
      return newSet;
    });
  };

  const getBaggageText = (flight: ExtendedSearchResult): string => {
 
    if (flight.isWakanow) {
      if (flight.freeBaggage) {
        const baggage = flight.freeBaggage;
        if (baggage.BagCount > 0) {
          return `${baggage.BagCount} checked bag${baggage.BagCount > 1 ? 's' : ''}`;
        }
      }
      if (flight._wakanowData?.flight_summary?.slices?.[0]?.freeBaggage) {
        const baggage = flight._wakanowData.flight_summary.slices[0].freeBaggage;
        if (baggage.BagCount > 0) {
          return `${baggage.BagCount} checked bag${baggage.BagCount > 1 ? 's' : ''}`;
        }
      }
      if (flight.baggage) {
        try {
          const bags = JSON.parse(flight.baggage);
          const checkedBags = bags.find((b: any) => b.type === 'checked');
          if (checkedBags) {
            return `${checkedBags.quantity} checked bag${checkedBags.quantity > 1 ? 's' : ''}`;
          }
        } catch (e) {
          return flight.baggage || '';
        }
      }
      return '';
    }
    
    // ✅ NEW: If the baggage is already a clean string like "2 checked bags", return it directly
    if (flight.baggage && typeof flight.baggage === 'string' && !flight.baggage.startsWith('[')) {
      return flight.baggage;
    }

    // ✅ Fallback: Handle if it's still an old JSON string
    if (flight.baggage) {
      try {
        const bags = JSON.parse(flight.baggage);
        const checkedBags = bags.find((b: any) => b.type === 'checked');
        if (checkedBags) {
          return `${checkedBags.quantity} checked bag${checkedBags.quantity > 1 ? 's' : ''}`;
        }
      } catch (e) {
        return '';
      }
    }
    return '';
  };

  const routeTitle = useMemo(() => {
    // ✅ Check if this is a multi-city search
    const isMultiCity = searchParams?.tripType === 'multi-city' && searchParams?.segments?.length > 1;
    
    if (isMultiCity && searchParams?.segments) {
      const segments = searchParams.segments;
      const route = segments.map((s: any) => `${s.from} → ${s.to}`).join(' | ');
      return `Multi-City: ${route}`;
    }
    
    const origin = searchParams?.origin || '';
    const destination = searchParams?.destination || '';
    const tripType = searchParams?.tripType || 'Round Trip';
  
    if (origin && destination) {
      if (tripType === 'Round Trip' || tripType === 'round-trip') {
        return `From ${origin} to ${destination} and back`;
      }
      return `${origin} to ${destination}`;
    }
  
    if (processedFlights.length > 0) {
      const firstFlight = processedFlights[0];
      if (firstFlight.departureCity && firstFlight.arrivalCity) {
        const originCity = firstFlight.departureCity;
        const destinationCity = firstFlight.arrivalCity;
  
        if (firstFlight.isRoundTrip || (firstFlight.slices?.length || 0) > 1) {
          return `From ${originCity} to ${destinationCity} and back`;
        }
        return `${originCity} to ${destinationCity}`;
      }
  
      if (firstFlight.departureAirport && firstFlight.arrivalAirport) {
        const originCode = firstFlight.departureAirport;
        const destinationCode = firstFlight.arrivalAirport;
  
        if (firstFlight.isRoundTrip || (firstFlight.slices?.length || 0) > 1) {
          return `From ${originCode} to ${destinationCode} and back`;
        }
        return `${originCode} to ${destinationCode}`;
      }
    }
  
    return 'Flights';
  }, [searchParams, processedFlights]);
  
  const origin = useMemo(() => {
    return searchParams?.origin || (processedFlights[0]?.departureCity) || 'Lagos';
  }, [searchParams, processedFlights]);

  const destination = useMemo(() => {
    return searchParams?.destination || (processedFlights[0]?.arrivalCity) || 'London';
  }, [searchParams, processedFlights]);

  const hotelAndCarResults = useMemo(() => {
    if (searchType === 'flights') return [];
  
    let items: ExtendedSearchResult[] = [];
    
    if (Array.isArray(results)) {
      items = results.map((r: ExtendedSearchResult) => ({
        ...r,
        type: (r.type || searchType) as "flights" | "hotels" | "car-rentals"
      }));
    } else if (results && typeof results === 'object' && 'results' in results && Array.isArray((results as any).results)) {
      items = (results as any).results.map((r: ExtendedSearchResult) => ({
        ...r,
        type: (r.type || searchType) as "flights" | "hotels" | "car-rentals"
      }));
    } else if (results && typeof results === 'object' && 'data' in results && Array.isArray((results as any).data)) {
      items = (results as any).data.map((r: ExtendedSearchResult) => ({
        ...r,
        type: (r.type || searchType) as "flights" | "hotels" | "car-rentals"
      }));
    } else if (results && typeof results === 'object') {
      const possibleArray = Object.values(results);
      if (possibleArray.length > 0 && possibleArray[0] && typeof possibleArray[0] === 'object') {
        items = possibleArray as ExtendedSearchResult[];
      }
    }
  
    return items.map((item: ExtendedSearchResult) => {
      let originalPrice = 0;
      let originalCurrency = 'GBP';
  
      // Price extraction logic
      if (item.final_amount) {
        originalPrice = parseFloat(item.final_amount);
        originalCurrency = item.currency || 'GBP';
      } else if (item.original_amount) {
        originalPrice = parseFloat(item.original_amount);
        originalCurrency = item.original_currency || 'GBP';
      } else if (item.final_price) {
        originalPrice = parseFloat(item.final_price);
        originalCurrency = item.currency || 'GBP';
      } else if (item.price) {
        if (typeof item.price === 'string') {
          originalPrice = parseFloat(item.price.replace(/[^\d.]/g, '')) || 0;
        } else if (typeof item.price === 'number') {
          originalPrice = item.price;
        } else if (typeof item.price === 'object' && item.price.total) {
          originalPrice = parseFloat(item.price.total);
          originalCurrency = item.price.currency || 'GBP';
        }
      } else if (item.totalPrice) {
        const priceMatch = item.totalPrice.match(/[\d,]+\.?\d*/);
        if (priceMatch) {
          originalPrice = parseFloat(priceMatch[0].replace(/,/g, ''));
        }
      }
  
      // ✅ ✅ ✅ FIX: Check for vehicle data to force car-rentals type
      // This catches items with type "transfer-offer" from the API
      const hasVehicleData = !!(item.vehicle || 
                               item.partnerInfo?.serviceProvider || 
                               item.start?.locationCode ||
                               item.serviceProvider ||
                               item.vehicleCode ||
                               item.vehicleCategory);
  
      // ✅ If it has vehicle data OR searchType is car-rentals, treat as car rental
      if (searchType === 'car-rentals' || hasVehicleData) {
        console.log('🚗 Forcing car-rentals type for item:', item.id, 'hasVehicle:', hasVehicleData);
        return {
          ...item,
          type: 'car-rentals' as const,
          originalPriceAmount: originalPrice,
          originalPriceCurrency: originalCurrency,
          vehicle: item.vehicle,
          serviceProvider: item.serviceProvider || item.partnerInfo?.serviceProvider,
          cancellationRules: item.cancellationRules || [],
          distance: item.distance,
          start: item.start,
          end: item.end,
          methodsOfPaymentAccepted: item.methodsOfPaymentAccepted || [],
          supportedPaymentInstruments: item.supportedPaymentInstruments || [],
          extraServices: item.extraServices || [],
          duration: item.duration,
          offerId: item.offerId || item.id,
          offer_id: item.offerId || item.id,
          realData: {
            ...item.realData,
            offerId: item.offerId || item.id,
            pickupLocation: item.start?.locationCode,
            dropoffLocation: item.end?.locationCode,
            pickupDateTime: item.start?.dateTime,
            dropoffDateTime: item.end?.dateTime,
            vehicleType: item.vehicle?.description,
            vehicleCategory: item.vehicle?.category,
            seats: item.vehicle?.seats?.[0]?.count,
            baggage: item.vehicle?.baggages?.reduce((total: number, bag: any) => total + (bag.count || 0), 0),
          }
        };
      }
  
      // ✅ If it's a hotel
      return {
        ...item,
        type: searchType as "flights" | "hotels" | "car-rentals",
        originalPriceAmount: originalPrice,
        originalPriceCurrency: originalCurrency,
        realData: {
          offerId: item.offerId || item.id,
          pickupLocation: item.start?.locationCode || item.pickupLocation,
          dropoffLocation: item.end?.locationCode || item.dropoffLocation,
          pickupDateTime: item.start?.dateTime || item.pickupDateTime,
          dropoffDateTime: item.end?.dateTime || item.dropoffDateTime,
          price: originalPrice,
          currency: originalCurrency,
          vehicleType: item.vehicle?.description,
          vehicleCategory: item.vehicle?.category,
          seats: item.vehicle?.seats?.[0]?.count,
          baggage: item.vehicle?.baggages?.reduce((total: number, bag: any) => total + (bag.count || 0), 0),
          finalPrice: originalPrice,
        }
      };
    });
  }, [results, searchType]);
  

  useEffect(() => {
    const convertHotelCarPrices = async () => {
      if (!formatPriceWithCurrency || hotelAndCarResults.length === 0) return;

      const newPrices: Record<string, string> = {};

      for (const item of hotelAndCarResults) {
        const priceAmount = item.originalPriceAmount ?? 0;
        const currencyCode = item.originalPriceCurrency ?? 'GBP';
        
        if (priceAmount <= 0) {
          newPrices[item.id] = 'Price on request';
          continue;
        }

        try {
          const converted = await formatPriceWithCurrency(priceAmount, currencyCode);
          newPrices[item.id] = converted;
        } catch (error) {
          console.error('Failed to convert hotel/car price:', error);
          newPrices[item.id] = `${currency.symbol} ${priceAmount.toFixed(0)}`;
        }
      }

      setHotelCarPrices(newPrices);
    };

    convertHotelCarPrices();
  }, [hotelAndCarResults, currency.code, formatPriceWithCurrency, currency.symbol]);


  const filteredHotelAndCarResults = useMemo(() => {
    let filtered = [...hotelAndCarResults];
  
    filtered = filtered.filter((item) => {
      const numericPrice = item.originalPriceAmount || 0;
      return numericPrice <= priceRange;
    });
  
    if (searchType === 'hotels') {
      if (starRatings.length > 0) {
        filtered = filtered.filter(item => starRatings.includes(Math.floor(item.rating || 0)));
      }
      if (amenitiesFilter.length > 0) {
        filtered = filtered.filter(item => amenitiesFilter.every(a => item.amenities?.includes(a)));
      }
      if (popularFilter.length > 0) {
        filtered = filtered.filter(item => {
          const offers = item.offers || [];
          const labels = item.hotel?.amenityLabels || [];
          const labelText = labels.join(' | ');
          return popularFilter.every((f) => {
            if (f === 'Free cancellation') {
              return offers.some((o: any) =>
                o?.policies?.refundable?.cancellationRefund === 'REFUNDABLE_UP_TO_DEADLINE' ||
                (o?.policies?.cancellations?.length > 0)
              );
            }
            if (f === 'Breakfast included') {
              return offers.some((o: any) => /BREAKFAST|HALF_BOARD|FULL_BOARD/i.test(o?.boardType || ''));
            }
            return new RegExp(f.replace(/\s+/g, '.?'), 'i').test(labelText);
          });
        });
      }
      if (propertyFacilityFilter.length > 0) {
        filtered = filtered.filter(item => {
          const labels = item.hotel?.amenityLabels || [];
          const text = labels.join(' | ');
          return propertyFacilityFilter.every((f) => new RegExp(f.replace(/\s+/g, '.?'), 'i').test(text));
        });
      }
      if (bedTypeFilter.length > 0) {
        filtered = filtered.filter(item =>
          (item.offers || []).some((o: any) =>
            bedTypeFilter.includes(titleCaseHotel(o?.room?.typeEstimated?.bedType || ''))
          )
        );
      }
      if (roomFeatureFilter.length > 0) {
        filtered = filtered.filter(item =>
          (item.offers || []).some((o: any) =>
            roomFeatureFilter.includes(titleCaseHotel(o?.room?.typeEstimated?.category || ''))
          )
        );
      }
      if (mealFilter.length > 0) {
        filtered = filtered.filter(item =>
          (item.offers || []).some((o: any) =>
            mealFilter.includes(mapBoardTypeHotel(o?.boardType) || '')
          )
        );
      }
      if (brandFilter.length > 0) {
        filtered = filtered.filter(item => brandFilter.includes(item.hotel?.chainName || ''));
      }
      if (guestRatingFilter !== null) {
        filtered = filtered.filter(item => (item.hotel?.guestRating || 0) >= guestRatingFilter);
      }
      if (reviewCountFilter.length > 0) {
        filtered = filtered.filter(item => {
          const n = item.hotel?.totalReviews || 0;
          return reviewCountFilter.some((b) => n >= parseInt(b.replace('+', '')));
        });
      }
      if (freeCancelFilter) {
        filtered = filtered.filter(item =>
          (item.offers || []).some((o: any) =>
            o?.policies?.refundable?.cancellationRefund === 'REFUNDABLE_UP_TO_DEADLINE' ||
            (o?.policies?.cancellations?.length > 0)
          )
        );
      }
      if (payAtHotelFilter) {
        filtered = filtered.filter(item =>
          (item.offers || []).some((o: any) => /GUARANTEE/i.test(o?.policies?.paymentType || ''))
        );
      }
      if (roomFacilityFilter.length > 0) {
        filtered = filtered.filter(item =>
          (item.offers || []).some((o: any) => {
            const rd =
              (typeof o?.room?.description === 'string' ? o.room.description : '') ||
              o?.room?.description?.text || '';
            const hits = ROOM_FACILITY_PATTERNS.filter(([re]) => re.test(rd)).map(([, l]) => l);
            return roomFacilityFilter.every((f) => hits.includes(f));
          })
        );
      }
      if (accessibilityFilter.length > 0) {
        filtered = filtered.filter(item => {
          const labels = (item.hotel?.amenityLabels || []).join(' | ');
          return accessibilityFilter.every((f) => new RegExp(f.replace(/\s+/g, '.?'), 'i').test(labels));
        });
      }
    } else if (searchType === 'car-rentals') {
      if (carTypeFilter.length > 0) {
        filtered = filtered.filter(item => item.vehicleCode && carTypeFilter.includes(item.vehicleCode));
      }
      if (transmissionFilter.length > 0) {
        filtered = filtered.filter(item => item.transmission && transmissionFilter.includes(item.transmission));
      }
      if (seatCapacityFilter.length > 0) {
        filtered = filtered.filter(item => item.seats && seatCapacityFilter.includes(item.seats));
      }
      if (providerFilter.length > 0) {
        filtered = filtered.filter(item => item.provider && providerFilter.includes(item.provider));
      }
    }
  
    if (sortBy === 'price') {
      filtered.sort((a, b) => (a.originalPriceAmount || 0) - (b.originalPriceAmount || 0));
    } else if (sortBy === 'rating') {
      filtered.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    }
  
    return filtered;
  }, [
    hotelAndCarResults, searchType, priceRange, sortBy,
    starRatings, amenitiesFilter,
    popularFilter, propertyFacilityFilter, bedTypeFilter, roomFeatureFilter,
    mealFilter, brandFilter, guestRatingFilter, reviewCountFilter,
    freeCancelFilter, payAtHotelFilter, roomFacilityFilter, accessibilityFilter,
    carTypeFilter, transmissionFilter, seatCapacityFilter, providerFilter,
  ]);

  /* ═══ Dynamically extract available hotel filter options ═══ */
const hotelFilterOptions = useMemo(() => {
  if (searchType !== 'hotels' || hotelAndCarResults.length === 0) return null;

  const priceMin = { v: Infinity };
  const priceMax = { v: 0 };
  let hasPrice = false;

  const bump = (map: Map<string, number>, k: string) =>
    map.set(k, (map.get(k) || 0) + 1);
  const add = (set: Set<string>, v: string) => v && set.add(v);

  const popular = new Map<string, number>();
  const propertyTypes = new Set<string>();
  const starRatingsSet = new Set<number>();
  const bedTypes = new Set<string>();
  const roomFeatures = new Set<string>();
  const meals = new Set<string>();
  const brands = new Set<string>();
  const guestRatings = new Map<number, number>();
  const propertyFacilities = new Map<string, number>();
  const roomFacilities = new Map<string, number>();
  const accessibility = new Map<string, number>();
  const reviewBuckets = new Set<string>();

  let hasFreeCancel = false;
  let hasPayAtHotel = false;
  let hasPrepay = false;

  for (const item of hotelAndCarResults) {
    const h: any = (item as any).hotel || {};
    const offers: any[] = (item as any).offers || [];
    const bestOffer = offers[0];

    /* Price */
    const p = (item as any).originalPriceAmount;
    if (typeof p === 'number' && p > 0) {
      priceMin.v = Math.min(priceMin.v, p);
      priceMax.v = Math.max(priceMax.v, p);
      hasPrice = true;
    }

    /* Star rating */
    const star = (item as any).rating;
    if (typeof star === 'number' && star >= 1 && star <= 5) {
      starRatingsSet.add(Math.floor(star));
    }

    /* Guest rating */
    const gr = h.guestRating ?? (item as any).guestRating;
    if (typeof gr === 'number' && gr > 0) {
      const bucket = Math.round(gr * 2) / 2;
      guestRatings.set(bucket, (guestRatings.get(bucket) || 0) + 1);
    }

    /* Reviews count */
    const reviews = h.totalReviews ?? (item as any).totalReviews;
    if (typeof reviews === 'number') {
      if (reviews >= 500) reviewBuckets.add('500+');
      if (reviews >= 200) reviewBuckets.add('200+');
      if (reviews >= 100) reviewBuckets.add('100+');
    }

    /* Brand / chain */
    const brand = h.chainName || h.chainCode;
    if (typeof brand === 'string' && brand.trim()) add(brands, brand.trim());



    /* Property amenities — from amenityLabels */
    const labels: string[] = Array.isArray(h.amenityLabels) ? h.amenityLabels : [];
    const labelText = labels.join(' | ');
    for (const [re, lbl] of AMENITY_PATTERNS) if (re.test(labelText)) bump(propertyFacilities, lbl);
    for (const [re, lbl] of ACCESS_PATTERNS) if (re.test(labelText)) bump(accessibility, lbl);

    /* Description scan */
    const desc =
      (typeof h.description === 'string' ? h.description : '') ||
      (typeof (item as any).description === 'string' ? (item as any).description : '');
    if (desc) {
      for (const [re, lbl] of AMENITY_PATTERNS) if (re.test(desc)) bump(propertyFacilities, lbl);
      for (const [re, lbl] of ACCESS_PATTERNS) if (re.test(desc)) bump(accessibility, lbl);
    }

    /* Per-offer scan */
    for (const o of offers) {
      const t = o?.room?.typeEstimated || {};
      if (t.bedType) add(bedTypes, titleCaseHotel(t.bedType));
      if (t.category) add(roomFeatures, titleCaseHotel(t.category));

      const board = o?.boardType || o?.board;
      const meal = mapBoardTypeHotel(board);
      if (meal) add(meals, meal);

      /* Free cancellation */
      if (
        o?.policies?.refundable?.cancellationRefund === 'REFUNDABLE_UP_TO_DEADLINE' ||
        (o?.policies?.cancellations?.length > 0)
      ) hasFreeCancel = true;

      /* Payment */
      const payType = o?.policies?.paymentType || o?.paymentType;
      if (typeof payType === 'string') {
        if (/GUARANTEE/i.test(payType)) hasPayAtHotel = true;
        if (/DEPOSIT|PREPAY/i.test(payType)) hasPrepay = true;
      }

      /* Room description */
      const rd =
        (typeof o?.room?.description === 'string' ? o.room.description : '') ||
        o?.room?.description?.text ||
        '';
      if (rd) {
        for (const [re, lbl] of ROOM_FACILITY_PATTERNS) if (re.test(rd)) bump(roomFacilities, lbl);
      }
    }

    /* Popular tags */
    if (hasFreeCancel) bump(popular, 'Free cancellation');
    if (meals.size > 0) bump(popular, 'Breakfast included');
    if (propertyFacilities.has('Free WiFi')) bump(popular, 'Free WiFi');
    if (propertyFacilities.has('Swimming Pool')) bump(popular, 'Swimming Pool');
    if (propertyFacilities.has('Parking available')) bump(popular, 'Parking available');
  }

  return {
    price: {
      min: hasPrice ? Math.floor(priceMin.v) : 0,
      max: hasPrice ? Math.ceil(priceMax.v) : 0,
      hasData: hasPrice,
    },
    popular: [...popular.entries()].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count),
    propertyTypes: [...propertyTypes].sort(),
    starRatings: [...starRatingsSet].sort((a, b) => b - a),
    bedTypes: [...bedTypes].sort(),
    roomFeatures: [...roomFeatures].sort(),
    meals: [...meals].sort(),
    brands: [...brands].sort(),
    guestRatings: [...guestRatings.entries()]
      .map(([value, count]) => ({
        value,
        label:
          value >= 9 ? `Great ${value}+` :
          value >= 8 ? `Very Good ${value}+` :
          value >= 7 ? `Good ${value}+` : `${value}+`,
        count,
      }))
      .sort((a, b) => b.value - a.value),
    propertyFacilities: [...propertyFacilities.entries()].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count),
    roomFacilities: [...roomFacilities.entries()].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count),
    accessibility: [...accessibility.entries()].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count),
    reviewBuckets: ['500+', '200+', '100+'].filter((b) => reviewBuckets.has(b)),
    hasFreeCancel,
    hasPayAtHotel,
    hasPrepay,
  };
}, [hotelAndCarResults, searchType]);


  const uniqueCarTypes = useMemo(() => {
    const types = hotelAndCarResults
      .filter(r => r.type === 'car-rentals')
      .map(r => r.vehicleCode || '')
      .filter(Boolean);
    return Array.from(new Set(types));
  }, [hotelAndCarResults]);

  const uniqueSeatCapacities = useMemo(() => {
    const seats = hotelAndCarResults
      .filter(r => r.type === 'car-rentals')
      .map(r => r.seats || 0)
      .filter(s => s > 0);
    return Array.from(new Set(seats)).sort((a, b) => a - b);
  }, [hotelAndCarResults]);

  const uniqueProviders = useMemo(() => {
    const providers = hotelAndCarResults
      .filter(r => r.type === 'car-rentals')
      .map(r => r.provider)
      .filter(Boolean);
    return Array.from(new Set(providers));
  }, [hotelAndCarResults]);

  const toggleFilter = (set: React.Dispatch<React.SetStateAction<any[]>>, current: any[], value: any) => {
    set(current.includes(value) ? current.filter(i => i !== value) : [...current, value]);
  };

  const clearAllFilters = () => {
    setPriceRange(2000000);
    setStarRatings([]);
    setAmenitiesFilter([]);
    setPopularFilter([]);
    setPropertyTypeFilter([]);
    setBedTypeFilter([]);
    setRoomFeatureFilter([]);
    setMealFilter([]);
    setBrandFilter([]);
    setGuestRatingFilter(null);
    setFreeCancelFilter(false);
    setPayAtHotelFilter(false);
    setRoomFacilityFilter([]);
    setAccessibilityFilter([]);
    setReviewCountFilter([]);
    setPropertyFacilityFilter([]);
  
    setCarTypeFilter([]);
    setTransmissionFilter([]);
    setSeatCapacityFilter([]);
    setProviderFilter([]);
    setSortBy('match');
  };

  const renderFilterSection = (title: string, content: React.ReactNode) => (
    <div className="py-6 border-b border-gray-100 last:border-0">
      <h4 className="text-[10px] font-black text-gray-900 uppercase tracking-[0.15em] mb-4">{title}</h4>
      <div className="space-y-3">{content}</div>
    </div>
  );

  const renderCheckbox = (label: string, isChecked: boolean, onChange: () => void) => (
    <label key={label} className="flex items-center gap-3 cursor-pointer group">
      <div
        onClick={onChange}
        className={`w-5 h-5 rounded-lg border-2 transition-all flex items-center justify-center ${isChecked ? 'bg-[#33a8da] border-[#33a8da]' : 'border-gray-200 group-hover:border-[#33a8da]'}`}
      >
        {isChecked && <i className="fa-solid fa-check text-white text-xs" aria-hidden />}
      </div>
      <span className={`text-xs font-bold ${isChecked ? 'text-gray-900' : 'text-gray-500 group-hover:text-gray-700'}`}>{label}</span>
    </label>
  );
  const handleBookFlight = useCallback(async (flight: ExtendedSearchResult) => {
    if (flight._isBooking) return;
  
    if (!flight.selectData) {
      toast.error('Missing flight selection data. Please search again.', { id: 'flight-select' });
      return;
    }
  
    console.log('📦 Book Now - Flight data:', {
      id: flight.id,
      selectDataLength: flight.selectData?.length,
      originalSelectDataLength: (flight as any).originalSelectData?.length,
      hasWakanowData: !!flight._wakanowData,
      hasPriceBreakdown: !!flight.priceBreakdown,
      hasFareRules: flight.fare_rules?.length > 0,
    });
  
    flight._isBooking = true;
    setBookingFlightId(flight.id);
  
    try {
      const bookingData: ExtendedSearchResult = {
        ...flight,
        BookingId: (flight as any).BookingId || flight.bookingId,
        originalSelectData:
          (flight as any).originalSelectData ||
          (flight as any).originalShortToken,
        originalShortToken:
          (flight as any).originalShortToken ||
          (flight as any).originalSelectData,
        bookingData: (flight as any).bookingData,
        _isBooking: false,
      };
  
      console.log('🚀 onSelect payload:', {
        bookingId: bookingData.bookingId,
        BookingId: (bookingData as any).BookingId,
        selectDataLength: bookingData.selectData?.length,
        originalSelectDataLength: (bookingData as any).originalSelectData?.length,
        hasBookingDataObject: !!(bookingData as any).bookingData,
      });
  
      toast.success('Proceeding to booking!', { id: 'flight-select' });
      onSelect?.(bookingData);
    } catch (error: any) {
      console.error('Failed to book flight:', error);
      toast.error('Please try again.', { id: 'flight-select' });
      flight._isBooking = false;
      setBookingFlightId(null);
    }
  }, [onSelect]);


  const handleViewDetails = useCallback(async (flight: ExtendedSearchResult, e: React.MouseEvent) => {
    e.stopPropagation();
    
    if (flight.isWakanow && flight.selectData) {
      if (flight._wakanowData || flight.fare_rules?.length > 0) {
        console.log('✅ Already have cached data, navigating directly');
        sessionStorage.setItem('selectedFlightDetails', JSON.stringify(flight));
        router.push(`/flights/${encodeURIComponent(flight.id)}`);
        return;
      }
      
      try {
        toast.loading('Loading flight details...', { id: 'view-details' });
        
        const { selectWakanowFlight } = await import('@/lib/wakanow-api');
        const selectResult = await selectWakanowFlight(flight.selectData, 'NGN');
        const responseData = selectResult?.data;
        
        if (responseData) {
          console.log('✅ Pre-fetched Wakanow data (ONCE)');
          
          const flightSummary = responseData.flight_summary;
          const priceBreakdown = responseData.priceBreakdown;
          const slices = flightSummary?.slices || flight.slices || [];
          
          
          const stopInfo = responseData.stop_information || null;
          const technicalStops = stopInfo?.technicalStops || [];
          const hasTechnicalStops = stopInfo?.summary?.hasTechnicalStops || false;
          const totalTechnicalStops = stopInfo?.summary?.totalTechnicalStops || 0;
          
         
          let allTechnicalStops = [...technicalStops];
          if (!hasTechnicalStops && responseData.flight_summary?.slices) {
            for (const slice of responseData.flight_summary.slices) {
              for (const segment of (slice.segments || [])) {
                const stops = segment.technicalStops || segment.technical_stops || [];
                if (stops.length > 0) {
                  allTechnicalStops = allTechnicalStops.concat(stops.map((stop: any) => ({
                    AirportCode: stop.AirportCode || stop.airportCode || '',
                    AirportName: stop.AirportName || stop.airportName || '',
                    ArrivalDate: stop.ArrivalDate || stop.arrivalDate || '',
                    DepartureDate: stop.DepartureDate || stop.departureDate || '',
                    Duration: stop.Duration || stop.duration || '',
                  })));
                }
              }
            }
          }
          
       
          const finalTechnicalStops = allTechnicalStops;
          const finalHasTechnicalStops = hasTechnicalStops || allTechnicalStops.length > 0;
          const finalTotalTechnicalStops = totalTechnicalStops || allTechnicalStops.length;
          
          let freeBaggage = null;
          if (slices.length > 0) {
            freeBaggage = slices[0]?.freeBaggage || 
                          slices[0]?.segments?.[0]?.freeBaggage || 
                          null;
          }
          
          const isRefundable = flightSummary?.isRefundable || false;
          const fareRules = responseData.fare_rules || [];
          const penaltyRules = responseData.penalty_rules || [];
          
          const rawMessages = responseData.custom_messages || [];
          let customMessages: Array<{ Title: string; Message: string; SeverityLevel: 'High' | 'Medium' | 'Low' }> = [];
          
          if (Array.isArray(rawMessages) && rawMessages.length > 0) {
            if (typeof rawMessages[0] === 'object' && rawMessages[0] !== null && 'Title' in rawMessages[0]) {
              customMessages = rawMessages as unknown as Array<{ Title: string; Message: string; SeverityLevel: 'High' | 'Medium' | 'Low' }>;
            } else if (typeof rawMessages[0] === 'string') {
              customMessages = rawMessages.map((msg: string) => ({
                Title: 'Message',
                Message: msg,
                SeverityLevel: 'Medium' as const,
              }));
            }
          }
          
          const enrichedFlight: ExtendedSearchResult = {
            ...flight,
            bookingId: responseData.booking_id || flight.id,
            BookingId: responseData.booking_id || flight.id,
            
            // ✅ CRITICAL: selectData = LONG (3824) token from response
            selectData:
              (responseData as any).wakanowSelectData ||
              (responseData as any).bookingData ||
              (responseData as any).selectData ||
              flight.selectData,
            
            // ✅ originalSelectData = SHORT (148) token
            originalSelectData:
              (flight as any).originalSelectData ||
              (flight as any).originalShortToken ||
              responseData.select_data,
            

            originalShortToken:
              (flight as any).originalShortToken ||
              (flight as any).originalSelectData ||
              responseData.select_data,
            
          
            bookingData: {
              selectData:
                (responseData as any).wakanowSelectData ||
                (responseData as any).bookingData ||
                (responseData as any).selectData ||
                flight.selectData,
              bookingData:
                (responseData as any).wakanowSelectData ||
                (responseData as any).bookingData ||
                (responseData as any).selectData ||
                flight.selectData,
              wakanowSelectData:
                (responseData as any).wakanowSelectData ||
                (responseData as any).bookingData ||
                (responseData as any).selectData ||
                flight.selectData,
              bookingId: responseData.booking_id || flight.id,
              originalShortToken:
                (flight as any).originalShortToken ||
                (flight as any).originalSelectData ||
                responseData.select_data,
            },
            
            slices: slices,

            flight_summary: flightSummary,
            freeBaggage: freeBaggage,
            isRefundable: isRefundable,
            fare_rules: fareRules,
            penalty_rules: penaltyRules,
            terms_and_conditions: responseData.terms_and_conditions || null,
            priceBreakdown: priceBreakdown || undefined,
            basePrice: priceBreakdown?.basePrice || 0,
            markupAmount: priceBreakdown?.markupAmount || 0,
            markupPercentage: priceBreakdown?.markupPercentage || 10,
            serviceFee: priceBreakdown?.serviceFee || 0,
            serviceFeePercentage: priceBreakdown?.serviceFeePercentage || 5,
            taxes: priceBreakdown?.taxes?.toString() || '0',
            taxPercentage: priceBreakdown?.taxPercentage || 15,
            totalAmount: priceBreakdown?.totalAmount || 0,
            currency: priceBreakdown?.currency || 'NGN',
            custom_messages: customMessages,
            _wakanowData: responseData,
            technicalStops: finalTechnicalStops,
            hasTechnicalStops: finalHasTechnicalStops,
            totalTechnicalStops: finalTotalTechnicalStops,
            stopInformation: stopInfo,
            _isRealData: true,
          };
          
          toast.success('Flight details loaded!', { id: 'view-details' });
          
          sessionStorage.setItem('selectedFlightDetails', JSON.stringify(enrichedFlight));
          
          setProcessedFlights(prev => 
            prev.map(f => f.id === flight.id ? enrichedFlight : f)
          );
          
          router.push(`/flights/${encodeURIComponent(flight.id)}`);
          return;
        }
      } catch (error) {
        console.error('Failed to pre-fetch flight details:', error);
        toast.error('Could not load full flight details. Showing basic info.', { id: 'view-details' });
      }
    }
    
    sessionStorage.setItem('selectedFlightDetails', JSON.stringify(flight));
    router.push(`/flights/${encodeURIComponent(flight.id)}`);
  }, [router]);

  const buildDuffelOfferData = useCallback((flight: ExtendedSearchResult) => {
   
    const actualOfferId = flight.offer_id || flight.id;
    

    console.log('🔍 DUFFEL: Building offer data:', {
      offer_id: flight.offer_id,
      offer_request_id: flight.offer_request_id,
      id: flight.id,
      actualOfferId,
      total_amount: flight.totalAmount || flight.total_amount || flight.final_amount,
    });
    
    return {
      id: actualOfferId,  
      offer_request_id: flight.offer_request_id,  
      total_amount: flight.totalAmount || flight.total_amount || flight.final_amount || 0,
      total_currency: flight.currency || flight.total_currency || 'GBP',
      passengers: flight.slices?.[0]?.segments?.[0]?.passengers || 
                 flight.passengers || 
                 [],
      slices: flight.slices || [],
      owner: flight.owner || { name: flight.airlineName || 'Unknown' },
    };
  }, []);


  const renderFlightCard = (flight: ExtendedSearchResult) => {
    const isRefundable = flight.isWakanow 
      ? (flight.isRefundable || flight._wakanowData?.flight_summary?.isRefundable || false)
      : (flight.conditions?.refund_before_departure?.allowed || false);
    
    const baggageText = getBaggageText(flight);
    const displayPrice = flightPrices[flight.id] || 'Loading...';
    const isBookingThisFlight = bookingFlightId === flight.id;
  
    const isWakanowDomestic = flight.isWakanow && (flight as any).isWakanowDomestic === true;
    const isWakanowInternational = flight.isWakanow && (flight as any).isWakanowDomestic === false;
    const isDuffelFlight = !flight.isWakanow;
  
   
    const slices = flight.slices || [];
    const isMultiCity = slices.length > 2;
    const isRoundTrip = flight.isRoundTrip || slices.length === 2;
    const computeDur = (dep?: string, arr?: string) => {
      if (!dep || !arr) return '';
      try {
        const d = new Date(dep);
        const a = new Date(arr);
        const diffMin = Math.round((a.getTime() - d.getTime()) / 60000);
        if (diffMin <= 0) return '';
        const h = Math.floor(diffMin / 60);
        const m = diffMin % 60;
        return m > 0 ? `${h}h ${m}m` : `${h}h`;
      } catch { return ''; }
    };
    
    const outboundDur = computeDur(flight.departureTime, flight.arrivalTime) || formatDuration(flight.duration) || '';
    const returnDur = computeDur(flight.returnFlight?.departureTime, flight.returnFlight?.arrivalTime) || formatDuration(flight.returnFlight?.duration || '') || '';
  

    const allSegments: any[] = [];
    slices.forEach((slice: any) => {
      if (slice.segments) {
        slice.segments.forEach((seg: any) => {
          allSegments.push({
            ...seg,
            sliceIndex: slices.indexOf(slice),
            isLastSegment: seg === slice.segments[slice.segments.length - 1],
          });
        });
      }
    });
  
    const handleBookClick = async (e: React.MouseEvent) => {
      e.stopPropagation();
      if (isBookingThisFlight) return;
  
      if (isDuffelFlight) {
        const offerData = buildDuffelOfferData(flight);
        if (!offerData.id?.startsWith('off_')) {
          console.error('❌ DUFFEL: Invalid offer ID:', offerData.id);
          toast.error('Invalid flight offer. Please search again.');
          return;
        }
        const flightWithOfferData = {
          ...flight,
          offerData: offerData,
          offer_id: offerData.id,
          offer_request_id: flight.offer_request_id || offerData.offer_request_id,
        };
        onSelect?.(flightWithOfferData);
      } else {
        await handleBookFlight(flight);
      }
    };
  
    return (
      <div
        key={flight.id}
        className="bg-white rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition overflow-hidden cursor-pointer"
        onClick={() => {
          if (isDuffelFlight) {
            const offerData = buildDuffelOfferData(flight);
            const flightWithOfferData = {
              ...flight,
              offerData: offerData,
              offer_id: offerData.id,
              offer_request_id: flight.offer_request_id || offerData.offer_request_id,
            };
            router.push(`/flights/${encodeURIComponent(flight.id)}?offerData=${encodeURIComponent(JSON.stringify(flightWithOfferData.offerData))}`);
          } else {
            router.push(`/flights/${encodeURIComponent(flight.id)}`);
          }
        }}
      >
        <div className="p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-100">
            <div className="flex items-center gap-4">
              {flight.airlineLogo ? (
                <img
                  src={flight.airlineLogo}
                  className="w-12 h-12 object-contain"
                  alt={flight.airlineName}
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${(flight.airlineName || 'Airline').substring(0, 2)}&background=33a8da&color=fff&length=2&size=48`;
                  }}
                />
              ) : (
                <div className="w-12 h-12 bg-gradient-to-br from-[#33a8da] to-[#2c98c7] rounded-xl flex items-center justify-center text-white font-bold text-lg">
                  {(flight.airlineName || 'AI').substring(0, 2)}
                </div>
              )}
              <div>
                <h4 className="font-bold text-gray-900 text-lg">{flight.airlineName}</h4>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  {isMultiCity && (
                    <span className="text-[10px] font-semibold text-purple-600 bg-purple-50 px-2 py-0.5 rounded-full">
                      Multi-City
                    </span>
                  )}
                  {isRoundTrip && !isMultiCity && (
                    <span className="text-[10px] font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                      Round Trip
                    </span>
                  )}
                  {isWakanowDomestic && (
                    <span className="text-[10px] font-semibold text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
                      Domestic
                    </span>
                  )}
                  {(isDuffelFlight || isWakanowInternational) && !isMultiCity && (
                    <span className="text-[10px] font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                      International
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-gray-900">{displayPrice}</div>
              {isLoadingRates && (
                <p className="text-[9px] text-gray-400 mt-1">Converting...</p>
              )}
              <button
                className="mt-2 bg-[#33a8da] text-white font-semibold px-5 py-1.5 rounded-lg text-sm hover:bg-[#2c98c7] transition disabled:opacity-50"
                onClick={handleBookClick}
                disabled={isBookingThisFlight}
              >
                {isBookingThisFlight ? (
                  <span className="flex items-center gap-2">
                  <i className="fa-solid fa-circle-notch fa-spin" aria-hidden />
                  Loading...
                </span>
                ) : (
                  'Book Now'
                )}
              </button>
            </div>
          </div>
  
          
          {isMultiCity && slices.length > 0 && (
            <div className="mb-4 p-3 bg-blue-50 rounded-xl border border-blue-100">
              <div className="flex items-center gap-2 flex-wrap">
                {slices.map((slice: any, idx: number) => {
                  const origin = slice.origin?.iata_code || slice.departureCode || '--';
                  const destination = slice.destination?.iata_code || slice.arrivalCode || '--';
                  return (
                    <React.Fragment key={`route-${idx}`}>
                      <span className="text-sm font-bold text-gray-900">{origin}</span>
                      <i className="fa-solid fa-arrow-right text-blue-400 text-sm flex-shrink-0" aria-hidden />
                      <span className="text-sm font-bold text-gray-900">{destination}</span>
                      {idx < slices.length - 1 && (
                        <span className="text-xs text-gray-400 mx-1">|</span>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
              <p className="text-xs text-blue-600 mt-1">
                {slices.length} legs • {slices.reduce((total: number, s: any) => total + (s.segments?.length || 0), 0)} segments
              </p>
            </div>
          )}
  
       
          <div className="space-y-4">
            {isMultiCity ? (
             
              slices.map((slice: any, sliceIdx: number) => {
                const segments = slice?.segments || [];
                if (segments.length === 0) return null;
  
                const firstSeg = segments[0];
                const lastSeg = segments[segments.length - 1];
                
                
                const origin = slice.origin?.iata_code || firstSeg?.origin?.iata_code || slice.departureCode || '--';
                const destination = slice.destination?.iata_code || lastSeg?.destination?.iata_code || slice.arrivalCode || '--';
                const originName = slice.origin?.name || firstSeg?.origin?.name || slice.departureName || '';
                const destinationName = slice.destination?.name || lastSeg?.destination?.name || slice.arrivalName || '';
                
          
                const depTime = firstSeg?.departing_at || firstSeg?.departure?.at || slice.departureTime || slice.departure_time || '';
                const arrTime = lastSeg?.arriving_at || lastSeg?.arrival?.at || slice.arrivalTime || slice.arrival_time || '';
                const depDate = depTime ? formatFullDate(depTime) : '';
                const arrDate = arrTime ? formatFullDate(arrTime) : '';
                
                // ✅ Format times using formatTime
                const depTimeFormatted = depTime ? formatTime(depTime) : '--:--';
                const arrTimeFormatted = arrTime ? formatTime(arrTime) : '--:--';
                
                const sliceDuration = formatDuration(slice.duration || slice.tripDuration || '');
                const stopCount = segments.length - 1;
                const stopText = stopCount === 0 ? 'Non stop' : stopCount === 1 ? '1 Stop' : `${stopCount} Stops`;
  
                return (
                  <div key={`slice-${sliceIdx}`} className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-bold text-gray-400 uppercase">
                        Leg {sliceIdx + 1}: {origin} → {destination}
                      </span>
                      <span className="text-xs text-gray-400">
                        {sliceDuration} • {stopText}
                      </span>
                    </div>
  
                    <div className="flex items-center justify-between">
                      <div className="text-left">
                        <p className="text-xl font-bold text-gray-900">{depTimeFormatted}</p>
                        <p className="text-xs font-bold text-gray-500 uppercase">{origin}</p>
                        <p className="text-[10px] text-gray-400">{originName}</p>
                        {depDate && <p className="text-[9px] text-gray-400 mt-0.5">{depDate}</p>}
                      </div>
  
                      <div className="flex-1 mx-4">
                        <div className="relative">
                          <div className="w-full h-[1px] bg-gray-300"></div>
                          <div className="absolute left-1/2 -translate-x-1/2 -top-4">
                            <svg className="w-4 h-4 text-[#33a8da]" fill="currentColor" viewBox="0 0 24 24">
                              <path d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" />
                            </svg>
                          </div>
                        </div>
                        <div className="text-center mt-4">
                          <p className="text-xs font-medium text-gray-600">{sliceDuration || '--'}</p>
                          <p className="text-[10px] text-gray-400">{stopText}</p>
                        </div>
                      </div>
  
                      <div className="text-right">
                        <p className="text-xl font-bold text-gray-900">{arrTimeFormatted}</p>
                        <p className="text-xs font-bold text-gray-500 uppercase">{destination}</p>
                        <p className="text-[10px] text-gray-400">{destinationName}</p>
                        {arrDate && <p className="text-[9px] text-gray-400 mt-0.5">{arrDate}</p>}
                      </div>
                    </div>

                    {stopCount > 0 && (
  <div className="mt-3 pt-3 border-t border-gray-200">
    <div className="flex items-center gap-2 text-xs text-amber-600">
    <i className="fa-solid fa-clock" aria-hidden />
      <span className="font-medium">
        {stopCount} stop{stopCount > 1 ? 's' : ''}:
      </span>
      {segments.slice(0, -1).map((seg: any, idx: number) => {
     
        const stopLocation = seg.layover || 
                            seg.destination?.name || 
                            seg.destination?.city_name || 
                            seg.destination?.iata_code || 
                            seg.destinationCode || 
                            seg.arrival_city ||
                            seg.arrival_name ||
                            'Unknown';
        
        const nextSeg = segments[idx + 1];
        let layoverDuration = '';
        
      
        if (seg.layoverDuration) {
          layoverDuration = seg.layoverDuration;
        } else if (seg.arriving_at && nextSeg?.departing_at) {
          try {
            const arrival = new Date(seg.arriving_at);
            const departure = new Date(nextSeg.departing_at);
            const diffMinutes = (departure.getTime() - arrival.getTime()) / (1000 * 60);
            const hours = Math.floor(diffMinutes / 60);
            const minutes = Math.round(diffMinutes % 60);
            if (hours > 0 && minutes > 0) layoverDuration = `${hours}h ${minutes}m`;
            else if (hours > 0) layoverDuration = `${hours}h`;
            else if (minutes > 0) layoverDuration = `${minutes}m`;
          } catch (e) {}
        }
        
        const stopDetails = slice.stopDetails;
        let stopName = stopLocation;
        if (stopDetails && stopDetails.stopLocations && stopDetails.stopLocations[idx]) {
          const stopInfo = stopDetails.stopLocations[idx];
          stopName = stopInfo.location || stopInfo.arrivalName || stopInfo.arrivalCode || stopLocation;
        }
        
        return (
          <span key={`stop-${idx}`} className="text-gray-500">
            {stopName}
            {layoverDuration && <span className="text-gray-400"> ({layoverDuration})</span>}
            {idx < stopCount - 1 && <span className="mx-1">→</span>}
          </span>
        );
      })}
    </div>
  </div>
)}
  
                  

  
                    {/* ✅ Baggage info per segment */}
                    {segments.some((seg: any) => seg.freeBaggage) && (
                      <div className="mt-2 flex items-center gap-3 text-[10px] text-gray-500">
                        <span className="font-medium">Baggage:</span>
                        {segments.map((seg: any, idx: number) => {
                          const baggage = seg.freeBaggage;
                          if (!baggage || baggage.BagCount === 0) return null;
                          return (
                            <span key={`bag-${idx}`} className="bg-white px-2 py-0.5 rounded border border-gray-200">
                              {baggage.BagCount} × {baggage.Weight || 23}kg
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })
            ) : (
            
              <>
                                {/* Outbound */}
                                <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold text-gray-400 uppercase">
                      {isRoundTrip ? 'Depart' : 'Depart'}
                    </span>
                    <p className="text-xs font-medium text-gray-600">{formatDuration(flight.duration)}</p>
                  </div>
  
                  <div className="flex items-center justify-between">
                    <div className="text-left">
                      <p className="text-xl font-bold text-gray-900">{formatTime(flight.departureTime)}</p>
                      <p className="text-xs font-bold text-gray-500 uppercase">{flight.departureAirport}</p>
                      <p className="text-[10px] text-gray-400">{flight.departureCity || ''}</p>
                      <p className="text-[9px] text-gray-400 mt-0.5">{formatFullDate(flight.departureTime)}</p>
                    </div>
  
                    <div className="flex-1 mx-4">
                      <div className="relative">
                        <div className="w-full h-[1px] bg-gray-300"></div>
                        <div className="absolute left-1/2 -translate-x-1/2 -top-4">
                        <i className="fa-solid fa-plane text-[#33a8da]" aria-hidden />
                        </div>
                      </div>
                      <div className="text-center mt-4">
                      <p className="text-xs font-medium text-gray-600">{formatDuration(flight.duration)}</p>
                        <p className="text-[10px] text-gray-400">{flight.stopText}</p>
                      </div>
                    </div>
  
                    <div className="text-right">
                      <p className="text-xl font-bold text-gray-900">{formatTime(flight.arrivalTime)}</p>
                      <p className="text-xs font-bold text-gray-500 uppercase">{flight.arrivalAirport}</p>
                      <p className="text-[10px] text-gray-400">{flight.arrivalCity || ''}</p>
                      <p className="text-[9px] text-gray-400 mt-0.5">{formatFullDate(flight.arrivalTime)}</p>
                    </div>
                  </div>
                </div>
  
                                {/* Return */}
                                {flight.returnFlight && (
                  <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-bold text-gray-400 uppercase">Return</span>
                      <span className="text-xs text-gray-400">
                      <p className="text-xs font-medium text-gray-600">{flight.returnFlight.duration}</p>
                        {flight.returnFlight.stopCount === 0 ? 'Non stop' :
                         flight.returnFlight.stopCount === 1 ? '1 Stop' : `${flight.returnFlight.stopCount} Stops`}
                      </span>
                    </div>
  
                    <div className="flex items-center justify-between">
                      <div className="text-left">
                        <p className="text-xl font-bold text-gray-900">{formatTime(flight.returnFlight.departureTime)}</p>
                        <p className="text-xs font-bold text-gray-500 uppercase">{flight.returnFlight.departureAirport}</p>
                        <p className="text-[10px] text-gray-400">{flight.returnFlight.departureCity || ''}</p>
                        <p className="text-[9px] text-gray-400 mt-0.5">{formatFullDate(flight.returnFlight.departureTime)}</p>
                      </div>
  
                      <div className="flex-1 mx-4">
                        <div className="relative">
                          <div className="w-full h-[1px] bg-gray-300"></div>
                          <div className="absolute left-1/2 -translate-x-1/2 -top-4">
                            <svg className="w-4 h-4 text-[#33a8da] rotate-180" fill="currentColor" viewBox="0 0 24 24">
                              <path d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" />
                            </svg>
                          </div>
                        </div>
                        <div className="text-center mt-4">
                          <p className="text-xs font-medium text-gray-600">{flight.returnFlight.duration}</p>
                          <p className="text-[10px] text-gray-400">
                            {flight.returnFlight.stopCount === 0 ? 'Non stop' :
                             flight.returnFlight.stopCount === 1 ? '1 Stop' : `${flight.returnFlight.stopCount} Stops`}
                          </p>
                        </div>
                      </div>
  
                      <div className="text-right">
                        <p className="text-xl font-bold text-gray-900">{formatTime(flight.returnFlight.arrivalTime)}</p>
                        <p className="text-xs font-bold text-gray-500 uppercase">{flight.returnFlight.arrivalAirport}</p>
                        <p className="text-[10px] text-gray-400">{flight.returnFlight.arrivalCity || ''}</p>
                        <p className="text-[9px] text-gray-400 mt-0.5">{formatFullDate(flight.returnFlight.arrivalTime)}</p>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
  
          {/* Footer */}
          <div className="mt-6 pt-4 border-t border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-4 flex-wrap">
            {baggageText && (
                <div className="flex items-center gap-1">
                 <i className="fa-solid fa-suitcase text-gray-400" aria-hidden />
                  <span className="text-sm text-gray-500">{baggageText}</span>
                </div>
              )}
              {flight.cabin && (
                <div className="flex items-center gap-1">
                 <i className="fa-solid fa-clock text-gray-400" aria-hidden />
                  <span className="text-sm text-gray-500">{flight.cabin}</span>
                </div>
              )}
  
             {/* ✅ Technical Stops Indicator */}
{flight.hasTechnicalStops !== undefined && (
  <div className="flex items-center gap-1">
    {flight.hasTechnicalStops ? (
      <>
        <svg className="w-4 h-4 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <span className="text-sm text-amber-600 font-medium">
          {flight.totalTechnicalStops || flight.technicalStops?.length || 0} technical stop{(flight.totalTechnicalStops || flight.technicalStops?.length || 0) > 1 ? 's' : ''}
        </span>
      </>
    ) : (
      <span className="text-sm text-gray-500">No technical stops</span>
    )}
  </div>
)}
  
              {isRefundable ? (
                <div className="flex items-center gap-1">
                  <i className="fa-solid fa-check text-green-500" aria-hidden />
                  <span className="text-sm text-green-600 font-medium">Refundable</span>
                </div>
              ) : (
                <div className="flex items-center gap-1">
                  <i className="fa-solid fa-ban text-gray-400" aria-hidden />
                  <span className="text-sm text-gray-500">Non Refundable</span>
                </div>
              )}
            </div>
  
            <button
              onClick={(e) => handleViewDetails(flight, e)}
              className="text-[#33a8da] text-sm font-medium hover:underline"
            >
              View Flight Details
            </button>
          </div>
        </div>
      </div>
    );
  };
  const renderHotelCard = (item: ExtendedSearchResult) => {

    console.log('[renderHotelCard]', {
      id: item.id,
      hotelRef: item.hotel,
      hotelKeys: item.hotel ? Object.keys(item.hotel) : null,
      cityName: item.hotel?.cityName,
      amenityLabels: item.hotel?.amenityLabels,
      distanceFromCenter: item.hotel?.distanceFromCenter,
    });
    const hotelId = item.hotel?.hotelId || item.hotelId || item.id;
    const isSaved = savedItems.has(hotelId);
    const hotelName = item.hotel?.name || item.title || 'Hotel';


    const primaryImage =
      (item as any).primaryImageUrl ||
      item.hotel?.primaryImage ||
      item.image ||
      null;

    const offers = item.offers || [];
    const bestOffer = offers[0];
    const offerId =
      item.offerId || item.offer_id || item.hotel?.offerId || (bestOffer?.id ?? null);
    // ── Location ──
    const cityCode           = item.hotel?.cityCode || (item as any).cityCode || '';
    const rawCityName        = item.hotel?.cityName || (item as any).cityName || '';
    const cityName           = resolveCityName(cityCode, rawCityName);
    const neighbourhood      = item.hotel?.neighbourhood || (item as any).neighbourhood || '';
    const latitude           = item.hotel?.latitude  ?? (item as any).latitude;
    const longitude          = item.hotel?.longitude ?? (item as any).longitude;
    const hasCoords = typeof latitude === 'number' && typeof longitude === 'number';

    // Distance: prefer what Amadeus sent, else compute from hotel lat/lng vs city center.
    let distanceFromCenter = item.hotel?.distanceFromCenter ?? (item as any).distanceFromCenter;
    let distanceUnit       = item.hotel?.distanceUnit || (item as any).distanceUnit || 'km';

    if (
      distanceFromCenter == null &&
      typeof latitude === 'number' &&
      typeof longitude === 'number'
    ) {
      const center = getCityCenter(cityCode);
      if (center) {
        const meters = distanceMeters(latitude, longitude, center.lat, center.lng);
        const fmt = formatDistance(meters);
        distanceFromCenter = fmt.value;
        distanceUnit = fmt.unit;
      }
    }

        // Gather amenities from every possible Amadeus field and map to friendly labels
        const amenities = extractAmenities(item).slice(0, 6);

    // ── Room info ──
    const roomCode = bestOffer?.room?.type || '';
    const estimatedCategory = bestOffer?.room?.typeEstimated?.category || '';
    const rawDescription =
      typeof bestOffer?.room?.description === 'string'
        ? bestOffer.room.description
        : bestOffer?.room?.description?.text || '';

    // Parse a human-friendly room name from the Amadeus multi-line description.
    // Line 1 is usually the rate plan ("FLEXIBLE RATE"), line 2 is the room name.
    const rateNamePattern =
      /^(FLEXIBLE|BREAKFAST|BEST|DAILY|15PCT|SIGNATURE|PACKAGE|RATE|2X POINTS|HALF BOARD|ROOM ONLY|ADVANCE SAVER|CORPORATE)/i;
    const descLines = rawDescription
      .split('\n')
      .map((s: string) => s.trim())
      .filter(Boolean);
    const parsedRoomName =
      descLines.find((line: string) => !rateNamePattern.test(line)) || descLines[0] || '';

    const humanizedCategory = estimatedCategory
      ? estimatedCategory
          .toLowerCase()
          .split('_')
          .map((w: string) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(' ')
      : '';

      const roomType =
      (bestOffer as any)?.roomName ||
      parsedRoomName ||
      humanizedCategory ||
      roomCode ||
      'Room';

    // Bed info
    const bedType = bestOffer?.room?.typeEstimated?.bedType;
    const beds = bestOffer?.room?.typeEstimated?.beds;
    const bedLine = bedType
      ? `${beds || 1} ${String(bedType).toLowerCase()} bed${(beds || 1) > 1 ? 's' : ''}`
      : '';

    // Board type
    const boardType = bestOffer?.boardType || '';
    const boardLabel = boardType
      ? String(boardType).replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
      : '';

    // ── Price ──
    const displayPrice = hotelCarPrices[item.id] || 'Price on request';
    const currencySymbol =
      item.currency === 'NGN' ? '₦' :
      item.currency === 'GBP' ? '£' :
      item.currency === 'USD' ? '$' :
      item.currency === 'EUR' ? '€' : '';

    const fees: any[] = bestOffer?.price?.fees || [];
    const taxFee = fees.find((f: any) => f.type === 'TAX');
    const taxAmount = taxFee ? parseFloat(taxFee.amount) || 0 : 0;
    const taxLine = taxAmount > 0
      ? `+ ${currencySymbol}${Math.round(taxAmount).toLocaleString()} taxes`
      : null;

    // ── Refundability ──
    const isRefundable =
      bestOffer?.policies?.refundable?.cancellationRefund === 'REFUNDABLE_UP_TO_DEADLINE' ||
      (bestOffer?.policies?.cancellations?.length > 0);
    const cancellationDeadline = bestOffer?.policies?.cancellations?.[0]?.deadline;

    // ── Availability ──
    const isAvailable = bestOffer?.available !== false;

    // ── Stay context ──
    const nightsCount = item.nights || 1;
    const adultsCount = item.adults || searchParams?.adults || 1;
    const stayLine = `${nightsCount} night${nightsCount > 1 ? 's' : ''}, ${adultsCount} adult${adultsCount > 1 ? 's' : ''}`;

    // ── Navigation ──
    const persistAndNavigate = (e: React.MouseEvent) => {
      e.stopPropagation();
      if (!hotelId) {
        toast.error('Hotel ID not found');
        return;
      }
      const hotelData = {
        id: hotelId,
        hotelId,
        name: hotelName,
        title: hotelName,
        subtitle: cityCode
  ? [cityName || neighbourhood || '', cityCode].filter(Boolean).join(', ')
  : '',
        image: primaryImage,
        primaryImage,
        images: item.hotel?.images || [],
        imageCategories: item.hotel?.imageCategories || {},
        price: displayPrice,
        originalPriceAmount: item.originalPriceAmount,
        originalPriceCurrency: item.originalPriceCurrency,
        offers,
        offerId,
        offer_id: offerId,
        rating: item.rating || 0,
        description: item.description || item.hotel?.description || '',
        address: item.address || item.hotel?.address || '',
        cityCode,
        latitude,
        longitude,
        checkInDate: item.checkInDate || searchParams?.checkInDate,
        checkOutDate: item.checkOutDate || searchParams?.checkOutDate,
        adults: adultsCount,
        currency: item.currency || searchParams?.currency || 'NGN',
        provider: item.provider || 'amadeus',
        hotel: { ...item.hotel, offers, offerId, offer_id: offerId },
        realData: { ...item.realData, offerId },
      };
      sessionStorage.setItem('selectedHotelDetails', JSON.stringify(hotelData));
      if (offerId) sessionStorage.setItem('hotelOfferId', offerId);
      router.push(`/hotels/${encodeURIComponent(hotelId)}`);
    };

    const handleViewDetailsClick = (e: React.MouseEvent) => {
      e.stopPropagation();
      persistAndNavigate(e);
    };

    return (
      <div
        key={item.id}
        className="bg-white rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition overflow-hidden cursor-pointer"
        onClick={persistAndNavigate}
      >
        <div className="flex flex-col md:flex-row">
          {/* ── LEFT: image ── */}
          <div className="w-full md:w-[280px] relative flex-shrink-0 min-h-[220px]">
            <HotelListImage
              hotelId={hotelId}
              hotelName={hotelName}
              initialSrc={primaryImage}
              alt={hotelName}
              className="absolute inset-0 w-full h-full overflow-hidden"
            />
            <button
              onClick={async (e) => {
                e.stopPropagation();
                const isCurrentlySaved = savedItems.has(hotelId);
                const newSet = new Set(savedItems);
                if (isCurrentlySaved) newSet.delete(hotelId);
                else newSet.add(hotelId);
                setSavedItems(newSet);
                try {
                  if (isCurrentlySaved) {
                    const savedId = savedItemIdMapRef.current.get(hotelId);
                    if (savedId) {
                      await api.userApi.removeSavedItem(savedId);
                      savedItemIdMapRef.current.delete(hotelId);
                    }
                  } else {
                    const packedTitle = [hotelName, primaryImage || '', cityName || '', '', hotelId].join('|||');
                    const response: any = await api.userApi.saveItem({
                      productType: 'HOTEL',
                      title: packedTitle,
                      price: item.originalPriceAmount ?? 0,
                      currency: item.originalPriceCurrency || item.currency || 'NGN',
                    });
                    const newSavedId = response?.data?.id || response?.id;
                    if (newSavedId) savedItemIdMapRef.current.set(hotelId, newSavedId);
                  }
                } catch (err) {
                  console.warn('Wishlist sync failed:', err);
                }
              }}
              className={`absolute top-3 right-3 w-9 h-9 rounded-full z-10 flex items-center justify-center transition backdrop-blur-md ${
                isSaved ? 'bg-red-500 text-white' : 'bg-white/70 text-gray-500 hover:bg-white'
              }`}
            >
              <i className={isSaved ? 'fa-solid fa-heart' : 'fa-regular fa-heart'} aria-hidden />
            </button>
          </div>

          {/* ── MIDDLE: hotel info ── */}
          <div className="flex-1 p-5 min-w-0">
            <h3 className="text-lg font-bold text-gray-900 hover:text-[#33a8da] transition leading-snug">
              {hotelName}
            </h3>

            {/* Location + distance + map link */}
            <div className="mt-1.5 flex flex-col text-xs text-gray-500 gap-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="underline cursor-pointer font-medium text-[#0071c2]">
                {[neighbourhood, cityName].filter(Boolean).join(', ') || cityCode || 'Location'}
                </span>
                {distanceFromCenter != null && (
  <span className="text-gray-500">
    · {distanceFromCenter} {distanceUnit} from downtown
  </span>
)}
              </div>
              {hasCoords && (
                <div className="flex items-center gap-2 text-[11px]">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      window.open(
                        `https://www.google.com/maps?q=${latitude},${longitude}`,
                        '_blank',
                      );
                    }}
                    className="text-[#33a8da] underline hover:no-underline font-medium"
                  >
                    Show on map
                  </button>
                </div>
              )}
            </div>

            {/* Amenities — already mapped by backend */}
            {amenities.length > 0 && (
  <div className="flex items-center gap-3 mt-2 text-xs text-gray-600 flex-wrap">
    {amenities.map((a, i) => (
      <span key={i} className="flex items-center gap-1 whitespace-nowrap">
        <i className={`fa-solid fa-${a.icon} text-gray-400`} aria-hidden />
        <span>{a.label}</span>
      </span>
    ))}
  </div>
)}

            {/* Room + bed + board + refundable */}
            <div className="mt-3 pt-3 border-t border-gray-100 space-y-1">
              <p className="text-sm font-semibold text-gray-900">{roomType}</p>
              {bedLine && <p className="text-xs text-gray-500">{bedLine}</p>}
              {boardLabel && <p className="text-xs text-gray-500">{boardLabel}</p>}
              {isRefundable && (
                <p className="text-xs text-green-600 font-medium">
                  ✓ Refundable
                  {cancellationDeadline
                    ? ` until ${new Date(cancellationDeadline).toLocaleDateString()}`
                    : ''}
                </p>
              )}
              {!isRefundable && (
                <p className="text-xs text-gray-500">Non-refundable</p>
              )}
              {!isAvailable && (
                <p className="text-xs text-red-600 font-medium">Sold out</p>
              )}
            </div>
          </div>

          {/* ── RIGHT: price + CTA ── */}
          <div className="w-full md:w-[200px] flex-shrink-0 p-5 flex flex-col justify-between md:border-l border-gray-100">
            <div className="text-xs text-gray-500 text-right mb-2">{stayLine}</div>

            <div className="text-right">
              <p className="text-2xl font-bold text-gray-900">{displayPrice}</p>
              {taxLine && (
                <p className="text-[10px] text-gray-500 mt-0.5">{taxLine}</p>
              )}
            </div>

            <button
              onClick={handleViewDetailsClick}
              className="mt-4 w-full bg-[#33a8da] hover:bg-[#2c98c7] text-white font-bold px-4 py-2.5 rounded-xl text-sm transition flex items-center justify-center gap-1 shadow-sm hover:shadow-md"
            >
              See availability
              <i className="fa-solid fa-chevron-right" aria-hidden />
            </button>
          </div>
        </div>
      </div>
    );
  };
  
  const renderCarCard = (item: ExtendedSearchResult) => {
    const start = item.start;
    const end = item.end;
    const vehicle = item.vehicle || {};
    const serviceProvider = item.serviceProvider || item.partnerInfo?.serviceProvider || {};
    const duration = formatDuration(item.duration);
    const isLongDistance = (() => {
      if (!item.distance) return false;
      return item.distance.unit === 'MI';
    })();
    const baggageCount = vehicle.baggages?.reduce((total: number, bag: any) =>
      total + (bag.count || 0), 0) || 0;
    const seats = vehicle.seats?.[0]?.count || 0;
    const carImageUrl = vehicle.imageURL || item.image || serviceProvider.logoUrl;
    const displayPrice = hotelCarPrices[item.id] || 'Price on request';
  
    if (!start?.locationCode || !end?.locationCode) {
      return null;
    }
  
    // ✅ Calculate price as number with fallback
    const priceAmount = typeof item.totalAmount === 'number' ? item.totalAmount :
                        typeof item.originalPriceAmount === 'number' ? item.originalPriceAmount :
                        typeof item.final_amount === 'string' ? parseFloat(item.final_amount) :
                        typeof item.final_price === 'string' ? parseFloat(item.final_price) :
                        typeof item.final_price === 'number' ? item.final_price :
                        typeof item.quotation?.monetaryAmount === 'string' ? parseFloat(item.quotation.monetaryAmount) :
                        typeof item.price === 'number' ? item.price :
                        0;
  
    const currencyCode = item.originalPriceCurrency || item.currency || 'NGN';
  
    // ✅ Calculate FULL price breakdown with markup, service fee, and taxes
    const markupPercentage = 10;  // 10% markup
    const serviceFeePercentage = 5; // 5% service fee
    const taxPercentage = 15; // 15% taxes
    
    const basePrice = priceAmount / (1 + (markupPercentage / 100) + (serviceFeePercentage / 100) + (taxPercentage / 100));
    const markupAmount = basePrice * (markupPercentage / 100);
    const serviceFee = basePrice * (serviceFeePercentage / 100);
    const taxes = basePrice * (taxPercentage / 100);
    const totalAmount = basePrice + markupAmount + serviceFee + taxes;
  
    console.log('🚗 Car rental price breakdown:', {
      originalPrice: priceAmount,
      basePrice,
      markupAmount,
      markupPercentage,
      serviceFee,
      serviceFeePercentage,
      taxes,
      taxPercentage,
      totalAmount,
      currencyCode,
    });
  
    // ✅ Build the complete car data object with ALL fields for booking
    const carDataForBooking: ExtendedSearchResult = {
      ...item,
      type: 'car-rentals' as 'car-rentals',
      provider: 'AMADEUS',
      // ✅ Vehicle details
      vehicle: {
        code: vehicle.code || '',
        category: vehicle.category || '',
        description: vehicle.description || '',
        imageURL: vehicle.imageURL || '',
        baggages: vehicle.baggages || [],
        seats: vehicle.seats || [],
      },
      // ✅ Provider details
      serviceProvider: {
        code: serviceProvider.code || '',
        name: serviceProvider.name || '',
        logoUrl: serviceProvider.logoUrl || '',
        termsUrl: serviceProvider.termsUrl || '',
      },
      // ✅ Trip details
      start: {
        locationCode: start.locationCode || '',
        dateTime: start.dateTime || '',
        address: start.address || {},
      },
      end: {
        locationCode: end.locationCode || '',
        dateTime: end.dateTime || '',
        address: end.address || {},
      },
      // ✅ Cancellation rules
      cancellationRules: item.cancellationRules || [],
      // ✅ Distance - properly typed
      distance: item.distance ? { 
        value: item.distance.value || 0, 
        unit: item.distance.unit || 'KM' 
      } : undefined,
      // ✅ Payment methods
      methodsOfPaymentAccepted: item.methodsOfPaymentAccepted || [],
      supportedPaymentInstruments: item.supportedPaymentInstruments || [],
      // ✅ Extra services
      extraServices: item.extraServices || [],
      // ✅ ✅ ✅ CRITICAL FIX: Full price breakdown with all components
      basePrice: basePrice,
      markupAmount: markupAmount,
      markupPercentage: markupPercentage,
      serviceFee: serviceFee,
      serviceFeePercentage: serviceFeePercentage,
      taxes: taxes.toString(),
      taxPercentage: taxPercentage,
      totalAmount: totalAmount,
      currency: currencyCode,
      originalPriceAmount: totalAmount,
      originalPriceCurrency: currencyCode,
      final_amount: totalAmount.toString(),
      final_price: totalAmount.toString(),
      priceBreakdown: {
        basePrice: basePrice,
        markupAmount: markupAmount,
        markupPercentage: markupPercentage,
        serviceFee: serviceFee,
        serviceFeePercentage: serviceFeePercentage,
        taxes: taxes,
        taxPercentage: taxPercentage,
        totalAmount: totalAmount,
        currency: currencyCode,
        breakdown: `Base: ${basePrice.toFixed(2)} + Markup: ${markupAmount.toFixed(2)} + Service: ${serviceFee.toFixed(2)} + Taxes: ${taxes.toFixed(2)} = ${totalAmount.toFixed(2)}`,
      },
      // ✅ Offer ID
      offerId: item.offerId || item.id,
      offer_id: item.offerId || item.id,
      // ✅ Duration
      duration: item.duration,
      // ✅ Real data for booking
      realData: {
        ...item.realData,
        offerId: item.offerId || item.id,
        pickupLocation: start.locationCode,
        dropoffLocation: end.locationCode,
        pickupDateTime: start.dateTime,
        dropoffDateTime: end.dateTime,
        vehicleType: vehicle.description,
        vehicleCategory: vehicle.category,
        seats: seats,
        baggage: baggageCount,
        price: totalAmount,
        currency: currencyCode,
        finalPrice: totalAmount,
      },
      // ✅ Car rental specific fields (matches SearchResult interface)
      pickupLocation: start.locationCode,
      dropoffLocation: end.locationCode,
      pickupDateTime: start.dateTime,
      dropoffDateTime: end.dateTime,
      vehicleCode: vehicle.code,
      vehicleCategory: vehicle.category,
      seats: seats,
      // ✅ Ensure these are numbers
      rawPrice: totalAmount,
      displayPrice: '',
    };
  
    // ✅ Debug log
    console.log('🚗 Car data for booking:', {
      id: carDataForBooking.id,
      type: carDataForBooking.type,
      totalAmount: carDataForBooking.totalAmount,
      basePrice: carDataForBooking.basePrice,
      markupAmount: carDataForBooking.markupAmount,
      serviceFee: carDataForBooking.serviceFee,
      taxes: carDataForBooking.taxes,
      priceBreakdown: carDataForBooking.priceBreakdown,
      hasVehicle: !!carDataForBooking.vehicle,
      vehicleDescription: carDataForBooking.vehicle?.description,
      hasServiceProvider: !!carDataForBooking.serviceProvider,
      serviceProviderName: carDataForBooking.serviceProvider?.name,
      hasStart: !!carDataForBooking.start,
      hasEnd: !!carDataForBooking.end,
      hasCancellationRules: carDataForBooking.cancellationRules?.length > 0,
      currency: carDataForBooking.currency,
    });
  
    return (
      <div key={item.id} className="bg-white rounded-[24px] shadow-sm border border-gray-100 hover:shadow-md transition overflow-hidden group animate-in fade-in slide-in-from-bottom-2">
        <div className="flex flex-col md:flex-row">
          {/* Vehicle Image Section */}
          <div className="w-full md:w-[320px] h-56 bg-white flex items-center justify-center p-8 relative">
            {carImageUrl ? (
              <img
                src={carImageUrl}
                className="max-w-full max-h-full object-contain group-hover:scale-105 transition duration-300"
                alt={vehicle.description || item.title || 'Car'}
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = 'none';
                }}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <span className="text-gray-400 text-xs">No image</span>
              </div>
            )}
  
            {serviceProvider.logoUrl && serviceProvider.logoUrl !== carImageUrl && (
              <div className="absolute top-4 left-4 bg-white rounded-lg p-2 shadow-md">
                <img
                  src={serviceProvider.logoUrl}
                  alt={serviceProvider.name}
                  className="w-8 h-8 object-contain"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none';
                  }}
                />
              </div>
            )}
  
            <div className="absolute top-4 right-4 bg-[#33a8da]/90 backdrop-blur-sm text-white text-[9px] font-black px-3 py-1.5 rounded-full uppercase tracking-wider">
              {vehicle.code || vehicle.category || 'CAR'}
            </div>
          </div>
  
          {/* Vehicle Details Section */}
          <div className="flex-1 p-8">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-xl font-black text-gray-900 group-hover:text-[#33a8da] transition">
                  {vehicle.description || item.title || 'Vehicle'}
                </h3>
                <p className="text-[11px] font-bold text-gray-400 uppercase mt-1">
                  {serviceProvider.name || item.provider} • {vehicle.category || 'Standard'}
                </p>
              </div>
            </div>
  
            {/* Vehicle Specs */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              {seats > 0 && (
                <div className="flex items-center gap-2">
                  <i className="fa-solid fa-user-group text-gray-400" aria-hidden />
                  <span className="text-[10px] font-bold text-gray-600 uppercase">
                    {seats} Seats
                  </span>
                </div>
              )}
  
              {baggageCount > 0 && (
                <div className="flex items-center gap-2">
                  <i className="fa-solid fa-suitcase-rolling text-gray-400" aria-hidden />
                  <span className="text-[10px] font-bold text-gray-600 uppercase">
                    {baggageCount} Bags
                  </span>
                </div>
              )}
  
              {duration && (
                <div className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" strokeWidth={1.5} />
                  </svg>
                  <span className="text-[10px] font-bold text-gray-600 uppercase">
                    {duration}
                  </span>
                </div>
              )}
  
              {vehicle.category && (
                <div className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" strokeWidth={1.5} />
                  </svg>
                  <span className="text-[10px] font-bold text-gray-600 uppercase">
                    {vehicle.category === 'ST' ? 'Standard' : 
                     vehicle.category === 'BU' ? 'Business' : 
                     vehicle.category === 'FC' ? 'First Class' : vehicle.category}
                  </span>
                </div>
              )}
            </div>
  
            {/* Pickup/Dropoff Details */}
            <div className="bg-gray-50 rounded-xl p-4 mb-6">
              <div className="flex items-center justify-between text-[10px]">
                <div>
                  <p className="text-gray-500 font-bold uppercase">Pick-up</p>
                  <p className="font-bold text-gray-900 mt-1">
                    {start.locationCode}
                  </p>
                  {start.dateTime && (
                    <p className="text-gray-500 text-[9px] mt-0.5">
                      {new Date(start.dateTime).toLocaleDateString()} {new Date(start.dateTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  )}
                </div>
                <div className="text-[#33a8da]">
                <i className="fa-solid fa-arrow-right text-[#33a8da]" aria-hidden />
                </div>
                <div>
                  <p className="text-gray-500 font-bold uppercase">Drop-off</p>
                  <p className="font-bold text-gray-900 mt-1">
                    {end.locationCode}
                  </p>
                  {end.dateTime && (
                    <p className="text-gray-500 text-[9px] mt-0.5">
                      {new Date(end.dateTime).toLocaleDateString()} {new Date(end.dateTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  )}
                </div>
              </div>
  
              {/* Distance */}
              {item.distance && (
                <div className="mt-3 pt-3 border-t border-gray-200 flex justify-between">
                  <span className="text-[9px] text-gray-500 font-bold uppercase">Distance</span>
                  <span className="text-[9px] font-bold text-gray-900">
                    {item.distance.value} {item.distance.unit}
                  </span>
                </div>
              )}
            </div>
  
            {/* Cancellation Policy Preview */}
            {item.cancellationRules && item.cancellationRules.length > 0 && (
              <div className="mb-4">
                <div className="flex items-center gap-2">
                <i className="fa-solid fa-check text-green-500" aria-hidden />
                  <span className="text-[9px] font-bold text-gray-600">
                    {item.cancellationRules.some((r: any) => r.feeValue === '0' || r.feeValue === '0%') 
                      ? 'Free cancellation available' 
                      : 'Cancellation fees may apply'}
                  </span>
                </div>
              </div>
            )}
  
            {/* Book Button with Full Car Data */}
            <div className="flex items-end justify-between pt-4 border-t border-gray-100">
              <div>
                <p className="text-2xl font-black text-[#33a8da]">
                  {displayPrice}
                </p>
                {isLoadingRates && (
                  <p className="text-[9px] text-gray-400 mt-1">Converting...</p>
                )}
                <p className="text-[9px] font-bold text-gray-400 mt-1">
                  {isLongDistance ? 'Total for transfer' : 'Total for duration'}
                </p>
              </div>
              <button
                onClick={() => {
                  console.log('🚗 Book Now clicked, passing car data:', carDataForBooking);
                  onSelect?.(carDataForBooking);
                }}
                className="bg-[#33a8da] text-white font-black px-8 py-3 rounded-xl transition hover:bg-[#2c98c7] uppercase text-[11px] shadow-lg hover:shadow-xl"
              >
                {isLongDistance ? 'Book Transfer' : 'Rent Now'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderRightSidebarAds = () => (
    <div className="w-full lg:w-[260px] shrink-0 space-y-4">
      {advertisements.map((ad) => (
        <div
          key={ad.id}
          className={`bg-gradient-to-br ${ad.bgColor} rounded-2xl overflow-hidden shadow-md hover:shadow-lg transition-all duration-300 cursor-pointer group ${ad.isTall ? 'h-auto' : ''}`}
          onClick={() => handleAdClick(ad)}
        >
          {ad.isTall ? (
            <div className="relative">
              <div className="relative h-48 overflow-hidden">
                <img
                  src={ad.imageUrl}
                  alt={ad.title}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none';
                  }}
                />
                <div className="absolute inset-0 bg-black/30 group-hover:bg-black/40 transition-all duration-300"></div>
              </div>
              <div className="p-5 text-white text-center">
                <div className="mb-2">
                  <span className="text-xs font-semibold bg-white/20 backdrop-blur-sm px-2 py-1 rounded-full">
                    {ad.brand}
                  </span>
                </div>
                <h3 className="text-2xl font-bold mb-2">{ad.title}</h3>
                <p className="text-sm mb-3">{ad.description}</p>
                <p className="text-xs mb-4 opacity-80">{ad.subText}</p>
                <button className="bg-white text-gray-900 font-bold px-6 py-2 rounded-lg text-sm hover:bg-gray-100 transition w-full">
                  {ad.buttonText}
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="relative h-32 overflow-hidden">
                <img
                  src={ad.imageUrl}
                  alt={ad.title}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none';
                  }}
                />
                <div className="absolute inset-0 bg-black/40 group-hover:bg-black/50 transition-all duration-300"></div>
                <div className="absolute bottom-2 left-2 right-2">
                  <span className="text-white text-[10px] font-semibold bg-white/20 backdrop-blur-sm px-1.5 py-0.5 rounded-full">
                    Special Offer
                  </span>
                </div>
              </div>
              <div className="p-3 text-white">
                <h4 className="font-bold text-sm mb-1">{ad.title}</h4>
                <p className="text-[11px] opacity-90 mb-2">{ad.description}</p>
                <button className="bg-white text-gray-900 font-semibold px-3 py-1.5 rounded-lg text-[11px] hover:bg-gray-100 transition w-full">
                  {ad.buttonText} →
                </button>
              </div>
            </>
          )}
        </div>
      ))}

      <div className="bg-gradient-to-br from-[#33a8da] to-[#2c98c7] rounded-2xl p-4 text-white text-center shadow-md">
      <i className="fa-solid fa-headset text-4xl mx-auto mb-2 opacity-80 block" aria-hidden />
        <h4 className="font-bold text-base mb-1">Need Help?</h4>
        <p className="text-xs mb-2">24/7 Customer Support</p>
        <p className="text-lg font-bold">+44 1582 340807</p>
        <p className="text-[10px] mt-1 opacity-75">Call us for exclusive deals</p>
      </div>
    </div>
  );


  const renderFlightFilters = () => {
    const getCheapestPriceDisplay = (stopCategory: string) => {
      const stats = outboundStopStats[stopCategory as keyof typeof outboundStopStats];
      if (stats.cheapestFlight && stats.cheapestFlight.id) {
        const price = flightPrices[stats.cheapestFlight.id];
        return price || '--';
      }
      return '--';
    };

    const getReturnCheapestPriceDisplay = (stopCategory: string) => {
      const stats = returnStopStats[stopCategory as keyof typeof returnStopStats];
      if (stats.cheapestFlight && stats.cheapestFlight.id) {
        const price = flightPrices[stats.cheapestFlight.id];
        return price || '--';
      }
      return '--';
    };

    return (
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200 sticky top-24">
        {/* Currency Info */}
        <div className="mb-6 pb-4 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-500">Your Currency</span>
            <span className="text-sm font-bold text-[#33a8da]">{currency.code} ({currency.symbol})</span>
          </div>
          {isLoadingRates && (
            <div className="mt-2 flex items-center gap-2">
              <div className="w-3 h-3 border-2 border-gray-300 border-t-[#33a8da] rounded-full animate-spin"></div>
              <span className="text-[10px] text-gray-400">Updating rates...</span>
            </div>
          )}
        </div>



{/* Airlines Section */}
<div className="mb-8">
  <h3 className="font-bold text-gray-900 mb-4 text-base">Airlines</h3>

  <div className="relative">
    {/* Custom scrollbar track — visible, controlled, and out of reach of the numbers */}
    <div className="absolute top-0 bottom-0 right-0 w-1 bg-gray-200 rounded-full pointer-events-none" />

    {/* Scroll container: native scrollbar hidden via .airline-scroll in globals.css */}
    <div className="airline-scroll space-y-3 max-h-[300px] overflow-y-auto pr-4">
      {airlineList.map(airline => (
        <label
          key={airline.name}
          className="flex items-center gap-3 cursor-pointer group"
        >
          <input
            type="checkbox"
            checked={selectedAirlineFilters.has(airline.name)}
            onChange={() => toggleAirlineFilter(airline.name)}
            className="rounded border-gray-300 text-[#33a8da] focus:ring-[#33a8da] shrink-0"
          />
          <span className="text-sm text-gray-700 group-hover:text-gray-900 flex-1 truncate">
            {airline.name}
          </span>
          <span className="text-xs text-gray-400 shrink-0 w-6 text-right">
            {airline.count}
          </span>
        </label>
      ))}
    </div>
  </div>
</div>        
        <div className="mb-8">
          <h3 className="font-bold text-gray-900 mb-4 text-base">Onward Journey</h3>

          <div className="mb-6">
            <h4 className="font-medium text-gray-700 mb-3 text-sm">Stops from {origin}</h4>
            <div className="space-y-3">
              <label className="flex items-center justify-between cursor-pointer">
                <div className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="stopFilter"
                    checked={selectedStopFilter === 'Non stop'}
                    onChange={() => setSelectedStopFilter('Non stop')}
                    className="rounded-full border-gray-300 text-[#33a8da] focus:ring-[#33a8da]"
                  />
                  <span className="text-sm text-gray-700">Non stop ({outboundStopStats['Non stop'].count})</span>
                </div>
                <span className="text-sm font-semibold text-gray-900">
                  {getCheapestPriceDisplay('Non stop')}
                </span>
              </label>
              <label className="flex items-center justify-between cursor-pointer">
                <div className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="stopFilter"
                    checked={selectedStopFilter === '1 Stop'}
                    onChange={() => setSelectedStopFilter('1 Stop')}
                    className="rounded-full border-gray-300 text-[#33a8da] focus:ring-[#33a8da]"
                  />
                  <span className="text-sm text-gray-700">1 Stop ({outboundStopStats['1 Stop'].count})</span>
                </div>
                <span className="text-sm font-semibold text-gray-900">
                  {getCheapestPriceDisplay('1 Stop')}
                </span>
              </label>
              <label className="flex items-center justify-between cursor-pointer">
                <div className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="stopFilter"
                    checked={selectedStopFilter === '1+ Stops'}
                    onChange={() => setSelectedStopFilter('1+ Stops')}
                    className="rounded-full border-gray-300 text-[#33a8da] focus:ring-[#33a8da]"
                  />
                  <span className="text-sm text-gray-700">1+ Stops ({outboundStopStats['1+ Stops'].count})</span>
                </div>
                <span className="text-sm font-semibold text-gray-900">
                  {getCheapestPriceDisplay('1+ Stops')}
                </span>
              </label>
            </div>
          </div>

          <div className="mb-6">
            <p className="text-xs text-gray-400 uppercase tracking-wider mb-3">Departure From {origin}</p>
            <div className="space-y-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="outboundDepartureTimeFilter"
                  checked={selectedOutboundDepartureTimeFilter === 'morning'}
                  onChange={() => setSelectedOutboundDepartureTimeFilter('morning')}
                  className="rounded-full border-gray-300 text-[#33a8da] focus:ring-[#33a8da]"
                />
                <span className="text-sm text-gray-700">Morning (12:00AM - 11:59AM) ({outboundDepartureTimeCounts.morning})</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="outboundDepartureTimeFilter"
                  checked={selectedOutboundDepartureTimeFilter === 'afternoon'}
                  onChange={() => setSelectedOutboundDepartureTimeFilter('afternoon')}
                  className="rounded-full border-gray-300 text-[#33a8da] focus:ring-[#33a8da]"
                />
                <span className="text-sm text-gray-700">Afternoon (12:00PM - 5:59PM) ({outboundDepartureTimeCounts.afternoon})</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="outboundDepartureTimeFilter"
                  checked={selectedOutboundDepartureTimeFilter === 'evening'}
                  onChange={() => setSelectedOutboundDepartureTimeFilter('evening')}
                  className="rounded-full border-gray-300 text-[#33a8da] focus:ring-[#33a8da]"
                />
                <span className="text-sm text-gray-700">Evening (6:00PM - 11:59PM) ({outboundDepartureTimeCounts.evening})</span>
              </label>
            </div>
          </div>

          <div className="mb-6">
            <p className="text-xs text-gray-400 uppercase tracking-wider mb-3">Arrival at {destination}</p>
            <div className="space-y-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="outboundArrivalTimeFilter"
                  checked={selectedOutboundArrivalTimeFilter === 'morning'}
                  onChange={() => setSelectedOutboundArrivalTimeFilter('morning')}
                  className="rounded-full border-gray-300 text-[#33a8da] focus:ring-[#33a8da]"
                />
                <span className="text-sm text-gray-700">Morning (12:00AM - 11:59AM) ({outboundArrivalTimeCounts.morning})</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="outboundArrivalTimeFilter"
                  checked={selectedOutboundArrivalTimeFilter === 'afternoon'}
                  onChange={() => setSelectedOutboundArrivalTimeFilter('afternoon')}
                  className="rounded-full border-gray-300 text-[#33a8da] focus:ring-[#33a8da]"
                />
                <span className="text-sm text-gray-700">Afternoon (12:00PM - 5:59PM) ({outboundArrivalTimeCounts.afternoon})</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="outboundArrivalTimeFilter"
                  checked={selectedOutboundArrivalTimeFilter === 'evening'}
                  onChange={() => setSelectedOutboundArrivalTimeFilter('evening')}
                  className="rounded-full border-gray-300 text-[#33a8da] focus:ring-[#33a8da]"
                />
                <span className="text-sm text-gray-700">Evening (6:00PM - 11:59PM) ({outboundArrivalTimeCounts.evening})</span>
              </label>
            </div>
          </div>
        </div>

  
        {processedFlights.some(flight => flight.isRoundTrip) && (
          <div className="pt-6 border-t border-gray-100">
            <h3 className="font-bold text-gray-900 mb-4 text-base">Return Journey</h3>

            <div className="mb-6">
              <h4 className="font-medium text-gray-700 mb-3 text-sm">Stops from {destination}</h4>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">Non stop ({returnStopStats['Non stop'].count})</span>
                  <span className="text-sm font-semibold text-gray-900">
                    {getReturnCheapestPriceDisplay('Non stop')}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">1 Stop ({returnStopStats['1 Stop'].count})</span>
                  <span className="text-sm font-semibold text-gray-900">
                    {getReturnCheapestPriceDisplay('1 Stop')}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">1+ Stops ({returnStopStats['1+ Stops'].count})</span>
                  <span className="text-sm font-semibold text-gray-900">
                    {getReturnCheapestPriceDisplay('1+ Stops')}
                  </span>
                </div>
              </div>
            </div>

            <div className="mb-6">
              <p className="text-xs text-gray-400 uppercase tracking-wider mb-3">Departure From {destination}</p>
              <div className="space-y-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="returnDepartureTimeFilter"
                    checked={selectedReturnDepartureTimeFilter === 'morning'}
                    onChange={() => setSelectedReturnDepartureTimeFilter('morning')}
                    className="rounded-full border-gray-300 text-[#33a8da] focus:ring-[#33a8da]"
                  />
                  <span className="text-sm text-gray-700">Morning (12:00AM - 11:59AM) ({returnDepartureTimeCounts.morning})</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="returnDepartureTimeFilter"
                    checked={selectedReturnDepartureTimeFilter === 'afternoon'}
                    onChange={() => setSelectedReturnDepartureTimeFilter('afternoon')}
                    className="rounded-full border-gray-300 text-[#33a8da] focus:ring-[#33a8da]"
                  />
                  <span className="text-sm text-gray-700">Afternoon (12:00PM - 5:59PM) ({returnDepartureTimeCounts.afternoon})</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="returnDepartureTimeFilter"
                    checked={selectedReturnDepartureTimeFilter === 'evening'}
                    onChange={() => setSelectedReturnDepartureTimeFilter('evening')}
                    className="rounded-full border-gray-300 text-[#33a8da] focus:ring-[#33a8da]"
                  />
                  <span className="text-sm text-gray-700">Evening (6:00PM - 11:59PM) ({returnDepartureTimeCounts.evening})</span>
                </label>
              </div>
            </div>

            <div className="mb-6">
              <p className="text-xs text-gray-400 uppercase tracking-wider mb-3">Arrival at {origin}</p>
              <div className="space-y-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="returnArrivalTimeFilter"
                    checked={selectedReturnArrivalTimeFilter === 'morning'}
                    onChange={() => setSelectedReturnArrivalTimeFilter('morning')}
                    className="rounded-full border-gray-300 text-[#33a8da] focus:ring-[#33a8da]"
                  />
                  <span className="text-sm text-gray-700">Morning (12:00AM - 11:59AM) ({returnArrivalTimeCounts.morning})</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="returnArrivalTimeFilter"
                    checked={selectedReturnArrivalTimeFilter === 'afternoon'}
                    onChange={() => setSelectedReturnArrivalTimeFilter('afternoon')}
                    className="rounded-full border-gray-300 text-[#33a8da] focus:ring-[#33a8da]"
                  />
                  <span className="text-sm text-gray-700">Afternoon (12:00PM - 5:59PM) ({returnArrivalTimeCounts.afternoon})</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="returnArrivalTimeFilter"
                    checked={selectedReturnArrivalTimeFilter === 'evening'}
                    onChange={() => setSelectedReturnArrivalTimeFilter('evening')}
                    className="rounded-full border-gray-300 text-[#33a8da] focus:ring-[#33a8da]"
                  />
                  <span className="text-sm text-gray-700">Evening (6:00PM - 11:59PM) ({returnArrivalTimeCounts.evening})</span>
                </label>
              </div>
            </div>
          </div>
        )}

    
        {(selectedAirlineFilters.size > 0 || selectedStopFilter !== 'all' ||
          selectedOutboundDepartureTimeFilter !== 'all' || selectedOutboundArrivalTimeFilter !== 'all' ||
          selectedReturnDepartureTimeFilter !== 'all' || selectedReturnArrivalTimeFilter !== 'all') && (
          <button
            onClick={() => {
              setSelectedAirlineFilters(new Set());
              setSelectedStopFilter('all');
              setSelectedOutboundDepartureTimeFilter('all');
              setSelectedOutboundArrivalTimeFilter('all');
              setSelectedReturnDepartureTimeFilter('all');
              setSelectedReturnArrivalTimeFilter('all');
            }}
            className="mt-8 w-full text-center text-sm text-[#33a8da] font-medium hover:underline"
          >
            Clear all filters
          </button>
        )}
      </div>
    );
  };

  const renderHotelCarFilters = () => (
    <div className="bg-white rounded-[24px] p-8 shadow-sm border border-gray-100 sticky top-24">
      <div className="flex justify-between items-center mb-8">
        <h4 className="text-[11px] font-black text-gray-900 uppercase tracking-widest">Filters</h4>
        <button
          onClick={clearAllFilters}
          className="text-[9px] font-black text-[#33a8da] uppercase tracking-widest hover:underline"
        >
          Clear all
        </button>
      </div>


      {renderFilterSection("Price Range", (
        <>
          <input
            type="range"
            min="0"
            max="2000000"
            step="50000"
            value={priceRange}
            onChange={(e) => setPriceRange(parseInt(e.target.value))}
            className="w-full h-1 bg-gray-100 rounded-full appearance-none accent-[#33a8da] cursor-pointer"
          />
          <div className="flex justify-between mt-4">
            <span className="text-[10px] font-bold text-gray-400">{currency.symbol}0</span>
            <span className="text-[10px] font-black text-[#33a8da] uppercase">{currency.symbol}{priceRange.toLocaleString()}</span>
          </div>
        </>
      ))}


{searchType === "hotels" && (
  <>
    {/* Price Range */}
    {renderFilterSection("Price Range", (
      <>
        <input
          type="range"
          min={hotelFilterOptions?.price.min ?? 0}
          max={hotelFilterOptions?.price.max ?? 2000000}
          step="50000"
          value={priceRange}
          onChange={(e) => setPriceRange(parseInt(e.target.value))}
          className="w-full h-1 bg-gray-100 rounded-full appearance-none accent-[#33a8da] cursor-pointer"
        />
        <div className="flex justify-between mt-4">
          <span className="text-[10px] font-bold text-gray-400">
            {currency.symbol}{(hotelFilterOptions?.price.min ?? 0).toLocaleString()}
          </span>
          <span className="text-[10px] font-black text-[#33a8da] uppercase">
            {currency.symbol}{priceRange.toLocaleString()}
          </span>
        </div>
      </>
    ))}

    {/* Popular filters */}
    {hotelFilterOptions?.popular && hotelFilterOptions.popular.length > 0 &&
      renderFilterSection("Popular filters", (
        <>
          {hotelFilterOptions.popular.map((p) => (
            <div key={p.label} className="flex items-center justify-between">
              {renderCheckbox(
                `${p.label} (${p.count})`,
                popularFilter.includes(p.label),
                () => toggleFilter(setPopularFilter, popularFilter, p.label)
              )}
            </div>
          ))}
        </>
      ))
    }

    

    {/* Star Rating */}
    {hotelFilterOptions?.starRatings && hotelFilterOptions.starRatings.length > 0 &&
      renderFilterSection("Star Rating", (
        <>
          {hotelFilterOptions.starRatings.map((s) =>
            renderCheckbox(
              '★'.repeat(s),
              starRatings.includes(s),
              () => toggleFilter(setStarRatings, starRatings, s)
            )
          )}
        </>
      ))
    }

    {/* Guest Rating */}
    {hotelFilterOptions?.guestRatings && hotelFilterOptions.guestRatings.length > 0 &&
      renderFilterSection("Guest Rating", (
        <>
          {hotelFilterOptions.guestRatings.map((g) => (
            <label key={g.value} className="flex items-center gap-3 cursor-pointer">
              <div
                onClick={() => setGuestRatingFilter(g.value)}
                className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                  guestRatingFilter === g.value ? 'border-[#33a8da]' : 'border-gray-200'
                }`}
              >
                {guestRatingFilter === g.value && (
                  <div className="w-2.5 h-2.5 rounded-full bg-[#33a8da]" />
                )}
              </div>
              <span className="text-xs font-bold text-gray-700">{g.label}</span>
            </label>
          ))}
        </>
      ))
    }

    {/* Meals */}
    {hotelFilterOptions?.meals && hotelFilterOptions.meals.length > 0 &&
      renderFilterSection("Meals", (
        <>
          {hotelFilterOptions.meals.map((m) =>
            renderCheckbox(
              m,
              mealFilter.includes(m),
              () => toggleFilter(setMealFilter, mealFilter, m)
            )
          )}
        </>
      ))
    }

    {/* Bed type */}
    {hotelFilterOptions?.bedTypes && hotelFilterOptions.bedTypes.length > 0 &&
      renderFilterSection("Bed Type", (
        <>
          {hotelFilterOptions.bedTypes.map((b) =>
            renderCheckbox(
              b,
              bedTypeFilter.includes(b),
              () => toggleFilter(setBedTypeFilter, bedTypeFilter, b)
            )
          )}
        </>
      ))
    }

    {/* Room features */}
    {hotelFilterOptions?.roomFeatures && hotelFilterOptions.roomFeatures.length > 0 &&
      renderFilterSection("Room Features", (
        <>
          {hotelFilterOptions.roomFeatures.map((rf) =>
            renderCheckbox(
              rf,
              roomFeatureFilter.includes(rf),
              () => toggleFilter(setRoomFeatureFilter, roomFeatureFilter, rf)
            )
          )}
        </>
      ))
    }

    {/* Property facilities */}
    {hotelFilterOptions?.propertyFacilities && hotelFilterOptions.propertyFacilities.length > 0 &&
      renderFilterSection("Property Facilities", (
        <>
          {hotelFilterOptions.propertyFacilities.map((a) =>
            renderCheckbox(
              `${a.label} (${a.count})`,
              propertyFacilityFilter.includes(a.label),
              () => toggleFilter(setPropertyFacilityFilter, propertyFacilityFilter, a.label)
            )
          )}
        </>
      ))
    }

    {/* Room facilities */}
    {hotelFilterOptions?.roomFacilities && hotelFilterOptions.roomFacilities.length > 0 &&
      renderFilterSection("Room Facilities", (
        <>
          {hotelFilterOptions.roomFacilities.map((a) =>
            renderCheckbox(
              `${a.label} (${a.count})`,
              roomFacilityFilter.includes(a.label),
              () => toggleFilter(setRoomFacilityFilter, roomFacilityFilter, a.label)
            )
          )}
        </>
      ))
    }

    {/* Booking Policy */}
    {hotelFilterOptions?.hasFreeCancel &&
      renderFilterSection("Booking Policy", (
        <>
          {renderCheckbox(
            'Free cancellation',
            freeCancelFilter,
            () => setFreeCancelFilter(!freeCancelFilter)
          )}
        </>
      ))
    }

   

  

    {/* Reviews */}
    {hotelFilterOptions?.reviewBuckets && hotelFilterOptions.reviewBuckets.length > 0 &&
      renderFilterSection("Reviews", (
        <>
          {hotelFilterOptions.reviewBuckets.map((r) =>
            renderCheckbox(
              r,
              reviewCountFilter.includes(r),
              () => toggleFilter(setReviewCountFilter, reviewCountFilter, r)
            )
          )}
        </>
      ))
    }

    {/* Accessibility */}
    {hotelFilterOptions?.accessibility && hotelFilterOptions.accessibility.length > 0 &&
      renderFilterSection("Accessibility", (
        <>
          {hotelFilterOptions.accessibility.map((a) =>
            renderCheckbox(
              `${a.label} (${a.count})`,
              accessibilityFilter.includes(a.label),
              () => toggleFilter(setAccessibilityFilter, accessibilityFilter, a.label)
            )
          )}
        </>
      ))
    }
  </>
)}

      {searchType === "car-rentals" && (
        <>
          {renderFilterSection("Vehicle Type", (
            <>
              {uniqueCarTypes.map(type =>
                renderCheckbox(type, carTypeFilter.includes(type), () => toggleFilter(setCarTypeFilter, carTypeFilter, type))
              )}
            </>
          ))}

          {renderFilterSection("Seat Capacity", (
            <>
              {uniqueSeatCapacities.map(seats =>
                renderCheckbox(`${seats} Seats`, seatCapacityFilter.includes(seats), () => toggleFilter(setSeatCapacityFilter, seatCapacityFilter, seats))
              )}
            </>
          ))}

          {renderFilterSection("Transmission", (
            <>
              {["Automatic", "Manual"].map(trans =>
                renderCheckbox(trans, transmissionFilter.includes(trans), () => toggleFilter(setTransmissionFilter, transmissionFilter, trans))
              )}
            </>
          ))}

          {renderFilterSection("Provider", (
            <>
              {uniqueProviders.map(provider =>
                renderCheckbox(provider, providerFilter.includes(provider), () => toggleFilter(setProviderFilter, providerFilter, provider))
              )}
            </>
          ))}
        </>
      )}
    </div>
  );


  if (isLoading && resultsArray.length === 0) {
    return (
      <div className="bg-gray-50 min-h-screen">
        <div className="bg-white shadow-sm border-b border-gray-200 py-4">
          <div className="max-w-7xl mx-auto px-4">
            <CompactSearchBox
              onSearch={handleNewSearch}
              loading={isSearchBoxLoading}
              activeTab={compactTab}
              initialParams={searchParams}
            />
          </div>
        </div>
        <div className="flex justify-center items-center min-h-[400px]">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-[#33a8da] mb-6"></div>
            <h3 className="text-xl font-black text-gray-900 uppercase tracking-widest mb-2">
              {searchType === 'flights' ? 'Searching for flights...' :
                searchType === 'hotels' ? 'Searching for hotels...' :
                  'Searching for car transfers...'}
            </h3>
            <p className="text-sm text-gray-500 font-medium">
              {searchType === 'flights' ? 'Finding the best flight options for you' :
                searchType === 'hotels' ? 'Finding the best hotel options for you' :
                  'Finding the best car rental options for you'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 min-h-screen">
      <div className="bg-white shadow-sm border-b border-gray-200 py-4">
        <div className="max-w-7xl mx-auto px-4">
          <CompactSearchBox
            onSearch={handleNewSearch}
            loading={isSearchBoxLoading}
            activeTab={compactTab}
            initialParams={searchParams}
          />
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">

        {searchType === 'flights' && (
          <>
            <div className="text-center mb-8">
              <h1 className="text-2xl font-bold text-gray-900">{routeTitle}</h1>
            </div>

            <div className="flex flex-col lg:flex-row gap-6">
              <aside className="w-full lg:w-[280px] shrink-0">
                {renderFlightFilters()}
              </aside>

              <div className="flex-1">
          
                {isLoading && resultsArray.length > 0 && (
                  <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 mb-6 flex items-center justify-between shadow-sm animate-pulse">
                    <div className="flex items-center gap-3">
                      <div className="w-5 h-5 border-2 border-[#33a8da] border-t-transparent rounded-full animate-spin"></div>
                      <span className="text-[#33a8da] font-medium text-sm">Searching for more flights...</span>
                    </div>
                    <span className="text-xs text-blue-600 font-medium bg-blue-100 px-3 py-1 rounded-full shadow-sm">{resultsArray.length} flights found so far</span>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
                  <div className="flex items-center gap-3">
                    <span className="text-sm text-gray-600">
                      <span className="font-bold text-gray-900">{filteredAndSortedFlights.length}</span> flights found
                    </span>
                    <div className="h-4 w-px bg-gray-300"></div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-gray-600">Cheapest Fare:</span>
                      <span className="font-bold text-[#33a8da]">
                        {cheapestFlight && flightPrices[cheapestFlight.id] ? flightPrices[cheapestFlight.id] : '--'}
                      </span>
                    </div>
                    {fastestFlight && (
                      <>
                        <div className="h-4 w-px bg-gray-300"></div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-gray-600">Fastest:</span>
                          <span className="font-bold text-[#33a8da]">
                            {fastestFlight.duration}
                          </span>
                        </div>
                      </>
                    )}
                  </div>
                  <select
                    value={sortOption}
                    onChange={(e) => setSortOption(e.target.value)}
                    className="text-sm border border-gray-300 rounded-lg px-4 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-[#33a8da] focus:border-transparent"
                  >
                    <option value="recommended">Recommended</option>
                    <option value="cheapest">Cheapest</option>
                    <option value="fastest">Fastest</option>
                  </select>
                </div>

                <div className="flex flex-wrap gap-2 mb-6">
                  <button
                    onClick={() => setSelectedStopFilter('all')}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition ${
                      selectedStopFilter === 'all'
                        ? 'bg-[#33a8da] text-white'
                        : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    All ({filteredAndSortedFlights.length})
                  </button>
                  <button
                    onClick={() => setSelectedStopFilter('Non stop')}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition ${
                      selectedStopFilter === 'Non stop'
                        ? 'bg-[#33a8da] text-white'
                        : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    Non stop ({outboundStopStats['Non stop'].count})
                  </button>
                  <button
                    onClick={() => setSelectedStopFilter('1 Stop')}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition ${
                      selectedStopFilter === '1 Stop'
                        ? 'bg-[#33a8da] text-white'
                        : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    1 Stop ({outboundStopStats['1 Stop'].count})
                  </button>
                  <button
                    onClick={() => setSelectedStopFilter('1+ Stops')}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition ${
                      selectedStopFilter === '1+ Stops'
                        ? 'bg-[#33a8da] text-white'
                        : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    1+ Stops ({outboundStopStats['1+ Stops'].count})
                  </button>
                </div>

                {filteredAndSortedFlights.length > 0 ? (
                  filteredAndSortedFlights.slice(0, flightVisibleCount).map(flight => renderFlightCard(flight))
                ) : (
                  <div className="bg-white rounded-2xl p-12 text-center border border-gray-200">
                    <i className="fa-solid fa-plane-slash text-gray-300 text-6xl mx-auto mb-4 block" aria-hidden />
                    <h3 className="text-xl font-bold text-gray-900 mb-2">No flights found</h3>
                    <p className="text-gray-500">Try adjusting your search criteria or filters</p>
                  </div>
                )}

                {filteredAndSortedFlights.length > flightVisibleCount && (
                  <div className="pt-6 pb-6 flex justify-center">
                    <button
                      onClick={() => setFlightVisibleCount(p => p + 15)}
                      className="px-16 py-4 bg-[#33a8da] text-white font-black rounded-2xl shadow-xl hover:bg-[#2c98c7] transition uppercase text-xs"
                    >
                      Load More Flights
                    </button>
                  </div>
                )}
              </div>

              {renderRightSidebarAds()}
            </div>
          </>
        )}

   
        {searchType === 'hotels' && (
          <div className="flex flex-col lg:flex-row gap-10">
            <aside className="w-full lg:w-[300px] shrink-0 space-y-6">
              {renderHotelCarFilters()}
            </aside>

            <div className="flex-1 space-y-6">
              <div className="flex items-center justify-between mb-4 px-2">
                <h3 className="font-black text-gray-900 uppercase text-xs tracking-widest">
                  {filteredHotelAndCarResults.length} hotels found
                </h3>
                <div className="flex items-center gap-3">
                  <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Sort by:</span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="bg-transparent border-none text-[10px] font-black uppercase text-[#33a8da] focus:ring-0 cursor-pointer"
                  >
                    <option value="match">Best Match</option>
                    <option value="price">Lowest Price</option>
                    <option value="rating">Top Rated</option>
                  </select>
                </div>
              </div>

              <div className="space-y-4">
                {filteredHotelAndCarResults.length > 0 ? (
                  filteredHotelAndCarResults.slice(0, visibleCount).map(item => renderHotelCard(item))
                ) : (
                  <div className="bg-white rounded-[32px] p-20 text-center border-2 border-dashed border-gray-100">
                    <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-6">
                    <i className="fa-solid fa-magnifying-glass text-gray-300 text-3xl" aria-hidden />
                    </div>
                    <h3 className="text-xl font-black text-gray-900 uppercase">No matching results</h3>
                    <p className="text-sm text-gray-400 font-bold mt-2 uppercase tracking-widest">
                      Try adjusting your filters to find more options.
                    </p>
                  </div>
                )}
              </div>

              {filteredHotelAndCarResults.length > visibleCount && (
                <div className="pt-10 flex justify-center">
                  <button
                    onClick={() => setVisibleCount(p => p + 6)}
                    className="px-16 py-4 bg-[#33a8da] text-white font-black rounded-2xl shadow-xl hover:bg-[#2c98c7] transition uppercase text-xs"
                  >
                    Show More
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

   
        {searchType === 'car-rentals' && (
          <div className="flex flex-col lg:flex-row gap-10">
            <aside className="w-full lg:w-[300px] shrink-0 space-y-6">
              {renderHotelCarFilters()}
            </aside>

            <div className="flex-1 space-y-6">
              <div className="flex items-center justify-between mb-4 px-2">
                <h3 className="font-black text-gray-900 uppercase text-xs tracking-widest">
                  {filteredHotelAndCarResults.length} cars found
                </h3>
                <div className="flex items-center gap-3">
                  <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Sort by:</span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="bg-transparent border-none text-[10px] font-black uppercase text-[#33a8da] focus:ring-0 cursor-pointer"
                  >
                    <option value="match">Best Match</option>
                    <option value="price">Lowest Price</option>
                    <option value="rating">Top Rated</option>
                  </select>
                </div>
              </div>

              <div className="space-y-4">
                {filteredHotelAndCarResults.length > 0 ? (
                  filteredHotelAndCarResults.slice(0, visibleCount).map(item => renderCarCard(item as any))
                ) : (
                  <div className="bg-white rounded-[32px] p-20 text-center border-2 border-dashed border-gray-100">
                    <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-6">
                      <svg className="w-8 h-8 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                      </svg>
                    </div>
                    <h3 className="text-xl font-black text-gray-900 uppercase">No matching results</h3>
                    <p className="text-sm text-gray-400 font-bold mt-2 uppercase tracking-widest">
                      Try adjusting your filters to find more options.
                    </p>
                  </div>
                )}
              </div>

              {filteredHotelAndCarResults.length > visibleCount && (
                <div className="pt-10 flex justify-center">
                  <button
                    onClick={() => setVisibleCount(p => p + 6)}
                    className="px-16 py-4 bg-[#33a8da] text-white font-black rounded-2xl shadow-xl hover:bg-[#2c98c7] transition uppercase text-xs"
                  >
                    Show More
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SearchResults;
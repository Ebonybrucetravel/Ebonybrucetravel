import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsInt,
  Min,
  IsOptional,
  IsEnum,
  IsArray,
  ValidateNested,
  ArrayMinSize,
  IsEmail,
  IsNumber,
  IsObject,
  IsNotEmpty,
  IsBoolean,
} from 'class-validator';
import { Type } from 'class-transformer';

export enum WakanowFlightSearchType {
  ONEWAY = 'Oneway',
  RETURN = 'Return',
  MULTIDESTINATION = 'Multidestination',
}

export enum WakanowTicketClass {
  ECONOMY = 'Y',
  BUSINESS = 'C',
  FIRST = 'F',
  PREMIUM_ECONOMY = 'W',
}


export class WakanowItineraryDto {
  @ApiProperty({ description: 'Departure airport IATA code (3 letters)', example: 'LOS' })
  @IsString()
  @IsNotEmpty()
  Departure: string;

  @ApiProperty({ description: 'Destination airport IATA code (3 letters)', example: 'ABV' })
  @IsString()
  @IsNotEmpty()
  Destination: string;

  @ApiProperty({ description: 'Departure date in MM/dd/yyyy format', example: '07/15/2026' })
  @IsString()
  @IsNotEmpty()
  DepartureDate: string;
}

export class SearchWakanowFlightsDto {
  @ApiProperty({ enum: WakanowFlightSearchType, description: 'Flight search type' })
  @IsEnum(WakanowFlightSearchType)
  flightSearchType: WakanowFlightSearchType;

  @ApiProperty({ description: 'Number of adult passengers', minimum: 1 })
  @IsInt()
  @Min(1)
  adults: number;

  @ApiPropertyOptional({ description: 'Number of child passengers', default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  children?: number = 0;

  @ApiPropertyOptional({ description: 'Number of infant passengers', default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  infants?: number = 0;

  @ApiPropertyOptional({
    enum: WakanowTicketClass,
    description: 'Ticket class. Y=Economy, C=Business, F=First, W=PremiumEconomy',
    default: WakanowTicketClass.ECONOMY,
  })
  @IsOptional()
  @IsEnum(WakanowTicketClass)
  ticketClass?: WakanowTicketClass = WakanowTicketClass.ECONOMY;

  @ApiPropertyOptional({
    description: 'Target currency for pricing (default: NGN)',
    default: 'NGN',
  })
  @IsOptional()
  @IsString()
  targetCurrency?: string = 'NGN';

  @ApiProperty({ description: 'Flight itineraries', type: [WakanowItineraryDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => WakanowItineraryDto)
  itineraries: WakanowItineraryDto[];

  @ApiPropertyOptional({
    description: 'Currency code for final price display (ISO 4217). Applied after conversion from NGN.',
    default: 'GBP',
  })
  @IsOptional()
  @IsString()
  currency?: string = 'GBP';
}

export class SelectWakanowFlightDto {
  // ✅ Accept UPPERCASE from frontend (what wakanow-api.ts sends)
  @ApiPropertyOptional({ description: 'SelectData string from search results (uppercase)' })
  @IsOptional()
  @IsString()
  SelectData?: string;

  // ✅ Also accept lowercase (legacy compatibility)
  @ApiPropertyOptional({ description: 'SelectData string from search results (lowercase)' })
  @IsOptional()
  @IsString()
  selectData?: string;

  // ✅ Accept UPPERCASE TargetCurrency
  @ApiPropertyOptional({ description: 'Target currency (uppercase)', default: 'NGN' })
  @IsOptional()
  @IsString()
  TargetCurrency?: string;

  // ✅ Also accept lowercase
  @ApiPropertyOptional({ description: 'Target currency (lowercase)', default: 'NGN' })
  @IsOptional()
  @IsString()
  targetCurrency?: string;

  @ApiPropertyOptional({ 
    description: 'Original search parameters for auto-refresh when selectData expires',
    example: { origin: 'LOS', destination: 'ABV', departureDate: '07/28/2026' }
  })
  @IsOptional()
  searchParams?: any;

  @ApiPropertyOptional({ 
    description: 'Index of the selected flight in the search results (0-based)',
    example: 0
  })
  @IsOptional()
  @IsNumber()
  flightIndex?: number;

    // ✅ Long token (3252 chars) from a previous select response — used as fallback variant
    @ApiPropertyOptional({
      description: 'Long token from a previous select response (fallback SelectData variant)',
    })
    @IsOptional()
    @IsString()
    LongToken?: string;
  
    // ✅ Companion fields from the search item — required by Wakanow /select for some offers
    @ApiPropertyOptional({ description: 'BookingId from search results' })
    @IsOptional()
    @IsString()
    BookingId?: string;
  
    @ApiPropertyOptional({ description: 'FareSourceCode from search results' })
    @IsOptional()
    @IsString()
    FareSourceCode?: string;
  
    @ApiPropertyOptional({ description: 'Whether the search was one-way', example: false })
    @IsOptional()
    @IsBoolean()
    IsOneWay?: boolean;
  
    @ApiPropertyOptional({ description: 'Product type (e.g. FLIGHT)', example: 'FLIGHT' })
    @IsOptional()
    @IsString()
    ProductType?: string;
}

export class PriceBreakdownDto {
  @ApiProperty({ description: 'Base price (before markup and service fee)' })
  @IsNumber()
  @Min(0)
  basePrice: number;

  @ApiProperty({ description: 'Markup amount' })
  @IsNumber()
  @Min(0)
  markupAmount: number;

  @ApiProperty({ description: 'Markup percentage' })
  @IsNumber()
  @Min(0)
  markupPercentage: number;

  @ApiProperty({ description: 'Service fee amount' })
  @IsNumber()
  @Min(0)
  serviceFee: number;

  @ApiProperty({ description: 'Service fee percentage' })
  @IsNumber()
  @Min(0)
  serviceFeePercentage: number;

  @ApiProperty({ description: 'Taxes (markup + service fee combined)' })
  @IsNumber()
  @Min(0)
  taxes: number;

  @ApiProperty({ description: 'Tax percentage (markup% + service fee%)' })
  @IsNumber()
  @Min(0)
  taxPercentage: number;

  @ApiProperty({ description: 'Total amount (base + markup + service fee)' })
  @IsNumber()
  @Min(0)
  totalAmount: number;

  @ApiProperty({ description: 'Currency code', example: 'NGN' })
  @IsString()
  currency: string;

  @ApiPropertyOptional({ description: 'Breakdown description' })
  @IsOptional()
  @IsString()
  breakdown?: string;
}


export class WakanowPassengerDto {
  @ApiProperty({
    description: 'Passenger type',
    example: 'Adult',
    enum: ['Adult', 'Child', 'Infant'],
    default: 'Adult',
  })
  @IsString()
  @IsOptional()
  passengerType?: string = 'Adult';

  @ApiProperty({ description: 'First name', example: 'John' })
  @IsString()
  @IsNotEmpty()
  firstName: string;

  @ApiPropertyOptional({ description: 'Middle name' })
  @IsOptional()
  @IsString()
  middleName?: string;

  @ApiProperty({ description: 'Last name', example: 'Doe' })
  @IsString()
  @IsNotEmpty()
  lastName: string;

  @ApiProperty({ description: 'Date of birth (YYYY-MM-DD)', example: '1990-01-15' })
  @IsString()
  @IsNotEmpty()
  dateOfBirth: string;

  @ApiProperty({ description: 'Phone number with country code', example: '+2348012345678' })
  @IsString()
  @IsNotEmpty()
  phoneNumber: string;

  @ApiProperty({ description: 'Email address', example: 'john.doe@example.com' })
  @IsString()
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({ description: 'Gender', enum: ['Male', 'Female'] })
  @IsString()
  @IsNotEmpty()
  gender: string;

  @ApiProperty({ description: 'Title', enum: ['Mr', 'Mrs', 'Ms', 'Miss', 'Dr', 'Prof'] })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiPropertyOptional({ description: 'Passport number (required for international flights)' })
  @IsOptional()
  @IsString()
  PassportNumber?: string;

  @ApiPropertyOptional({ description: 'Passport expiry date (YYYY-MM-DD)' })
  @IsOptional()
  @IsString()
  ExpiryDate?: string;

  @ApiPropertyOptional({ description: 'Passport issuing authority' })
  @IsOptional()
  @IsString()
  PassportIssuingAuthority?: string;

  @ApiPropertyOptional({ description: 'Passport issue country code (ISO 2-letter)', example: 'NG' })
  @IsOptional()
  @IsString()
  PassportIssueCountryCode?: string;

  @ApiPropertyOptional({ description: 'Address', example: '123 Fake Street' })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional({ description: 'Country', example: 'Nigeria' })
  @IsOptional()
  @IsString()
  country?: string;

  @ApiPropertyOptional({ description: 'Country code (ISO 2-letter)', example: 'NG' })
  @IsOptional()
  @IsString()
  countryCode?: string;

  @ApiPropertyOptional({ description: 'City', example: 'Lagos' })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional({ description: 'Postal code', example: '100001' })
  @IsOptional()
  @IsString()
  postalCode?: string;
}

export class BookWakanowFlightDto {
  @ApiProperty({ description: 'Passenger details', type: [WakanowPassengerDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => WakanowPassengerDto)
  passengers: WakanowPassengerDto[];

  @ApiProperty({ description: 'Booking ID from the select response' })
  @IsString()
  @IsNotEmpty()
  bookingId: string;

  @ApiProperty({ description: 'SelectData from the select response (NOT from search)' })
  @IsString()
  @IsNotEmpty()
  selectData: string;

  @ApiPropertyOptional({ description: 'Target currency', default: 'NGN' })
  @IsOptional()
  @IsString()
  targetCurrency?: string = 'NGN';

  @ApiPropertyOptional({
    description: 'Price breakdown from the select response. If provided, these prices will be used instead of recalculating.',
    type: PriceBreakdownDto,
  })
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => PriceBreakdownDto)
  priceBreakdown?: PriceBreakdownDto;

  @ApiPropertyOptional({
    description: 'Destination airport code (IATA 3-letter) for North America detection',
    example: 'JFK',
  })
  @IsOptional()
  @IsString()
  destinationCode?: string;

  @ApiPropertyOptional({
    description: 'Whether this is a North America destination (US, Canada, Mexico)',
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  isNorthAmerica?: boolean;

  @ApiPropertyOptional({
    description: 'Whether this is a multi-city booking',
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  isMultiCity?: boolean;

  @ApiPropertyOptional({
    description: 'All segments for multi-city booking',
    type: 'array',
    example: [
      { from: 'LOS', to: 'LHR', date: '2026-08-31', airline: 'Royal Air Maroc', flightNumber: '554' },
      { from: 'LHR', to: 'YYZ', date: '2026-09-17', airline: 'Air Canada', flightNumber: 'AC123' },
      { from: 'YYZ', to: 'LOS', date: '2026-09-30', airline: 'Royal Air Maroc', flightNumber: 'AT555' },
    ],
  })
  @IsOptional()
  @IsArray()
  allSegments?: Array<{
    from: string;
    to: string;
    date: string;
    airline?: string;
    flightNumber?: string;
  }>;

  // ✅ ADD THIS - bookingData for additional booking data from frontend
  @ApiPropertyOptional({
    description: 'Additional booking data from frontend (includes originalShortToken for auto-refresh)',
    type: 'object',
    example: { 
      originalShortToken: 'WAAAAB+LCAAAAAAABACrVgpOTSxKzvBOrVSyUopyLzA0sYj3jQ...' 
    }
  })
  @IsOptional()
  @IsObject()
  bookingData?: {
    originalShortToken?: string;
    [key: string]: any;
  };
  @ApiPropertyOptional({
    description: 'Original 148-char SelectData from search (used to refresh expired selections)',
    example: 'WAAAAB+LCAAAAAAABACrVgpOTSxKzvBOrVSyUopyLzA0sYj3jQ...',
  })
  @IsOptional()
  @IsString()
  originalSelectData?: string;

  @ApiPropertyOptional({
    description: 'Trip type: true for one-way, false for round-trip',
    example: false,
  })
  @IsOptional()
  @IsBoolean()
  isOneWay?: boolean;

  @ApiPropertyOptional({
    description: 'Wakanow fare source code (only if search provided it)',
  })
  @IsOptional()
  @IsString()
  fareSourceCode?: string;

  
  @ApiPropertyOptional({
    description: 'Original short SelectData from search (for auto-refresh if the booking session expires)',
    example: 'WAAAAB+LCAAAAAAABACrVgpOTSxKzvBOrVSyUopyLzA0sYj3jQ...',
  })
  @IsOptional()
  @IsString()
  originalShortToken?: string;
}

export class TicketWakanowFlightDto {
  @ApiProperty({ description: 'Wakanow Booking ID' })
  @IsString()
  @IsNotEmpty()
  bookingId: string;

  @ApiProperty({ description: 'PNR reference number from the book response' })
  @IsString()
  @IsNotEmpty()
  pnrNumber: string;

  @ApiPropertyOptional({
    description:
      'Local platform booking ID (from POST /bookings/wakanow/book). ' +
      'When provided, the local booking record will be updated to CONFIRMED after successful ticketing.',
  })
  @IsOptional()
  @IsString()
  localBookingId?: string;
}

export class ConfirmWakanowPaymentDto {
  @ApiProperty({ description: 'Local booking ID' })
  @IsString()
  @IsNotEmpty()
  bookingId: string;

  @ApiProperty({ description: 'Payment reference from payment provider' })
  @IsString()
  @IsNotEmpty()
  paymentReference: string;
}


export class IssueWakanowTicketDto {
  @ApiProperty({ description: 'Local booking ID' })
  @IsString()
  @IsNotEmpty()
  bookingId: string;
}


export class CompleteWakanowBookingDto {
  @ApiProperty({ description: 'Payment reference from payment provider' })
  @IsString()
  @IsNotEmpty()
  paymentReference: string;
}

export class GetWakanowStatusDto {
  @ApiProperty({ description: 'Local booking ID' })
  @IsString()
  @IsNotEmpty()
  bookingId: string;
}


export interface WakanowSearchResponse {
  success: boolean;
  data: {
    offers: any[];
    total_offers: number;
    selectData: string | null;
    message: string;
  };
  message: string;
}

export interface WakanowSelectResponse {
  success: boolean;
  data: {
    provider: string;
    booking_id: string | null;
    select_data: string;
    is_price_matched: boolean;
    is_passport_required: boolean;
    priceBreakdown: PriceBreakdownDto | null;
    basePrice: number | null;
    markupAmount: number | null;
    markupPercentage: number | null;
    serviceFee: number | null;
    serviceFeePercentage: number | null;
    taxes: number | null;
    taxPercentage: number | null;
    totalAmount: number | null;
    currency: string;
    flight_summary: {
      slices: Array<{
        airline: string;
        airlineCode: string;
        airlineLogo: string;
        departureCode: string;
        departureName: string;
        departureTime: string;
        arrivalCode: string;
        arrivalName: string;
        arrivalTime: string;
        stops: number;
        stopTime: string;
        stopCity: string | null;
        tripDuration: string;
        segments: Array<{
          flightNumber: string;
          departureCode: string;
          departureName: string;
          destinationCode: string;
          destinationName: string;
          startTime: string;
          endTime: string;
          duration: string;
          cabinClass: string;
          operatingCarrier: string;
          aircraft: string;
          isStop: boolean;
          layover: string | null;
          layoverDuration: string;
          bookingClass: string;
          fareType: string;
          fareBasisCode: string;
          technicalStops: any[];        
          hasTechnicalStops: boolean;   
        }>;
        freeBaggage: {
          BagCount: number;
          Weight: number;
          WeightUnit: string | null;
        } | null;
        stopDetails: {
          hasStop: boolean;
          stopCount: number;
          totalStopTime: string;
          stopLocations: Array<{
            location: string;
            duration: string;
            arrivalCode: string;
            arrivalName: string;
            departureCode: string;
            departureName: string;
          }>;
        };
      }>;
      price: {
        Amount: number;
        CurrencyCode: string;
      };
      priceDetails: any[];
      isRefundable: boolean;
    } | null;  
    fare_rules: string[];
    penalty_rules: string[] | null;
    terms_and_conditions: {
      TermsAndConditions: string[];
      TermsAndConditionImportantNotice: string;
    };
    custom_messages: any[];
    message: string;
  };
  message: string;
}

export interface WakanowBookResponse {
  success: boolean;
  data: {
    id: string;
    reference: string;
    userId: string;
    productType: string;
    status: string;
    provider: string;
    providerBookingId: string;
    totalAmount: number;
    currency: string;
    wakanow_booking_id: string;
    pnr_reference: string;
    requiresPayment: boolean;
    paymentStatus: string;
    localBookingId: string;
    paymentInstructions: {
      url: string;
      amount: number;
      currency: string;
      reference: string;
      description: string;
      passengerCount: number;
    };
    priceBreakdown: PriceBreakdownDto | null;
  };
  message: string;
}

export interface WakanowConfirmPaymentResponse {
  success: boolean;
  data: any;
  message: string;
  nextStep: {
    action: string;
    endpoint: string;
    description: string;
  };
}

export interface WakanowTicketResponse {
  success: boolean;
  data: any;
  message: string;
}

export interface WakanowStatusResponse {
  success: boolean;
  data: {
    id: string;
    reference: string;
    status: string;
    paymentStatus: string;
    provider: string;
    providerBookingId: string;
    pnr: string | null;
    pnrStatus: string | null;
    ticketStatus: string | null;
    ticketingStatus: string | null;
    createdAt: Date;
    updatedAt: Date;
    ticketIssuedAt: string | null;
    totalAmount: number;
    currency: string;
    canPay: boolean;
    canTicket: boolean;
    isComplete: boolean;
    isCancelled: boolean;
    isExpired: boolean;
    nextSteps: Array<{
      action: string;
      label: string;
      url?: string;
      description: string;
      priority: number;
    }>;
  };
  message: string;
}

export interface WakanowCompleteBookingResponse {
  success: boolean;
  data: {
    booking: any;
    payment: any;
  };
  message: string;
  nextStep: {
    action: string;
    description: string;
  };
}

export class TechnicalStopDto {
  @ApiPropertyOptional({ description: 'Airline name', example: 'Turkish Airlines' })
  @IsOptional()
  @IsString()
  airline?: string;

  @ApiPropertyOptional({ description: 'Flight number', example: 'TK626' })
  @IsOptional()
  @IsString()
  flightNumber?: string;

  @ApiPropertyOptional({ description: 'Leg origin code', example: 'LOS' })
  @IsOptional()
  @IsString()
  legFrom?: string;

  @ApiPropertyOptional({ description: 'Leg origin name', example: 'Lagos' })
  @IsOptional()
  @IsString()
  legFromName?: string;

  @ApiPropertyOptional({ description: 'Leg destination code', example: 'IST' })
  @IsOptional()
  @IsString()
  legTo?: string;

  @ApiPropertyOptional({ description: 'Leg destination name', example: 'Istanbul' })
  @IsOptional()
  @IsString()
  legToName?: string;

  @ApiPropertyOptional({ description: 'Technical stop location', example: 'Accra' })
  @IsOptional()
  @IsString()
  stopLocation?: string;

  @ApiPropertyOptional({ description: 'Technical stop airport code', example: 'ACC' })
  @IsOptional()
  @IsString()
  stopCode?: string;

  @ApiPropertyOptional({ description: 'Technical stop duration', example: '01:30:00' })
  @IsOptional()
  @IsString()
  stopDuration?: string;

  @ApiPropertyOptional({ description: 'Arrival time at technical stop' })
  @IsOptional()
  @IsString()
  arrivalTime?: string;

  @ApiPropertyOptional({ description: 'Departure time from technical stop' })
  @IsOptional()
  @IsString()
  departureTime?: string;
}

export class StopInformationDto {
  @ApiProperty({ description: 'Total number of layovers across all flights', example: 1 })
  @IsNumber()
  totalStops: number;

  @ApiPropertyOptional({ 
    description: 'Details of stops for each flight',
    type: 'array' 
  })
  @IsOptional()
  @IsArray()
  stopDetails?: any[];

  @ApiPropertyOptional({ 
    description: 'List of all technical stops',
    type: [TechnicalStopDto] 
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => TechnicalStopDto)
  technicalStops?: TechnicalStopDto[];

  @ApiPropertyOptional({ 
    description: 'List of all layovers',
    type: 'array' 
  })
  @IsOptional()
  @IsArray()
  layoversList?: any[];

  @ApiPropertyOptional({ 
    description: 'Summary of stops',
    type: 'object' 
  })
  @IsOptional()
  @IsObject()
  summary?: {
    totalLayovers: number;
    totalTechnicalStops: number;
    hasTechnicalStops: boolean;
  };
}

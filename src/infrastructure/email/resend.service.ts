import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';

const EMAIL_ICONS = {
  plane:     'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/72x72/1f6eb.png',
  hotel:     'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/72x72/1f3e8.png',
  car:       'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/72x72/1f697.png',
  user:      'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/72x72/1f464.png',
  money:     'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/72x72/1f4b0.png',
  clipboard: 'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/72x72/1f4cb.png',
  party:     'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/72x72/1f389.png',
  check:     'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/72x72/2705.png',
} as const;

const emailIcon = (src: string, alt: string = '') =>
  `<img src="${src}" width="24" height="24" style="vertical-align: middle; margin-right: 8px; border: 0; display: inline-block;" alt="${alt}" />`;

export interface CancellationEmailData {
  to: string;
  customerName: string;
  bookingReference: string;
  refundAmount?: number;
  refundCurrency?: string;
  refundTo?: string;
  hasAirlineCredits: boolean;
  airlineCredits?: any[];
  cancellationDate: Date;
}

export interface RefundEmailData {
  to: string;
  customerName: string;
  bookingReference: string;
  refundAmount: number;
  refundCurrency: string;
  refundDate: Date;
}

export interface AirlineChangeEmailData {
  to: string;
  customerName: string;
  bookingReference: string;
  changeDetails: any;
  actionRequired: boolean;
}

export interface RegistrationEmailData {
  to: string;
  customerName: string;
  email: string;
  verificationUrl?: string;
}

export interface PasswordResetEmailData {
  to: string;
  customerName: string;
  resetUrl: string;
  expiresIn: string;
}

export interface LoginNotificationEmailData {
  to: string;
  customerName: string;
  loginTime: Date;
  ipAddress?: string;
  userAgent?: string;
  changePasswordUrl: string;
}

export interface BookingConfirmationEmailData {
  to: string;
  customerName: string;
  bookingReference: string;
  productType: string;
  provider: string;
  passengerDetails?: {
    name: string;
    email: string;
    phone: string;
    address?: string;
    city?: string;
    country?: string;
  };
  otherPassengers?: string[];
  bookingDetails: {
    origin?: string;
    destination?: string;
    departureDate?: string;
    arrivalDate?: string;
    airlineName?: string;
    airlineCode?: string;
    airlineLogo?: string;
    flightNumber?: string;
    cabinClass?: string;
    bookingClass?: string;
    stops?: number;
    pnrNumber?: string;
    ticketStatus?: string;
    isMultiCity?: boolean;
    allSegments?: any[];
    stopsList?: any[];
    wakanowBookingId?: string;
    isRoundTrip?: boolean;
    luggageInfo?: string;
    passengerCount?: number;
    returnDeparture?: string;
    returnArrival?: string;
    returnDepartureTime?: string;
    returnArrivalTime?: string;
    returnFlightNumber?: string;
    returnStops?: number;
    outboundDuration?: string;
    returnDuration?: string;
    offerId?: string;
    totalAmount?: number;
    currency?: string;
    isRefundable?: boolean;
    checkInDate?: string;
    checkOutDate?: string;
    hotelName?: string;
    roomType?: string;
    guests?: number;
    adults?: number;
    children?: number;
    hotelAddress?: string;
    hotelCity?: string;
    hotelCountry?: string;
    hotelCheckInTime?: string;
    hotelCheckOutTime?: string;
    hotelPhone?: string;
    hotelRating?: number;
    hotelDescription?: string;
    numberOfRooms?: number;
    boardType?: string;
    hotelAmenities?: string[];
    hotelImages?: string[];
    hotelOfferId?: string;
    pickupLocation?: string;
    dropoffLocation?: string;
    pickupDateTime?: string;
    dropoffDateTime?: string;
    vehicleType?: string;
    carProvider?: string;
    vehicleImage?: string;
    seats?: number | string;
    baggage?: number | string;
    transferType?: string;
    duration?: string;
    cancellationRules?: any[];
    basePriceEUR?: string;
    originalCurrency?: string;
    originalPrice?: string;
  };
  pricing: {
    basePrice: number;
    markupAmount: number;
    serviceFee: number;
    totalAmount: number;
    currency: string;
  };
  confirmationDate: Date;
  bookingId?: string;
  cancellationDeadline?: Date | string | null;
  cancellationPolicySummary?: string | null;
  noShowWording?: string | null;
  isMultiCity?: boolean;
  allSegments?: any[];
  technicalStops?: any[];
  isRoundTrip?: boolean;
  luggageInfo?: string;
  bookingData?: any;
  providerData?: any;
}

export interface PaymentReceiptEmailData {
  to: string;
  customerName: string;
  bookingReference: string;
  paymentIntentId: string;
  amount: number;
  currency: string;
  paymentDate: Date;
  paymentMethod?: string;
  productType: string;
  bookingDetails?: {
    checkInDate?: string;
    checkOutDate?: string;
    departureDate?: string;
    arrivalDate?: string;
    origin?: string;
    destination?: string;
    hotelName?: string;
  };
}

export interface ContactConfirmationEmailData {
  to: string;
  customerName: string;
  serviceInterestedIn: string;
}

export interface BookingFailureEmailData {
  to: string;
  customerName: string;
  bookingReference: string;
  productType: string;
  amount: number;
  currency: string;
  failureReason?: string;
}

export interface ContactSubmissionNotificationData {
  to: string[];
  submitterName: string;
  submitterEmail: string;
  submitterPhone?: string | null;
  serviceInterestedIn: string;
  message: string;
  submissionId: string;
  submittedAt: Date;
}

@Injectable()
export class ResendService {
  private readonly resend: Resend;
  private readonly fromEmail: string;
  private readonly logger = new Logger(ResendService.name);

  constructor(private configService: ConfigService) {
    const apiKey = this.configService.get<string>('RESEND_API_KEY');
    if (!apiKey) {
      this.logger.warn('RESEND_API_KEY not configured. Email service will not work.');
    }
    this.resend = new Resend(apiKey);
    this.fromEmail =
      this.configService.get<string>('RESEND_FROM_EMAIL') ||
      'Ebony Bruce Travels <noreply@ebonybrucetravels.com>';
  }

  async sendCancellationEmail(data: CancellationEmailData): Promise<void> {
    try {
      const subject = `Booking Cancellation Confirmation - ${data.bookingReference}`;
      const html = this.getCancellationEmailTemplate(data);
      await this.resend.emails.send({ from: this.fromEmail, to: data.to, subject, html });
      this.logger.log(`Cancellation email sent to ${data.to} for booking ${data.bookingReference}`);
    } catch (error) {
      this.logger.error(`Failed to send cancellation email to ${data.to}:`, error);
    }
  }

  async sendRefundEmail(data: RefundEmailData): Promise<void> {
    try {
      const subject = `Refund Processed - ${data.bookingReference}`;
      const html = this.getRefundEmailTemplate(data);
      await this.resend.emails.send({ from: this.fromEmail, to: data.to, subject, html });
      this.logger.log(`Refund email sent to ${data.to} for booking ${data.bookingReference}`);
    } catch (error) {
      this.logger.error(`Failed to send refund email to ${data.to}:`, error);
    }
  }

  async sendAirlineChangeEmail(data: AirlineChangeEmailData): Promise<void> {
    try {
      const subject = data.actionRequired
        ? `Action Required: Flight Change - ${data.bookingReference}`
        : `Flight Update - ${data.bookingReference}`;
      const html = this.getAirlineChangeEmailTemplate(data);
      await this.resend.emails.send({ from: this.fromEmail, to: data.to, subject, html });
      this.logger.log(`Airline change email sent to ${data.to} for booking ${data.bookingReference}`);
    } catch (error) {
      this.logger.error(`Failed to send airline change email to ${data.to}:`, error);
    }
  }

  async sendRegistrationEmail(data: RegistrationEmailData): Promise<void> {
    try {
      const subject = 'Welcome to Ebony Bruce Travels!';
      const html = this.getRegistrationEmailTemplate(data);
      await this.resend.emails.send({ from: this.fromEmail, to: data.to, subject, html });
      this.logger.log(`Registration email sent to ${data.to}`);
    } catch (error) {
      this.logger.error(`Failed to send registration email to ${data.to}:`, error);
    }
  }

  async sendPasswordResetEmail(data: PasswordResetEmailData): Promise<void> {
    try {
      const subject = 'Reset Your Password - Ebony Bruce Travels';
      const html = this.getPasswordResetEmailTemplate(data);
      await this.resend.emails.send({ from: this.fromEmail, to: data.to, subject, html });
      this.logger.log(`Password reset email sent to ${data.to}`);
    } catch (error) {
      this.logger.error(`Failed to send password reset email to ${data.to}:`, error);
    }
  }

  async sendLoginNotificationEmail(data: LoginNotificationEmailData): Promise<void> {
    try {
      const subject = 'New Sign-In Detected - Ebony Bruce Travels';
      const html = this.getLoginNotificationEmailTemplate(data);
      await this.resend.emails.send({ from: this.fromEmail, to: data.to, subject, html });
      this.logger.log(`Login notification email sent to ${data.to}`);
    } catch (error) {
      this.logger.error(`Failed to send login notification email to ${data.to}:`, error);
    }
  }

  // ==================== FIXED: Booking Confirmation Email ====================
  async sendBookingConfirmationEmail(data: BookingConfirmationEmailData): Promise<void> {
    try {
      const bookingData = data.bookingData || {};
      const providerData = data.providerData || {};

      const isCarRental = data.productType === 'CAR_RENTAL';
      const isHotel = data.productType === 'HOTEL';
      const isFlight = data.productType === 'FLIGHT_INTERNATIONAL' || data.productType === 'FLIGHT_DOMESTIC';
      const isWakanow = data.provider === 'WAKANOW';
      const isDuffel = data.provider === 'DUFFEL';

      this.logger.log(`📧 Sending ${data.productType} confirmation email for: ${data.bookingReference}`);
      this.logger.log(`📦 Provider: ${data.provider}, isWakanow: ${isWakanow}, isDuffel: ${isDuffel}`);

           // ==================== CAR RENTAL EXTRACTION ====================
           if (isCarRental) {
            const offerData = bookingData?.offerData || {};
            const start = offerData?.start || {};
            const end = offerData?.end || {};
            const vehicle = offerData?.vehicle || {};
            const serviceProvider = offerData?.serviceProvider || {};
            const cancellationRules = offerData?.cancellationRules || [];
    
            // Build combined date/time from flat fields if needed
            const flatPickup =
              bookingData?.flight_date
                ? `${bookingData.flight_date}T${bookingData.flight_time || '00:00'}:00`
                : null;
            const flatDropoff = flatPickup;
    
            // Pickup / Dropoff — support nested offerData OR flat snake_case
            const pickupLocation =
              start?.locationCode ||
              bookingData?.pickup_location ||
              bookingData?.pickupLocation ||
              'N/A';
    
            const dropoffLocation =
              end?.locationCode ||
              bookingData?.dropoff_location ||
              bookingData?.dropoffLocation ||
              'N/A';
    
            const pickupDateTime =
              start?.dateTime ||
              bookingData?.pickupDateTime ||
              flatPickup ||
              'N/A';
    
            const dropoffDateTime =
              end?.dateTime ||
              bookingData?.dropoffDateTime ||
              flatDropoff ||
              'N/A';
    
            const vehicleType =
              vehicle?.description ||
              offerData?.vehicleType ||
              bookingData?.vehicleType ||
              bookingData?.transfer_type ||
              'N/A';
    
            const carProvider =
              serviceProvider?.name ||
              bookingData?.serviceProvider ||
              bookingData?.carProvider ||
              (bookingData?.amadeus_offer_id ? 'Amadeus' : 'N/A');
    
            const transferType =
              bookingData?.transfer_type ||
              offerData?.transferType ||
              'PRIVATE';
    
            const flightNumber =
              bookingData?.flight_number ||
              offerData?.flightNumber ||
              null;
    
            const airlineCode =
              bookingData?.airline_code ||
              offerData?.airlineCode ||
              null;
    
            data.bookingDetails = {
              ...data.bookingDetails,
              pickupLocation,
              dropoffLocation,
              pickupDateTime,
              dropoffDateTime,
              vehicleType,
              carProvider,
              vehicleImage: vehicle?.imageURL || '',
              seats: vehicle?.seats?.[0]?.count || offerData?.seats || 'N/A',
              baggage: vehicle?.baggages?.[0]?.count || offerData?.baggage || 'N/A',
              transferType,
              duration: offerData?.duration || '',
              cancellationRules: cancellationRules,
              offerId:
                offerData?.offerId ||
                bookingData?.amadeus_offer_id ||
                bookingData?.offerId ||
                'N/A',
              basePriceEUR: offerData?.basePriceEUR || 'N/A',
              originalCurrency: offerData?.originalCurrency || 'EUR',
              originalPrice: offerData?.original_price || 'N/A',
              // ✅ Extra fields for the email template
              flightNumber,
              airlineCode,
            } as any;
    
            this.logger.log(`✅ Car rental data extracted:`, {
              pickup: data.bookingDetails.pickupLocation,
              dropoff: data.bookingDetails.dropoffLocation,
              vehicle: data.bookingDetails.vehicleType,
              provider: data.bookingDetails.carProvider,
              transferType,
              flightNumber,
            });
          }

      // ==================== DUFFEL EXTRACTION ====================
      if (isDuffel && bookingData?.offerData) {
        const offerData = bookingData.offerData;
        const slices = offerData?.slices || [];
        const outboundSlice = slices[0] || {};
        const returnSlice = slices[1] || null;

        const outboundSegments = outboundSlice.segments || [];
        const firstOutboundSegment = outboundSegments[0] || {};
        const lastOutboundSegment = outboundSegments[outboundSegments.length - 1] || firstOutboundSegment;

        const returnSegments = returnSlice?.segments || [];
        const firstReturnSegment = returnSegments[0] || {};
        const lastReturnSegment = returnSegments[returnSegments.length - 1] || firstReturnSegment;

        const isRoundTrip = slices.length > 1;
        const operatingCarrier = firstOutboundSegment.operating_carrier || firstOutboundSegment.marketing_carrier || {};
        const airlineName = operatingCarrier.name || 'Airline';
        const airlineCode = operatingCarrier.iata_code || '';
        const airlineLogo = operatingCarrier.logo_symbol_url || '';
        const flightNumber = firstOutboundSegment.marketing_carrier_flight_number || firstOutboundSegment.flight_number || 'N/A';

        const outboundDeparture = firstOutboundSegment.origin?.iata_code || firstOutboundSegment.origin?.iataCode || 'N/A';
        const outboundArrival = lastOutboundSegment.destination?.iata_code || lastOutboundSegment.destination?.iataCode || 'N/A';
        const outboundDepartureTime = firstOutboundSegment.departing_at || firstOutboundSegment.departure?.at || '';
        const outboundArrivalTime = lastOutboundSegment.arriving_at || lastOutboundSegment.arrival?.at || '';

        const returnDeparture = firstReturnSegment.origin?.iata_code || firstReturnSegment.origin?.iataCode || 'N/A';
        const returnArrival = lastReturnSegment.destination?.iata_code || lastReturnSegment.destination?.iataCode || 'N/A';
        const returnDepartureTime = firstReturnSegment.departing_at || firstReturnSegment.departure?.at || '';
        const returnArrivalTime = lastReturnSegment.arriving_at || lastReturnSegment.arrival?.at || '';

        const passengerCount = offerData?.passengers?.length || 1;

        let luggageInfo = '';
        if (firstOutboundSegment.passengers?.length > 0) {
          const baggages = firstOutboundSegment.passengers[0].baggages || [];
          const checkedBags = baggages.filter((b: any) => b.type === 'checked');
          if (checkedBags.length > 0) {
            luggageInfo = `${checkedBags.reduce((sum: number, b: any) => sum + (b.quantity || 0), 0)} checked bag(s)`;
          }
        }

        let cabinClass = 'Economy';
        if (firstOutboundSegment.passengers?.length > 0) {
          cabinClass = firstOutboundSegment.passengers[0].cabin_class_marketing_name || firstOutboundSegment.passengers[0].cabin_class || 'Economy';
        }

        const outboundStops = Math.max(0, outboundSegments.length - 1);
        const returnStops = returnSegments.length > 0 ? Math.max(0, returnSegments.length - 1) : 0;

        data.bookingDetails = {
          ...data.bookingDetails,
          origin: outboundDeparture,
          destination: isRoundTrip ? `${outboundArrival} → ${returnArrival}` : outboundArrival,
          departureDate: outboundDepartureTime,
          arrivalDate: outboundArrivalTime,
          airlineName: airlineName,
          airlineCode: airlineCode,
          airlineLogo: airlineLogo,
          flightNumber: flightNumber,
          cabinClass: cabinClass,
          stops: outboundStops,
          isRoundTrip: isRoundTrip,
          luggageInfo: luggageInfo,
          passengerCount: passengerCount,
          returnDeparture: returnDeparture,
          returnArrival: returnArrival,
          returnDepartureTime: returnDepartureTime,
          returnArrivalTime: returnArrivalTime,
          returnFlightNumber: firstReturnSegment.marketing_carrier_flight_number || 'N/A',
          returnStops: returnStops,
          outboundDuration: outboundSlice.duration || '',
          returnDuration: returnSlice?.duration || '',
          offerId: offerData?.id || 'N/A',
          totalAmount: offerData?.total_amount || data.pricing?.totalAmount || 0,
          currency: offerData?.total_currency || data.pricing?.currency || 'GBP',
          isRefundable: offerData?.conditions?.refund_before_departure?.allowed || false,
        };
      }

      // ==================== WAKANOW EXTRACTION (FIXED) ====================
      if (isWakanow) {
        // Resolve actual provider data (handle nesting)
        const actualProviderData = providerData || bookingData?.providerData || bookingData?.bookingData?.providerData || {};
        const actualBookingData = bookingData || {};

        let airlineName = 'N/A';
        let flightNumber = 'N/A';
        let departureAirport = 'N/A';
        let arrivalAirport = 'N/A';
        let departureTime = '';
        let arrivalTime = '';
        let stops = 0;
        let cabinClass = 'Economy';
        let bookingClass = 'Economy';
        let ticketStatus = 'Pending';
        let totalAmount = data.pricing?.totalAmount || 0;
        let currency = data.pricing?.currency || 'NGN';
        let airlineCode = '';
        let departureDate = '';
        let arrivalDate = '';
        let paymentStatus = 'PENDING';
        let pnrNumber = 'N/A';

        // Try to extract from Provider Data (Wakanow API Response)
        if (actualProviderData) {
          let flightSummary: any = null;
          let flightModels: any[] = [];

          if (actualProviderData.FlightBookingSummary) {
            flightSummary = actualProviderData.FlightBookingSummary;
          } else if (actualProviderData.FlightBookingResult?.FlightBookingSummaryModel) {
            flightSummary = actualProviderData.FlightBookingResult.FlightBookingSummaryModel;
          } else if (actualProviderData.FlightSummaryModel) {
            flightSummary = actualProviderData;
          }

          if (flightSummary) {
            const summaryModel = flightSummary.FlightSummaryModel || flightSummary;
            const flightCombination = summaryModel.FlightCombination || flightSummary.FlightCombination || {};
            flightModels = flightCombination.FlightModels || summaryModel.FlightModels || [];

            const outboundFlight = flightModels[0] || {};
            const flightLegs = outboundFlight?.FlightLegs || [];
            const firstLeg = flightLegs[0] || {};
            const lastLeg = flightLegs[flightLegs.length - 1] || firstLeg;

            airlineName = outboundFlight.AirlineName || outboundFlight.Airline || firstLeg.AirlineName || firstLeg.Airline || 'N/A';
            airlineCode = outboundFlight.Airline || firstLeg.AirlineCode || '';
            flightNumber = outboundFlight.Name || outboundFlight.FlightNumber || firstLeg.FlightNumber || firstLeg.Name || 'N/A';
            departureAirport = outboundFlight.DepartureCode || firstLeg.DepartureCode || outboundFlight.Origin || 'N/A';
            arrivalAirport = outboundFlight.ArrivalCode || lastLeg.DestinationCode || outboundFlight.Destination || 'N/A';
            departureTime = outboundFlight.DepartureTime || firstLeg.StartTime || outboundFlight.DepartureDateTime || '';
            arrivalTime = outboundFlight.ArrivalTime || lastLeg.EndTime || outboundFlight.ArrivalDateTime || '';
            departureDate = departureTime ? new Date(departureTime).toISOString().split('T')[0] : '';
            arrivalDate = arrivalTime ? new Date(arrivalTime).toISOString().split('T')[0] : '';
            stops = outboundFlight.Stops || outboundFlight.StopCount || 0;
            cabinClass = firstLeg.CabinClassName || outboundFlight.CabinClass || 'Economy';
            bookingClass = firstLeg.BookingClass || outboundFlight.BookingClass || 'Economy';
            ticketStatus = flightSummary.TicketStatus || summaryModel.TicketStatus || 'Pending';

            const price = flightCombination.Price || summaryModel.Price || {};
            totalAmount = price.Amount || outboundFlight.Price || data.pricing?.totalAmount || 0;
            currency = price.CurrencyCode || data.pricing?.currency || 'NGN';
            paymentStatus = flightSummary.PaymentStatus || 'PENDING';
          }
        }

        // Fallback to Booking Data if provider data failed
        if (airlineName === 'N/A' && actualBookingData) {
          airlineName = actualBookingData.airlineName || actualBookingData.airline || 'N/A';
          flightNumber = actualBookingData.flightNumber || actualBookingData.flight_number || 'N/A';
          departureAirport = actualBookingData.origin || actualBookingData.departureAirport || 'N/A';
          arrivalAirport = actualBookingData.destination || actualBookingData.arrivalAirport || 'N/A';
          departureTime = actualBookingData.departureTime || actualBookingData.departureDate || '';
          arrivalTime = actualBookingData.arrivalTime || actualBookingData.arrivalDate || '';
          departureDate = actualBookingData.departureDate || '';
          arrivalDate = actualBookingData.arrivalDate || '';
          stops = actualBookingData.stops || 0;
          cabinClass = actualBookingData.cabinClass || actualBookingData.cabin || 'Economy';
          bookingClass = actualBookingData.bookingClass || actualBookingData.class || 'Economy';
          ticketStatus = actualBookingData.ticketStatus || 'Pending';
          totalAmount = actualBookingData.totalAmount || data.pricing?.totalAmount || 0;
          currency = actualBookingData.currency || data.pricing?.currency || 'NGN';
          airlineCode = actualBookingData.airlineCode || '';
          paymentStatus = actualBookingData.paymentStatus || 'PENDING';
        }

        // Extract PNR Number
        pnrNumber =
          actualBookingData?.pnrReferenceNumber ||
          actualBookingData?.PnrReferenceNumber ||
          actualBookingData?.pnrNumber ||
          actualBookingData?.PnrNumber ||
          actualBookingData?.PNR ||
          actualProviderData?.PnrReferenceNumber ||
          actualProviderData?.PNR ||
          actualProviderData?.PnrNumber ||
          data.bookingDetails?.pnrNumber ||
          'N/A';

        // Handle Multi-city
        let isMultiCity = actualBookingData?.isMultiCity || false;
        let allSegments = actualBookingData?.allSegments || [];
        if (!isMultiCity && actualProviderData) {
          isMultiCity = actualProviderData?.IsMultiCity || actualProviderData?.isMultiCity || false;
          allSegments = actualProviderData?.AllSegments || actualProviderData?.allSegments || [];
        }
        if (!isMultiCity && actualProviderData?.FlightBookingSummary?.FlightSummaryModel?.FlightModels) {
          const flightModelsCheck = actualProviderData.FlightBookingSummary.FlightSummaryModel.FlightModels || [];
          if (flightModelsCheck.length > 1) {
            isMultiCity = true;
            allSegments = flightModelsCheck.map((flight: any) => ({
              from: flight.DepartureCode || flight.Origin || '',
              to: flight.ArrivalCode || flight.Destination || '',
              date: flight.DepartureTime || flight.DepartureDateTime || '',
              airline: flight.AirlineName || flight.Airline || '',
              flightNumber: flight.FlightNumber || flight.Name || '',
            }));
          }
        }

        data.bookingDetails = {
          ...data.bookingDetails,
          origin: departureAirport,
          destination: arrivalAirport,
          departureDate: departureTime,
          arrivalDate: arrivalTime,
          airlineName: airlineName,
          airlineCode: airlineCode,
          airlineLogo: airlineCode ? `https://images.wakanow.com/Images/flight-logos/${airlineCode}.gif` : '',
          flightNumber: flightNumber,
          cabinClass: cabinClass,
          bookingClass: bookingClass,
          stops: stops,
          pnrNumber: pnrNumber,
          ticketStatus: ticketStatus,
          isMultiCity: isMultiCity,
          allSegments: allSegments,
          wakanowBookingId: actualBookingData?.wakanowBookingId || actualProviderData?.BookingId || 'N/A',
          totalAmount: totalAmount,
          currency: currency,
        };

        this.logger.log(`✅ Wakanow flight data extracted:`, {
          airline: data.bookingDetails.airlineName,
          flight: data.bookingDetails.flightNumber,
          route: `${data.bookingDetails.origin} → ${data.bookingDetails.destination}`,
          pnr: data.bookingDetails.pnrNumber,
          isMultiCity: data.bookingDetails.isMultiCity,
        });
      }

           // ==================== HOTEL EXTRACTION ====================
           if (isHotel) {
            const hotelDetails = bookingData?.hotelDetails || {};
            const providerBooking = providerData?.hotelBookings?.[0] || {};
            const providerHotel = providerBooking.hotel || {};
            const providerOffer = providerBooking.hotelOffer || {};
            const providerRoom = providerOffer.room || {};
    
            const providerRoomDesc =
              (typeof providerRoom.description === 'string'
                ? providerRoom.description
                : providerRoom.description?.text) || '';
    
            const providerAddress =
              (Array.isArray(providerHotel.address?.lines)
                ? providerHotel.address.lines.join(', ')
                : providerHotel.address?.lines) ||
              providerHotel.address?.line1 ||
              '';
    
            data.bookingDetails = {
              ...data.bookingDetails,
              hotelName:
                data.bookingDetails?.hotelName ||
                providerHotel.name ||
                (hotelDetails.hotelName && hotelDetails.hotelName !== 'Hotel'
                  ? hotelDetails.hotelName
                  : '') ||
                bookingData?.hotelName ||
                'Hotel',
              hotelAddress:
                data.bookingDetails?.hotelAddress ||
                providerAddress ||
                hotelDetails.hotelAddress ||
                bookingData?.hotelAddress ||
                '',
              hotelCity:
                data.bookingDetails?.hotelCity ||
                providerHotel.cityCode ||
                providerHotel.address?.cityName ||
                hotelDetails.hotelCity ||
                bookingData?.hotelCity ||
                '',
              hotelCountry:
                data.bookingDetails?.hotelCountry ||
                providerHotel.countryCode ||
                hotelDetails.hotelCountry ||
                bookingData?.hotelCountry ||
                '',
              checkInDate:
                data.bookingDetails?.checkInDate ||
                bookingData?.checkInDate ||
                providerOffer.checkInDate ||
                '',
              checkOutDate:
                data.bookingDetails?.checkOutDate ||
                bookingData?.checkOutDate ||
                providerOffer.checkOutDate ||
                '',
              roomType:
                data.bookingDetails?.roomType ||
                providerRoomDesc ||
                providerRoom.type ||
                (hotelDetails.roomType && hotelDetails.roomType !== 'F1D'
                  ? hotelDetails.roomType
                  : '') ||
                bookingData?.roomType ||
                'Standard Room',
              boardType:
                data.bookingDetails?.boardType ||
                hotelDetails.boardType ||
                bookingData?.boardType ||
                'Room Only',
              numberOfRooms:
                data.bookingDetails?.numberOfRooms ||
                bookingData?.totalRooms ||
                providerOffer.roomQuantity ||
                hotelDetails.numberOfRooms ||
                1,
              guests:
                data.bookingDetails?.guests ||
                providerOffer.guests?.adults ||
                (Array.isArray(bookingData?.guests) ? bookingData.guests.length : bookingData?.guests) ||
                1,
              hotelRating:
                data.bookingDetails?.hotelRating ||
                hotelDetails.hotelRating ||
                bookingData?.hotelRating ||
                null,
              hotelPhone:
                data.bookingDetails?.hotelPhone ||
                providerHotel.phone ||
                hotelDetails.hotelPhone ||
                bookingData?.hotelPhone ||
                '',
              hotelCheckInTime:
                data.bookingDetails?.hotelCheckInTime ||
                providerOffer.policies?.checkInOut?.checkIn ||
                hotelDetails.hotelCheckInTime ||
                '15:00',
              hotelCheckOutTime:
                data.bookingDetails?.hotelCheckOutTime ||
                providerOffer.policies?.checkInOut?.checkOut ||
                hotelDetails.hotelCheckOutTime ||
                '12:00',
              hotelOfferId:
                data.bookingDetails?.hotelOfferId ||
                providerOffer.id ||
                bookingData?.offerId ||
                bookingData?.hotelOfferId ||
                'N/A',
            } as any;
    
            this.logger.log(`✅ Hotel data extracted from provider:`, {
              hotelName: data.bookingDetails.hotelName,
              address: data.bookingDetails.hotelAddress,
              city: data.bookingDetails.hotelCity,
              country: data.bookingDetails.hotelCountry,
              roomType: data.bookingDetails.roomType,
              boardType: data.bookingDetails.boardType,
              numberOfRooms: data.bookingDetails.numberOfRooms,
              guests: data.bookingDetails.guests,
              checkIn: data.bookingDetails.checkInDate,
              checkOut: data.bookingDetails.checkOutDate,
            });
          }

      this.logger.log(`📧 Email data summary for ${data.bookingReference}:`, {
        productType: data.productType,
        provider: data.provider,
        customerName: data.customerName,
        bookingDetails: {
          origin: data.bookingDetails?.origin,
          destination: data.bookingDetails?.destination,
          airline: data.bookingDetails?.airlineName,
          hotel: data.bookingDetails?.hotelName,
          carProvider: data.bookingDetails?.carProvider,
        },
      });

      const subject = `Booking Confirmed - ${data.bookingReference}`;
      const html = this.getBookingConfirmationEmailTemplate(data);

      const result = await this.resend.emails.send({
        from: this.fromEmail,
        to: data.to,
        subject,
        html,
      });

      this.logger.log(`✅ Booking confirmation email sent to ${data.to} for booking ${data.bookingReference}`);
      if (result?.error) {
        this.logger.error(`❌ Resend API error: ${result.error.message}`);
      }
    } catch (error) {
      this.logger.error(`❌ Failed to send booking confirmation email to ${data.to}:`, error);
    }
  }

  async sendPaymentReceiptEmail(data: PaymentReceiptEmailData): Promise<void> {
    try {
      const subject = `Payment Receipt - ${data.bookingReference}`;
      const html = this.getPaymentReceiptEmailTemplate(data);
      await this.resend.emails.send({ from: this.fromEmail, to: data.to, subject, html });
      this.logger.log(`Payment receipt email sent to ${data.to} for booking ${data.bookingReference}`);
    } catch (error) {
      this.logger.error(`Failed to send payment receipt email to ${data.to}:`, error);
    }
  }

  async sendContactConfirmationEmail(data: ContactConfirmationEmailData): Promise<void> {
    try {
      const subject = 'We received your message - Ebony Bruce Travels';
      const html = this.getContactConfirmationEmailTemplate(data);
      await this.resend.emails.send({ from: this.fromEmail, to: data.to, subject, html });
      this.logger.log(`Contact confirmation email sent to ${data.to}`);
    } catch (error) {
      this.logger.error(`Failed to send contact confirmation to ${data.to}:`, error);
    }
  }

  async sendBookingFailureEmail(data: BookingFailureEmailData): Promise<void> {
    try {
      const subject = `Action Required: Issue with Booking ${data.bookingReference}`;
      const html = this.getBookingFailureEmailTemplate(data);
      await this.resend.emails.send({ from: this.fromEmail, to: data.to, subject, html });
      this.logger.log(`Booking failure email sent to ${data.to} for booking ${data.bookingReference}`);
    } catch (error) {
      this.logger.error(`Failed to send booking failure email to ${data.to}:`, error);
    }
  }

  async sendContactSubmissionNotification(data: ContactSubmissionNotificationData): Promise<void> {
    if (!data.to || data.to.length === 0) return;
    try {
      const subject = `[Contact Us] New submission: ${data.serviceInterestedIn} - ${data.submitterName}`;
      const html = this.getContactSubmissionNotificationTemplate(data);
      for (const to of data.to) {
        await this.resend.emails.send({ from: this.fromEmail, to: to.trim(), subject, html });
      }
      this.logger.log(`Contact submission notification sent to ${data.to.length} admin(s)`);
    } catch (error) {
      this.logger.error('Failed to send contact submission notification to admin:', error);
    }
  }

  // ==================== TEMPLATE METHODS ====================

  private getBookingFailureEmailTemplate(data: BookingFailureEmailData): string {
    const productTypeLabel =
      data.productType === 'HOTEL' ? 'Hotel'
      : data.productType === 'FLIGHT_INTERNATIONAL' || data.productType === 'FLIGHT_DOMESTIC' ? 'Flight'
      : data.productType === 'CAR_RENTAL' ? 'Car Rental'
      : 'Booking';

    return `
      <!DOCTYPE html>
      <html>
        <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Issue with your Booking</title></head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background-color: #f4f4f4; padding: 20px; text-align: center; margin-bottom: 20px;">
            <h1 style="color: #2c3e50; margin: 0;">Ebony Bruce Travels</h1>
          </div>
          <div style="background-color: #fff; padding: 20px; border: 1px solid #ddd;">
            <h2 style="color: #2c3e50; border-bottom: 2px solid #e74c3c; padding-bottom: 10px;">Important Update Regarding Your Booking</h2>
            <p>Dear ${data.customerName || 'Valued Customer'},</p>
            <p>We successfully received your payment of <strong>${data.currency.toUpperCase()} ${(data.amount / 100).toFixed(2)}</strong> for booking reference <strong>${data.bookingReference}</strong>.</p>
            <div style="background-color: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0;">
              <h3 style="margin-top: 0; color: #856404;">Action Required</h3>
              <p>Unfortunately, we encountered an unexpected issue while securing your ${productTypeLabel.toLowerCase()} reservation with the provider.</p>
              <p><strong>Your payment is safe.</strong> Our support team has been automatically notified and is currently looking into this issue.</p>
            </div>
            <p>We will either manually secure this booking for you, or issue a full and immediate refund back to your original payment method. We will contact you shortly with an update.</p>
            <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
              <p>We sincerely apologize for the inconvenience. If you have any immediate questions, please reply directly to this email.</p>
              <p style="margin-top: 20px;">Best regards,<br><strong>The Ebony Bruce Travels Support Team</strong></p>
            </div>
          </div>
          <div style="text-align: center; margin-top: 20px; color: #666; font-size: 12px;">
            <p>This is an automated priority notification.</p>
          </div>
        </body>
      </html>
    `;
  }

  private getContactConfirmationEmailTemplate(data: ContactConfirmationEmailData): string {
    return `
      <!DOCTYPE html>
      <html>
        <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>We received your message</title></head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background-color: #f4f4f4; padding: 20px; text-align: center; margin-bottom: 20px;">
            <h1 style="color: #2c3e50; margin: 0;">Ebony Bruce Travels</h1>
          </div>
          <div style="background-color: #fff; padding: 20px; border: 1px solid #ddd;">
            <h2 style="color: #2c3e50; border-bottom: 2px solid #3498db; padding-bottom: 10px;">We received your message</h2>
            <p>Dear ${data.customerName || 'Valued Customer'},</p>
            <p>Thank you for getting in touch. We have received your enquiry regarding <strong>${data.serviceInterestedIn}</strong>.</p>
            <p>Our team will review your message and get back to you as soon as possible, usually within 1–2 business days.</p>
            <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
              <p>If you have any urgent questions, please call us or reply to this email.</p>
              <p style="margin-top: 20px;">Best regards,<br><strong>The Ebony Bruce Travels Team</strong></p>
            </div>
          </div>
          <div style="text-align: center; margin-top: 20px; color: #666; font-size: 12px;">
            <p>This is an automated confirmation.</p>
          </div>
        </body>
      </html>
    `;
  }

  private getContactSubmissionNotificationTemplate(data: ContactSubmissionNotificationData): string {
    const phoneLine = data.submitterPhone ? `<p style="margin: 5px 0;"><strong>Phone:</strong> ${data.submitterPhone}</p>` : '';
    const submittedAtStr = data.submittedAt.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
    return `
      <!DOCTYPE html>
      <html>
        <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>New Contact Us submission</title></head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background-color: #fff3cd; padding: 15px; text-align: center; margin-bottom: 20px;">
            <h1 style="color: #856404; margin: 0;">New Contact Us submission</h1>
          </div>
          <div style="background-color: #fff; padding: 20px; border: 1px solid #ddd;">
            <p>A new message was submitted via the Contact Us form.</p>
            <div style="background-color: #f9f9f9; padding: 15px; margin: 20px 0; border-radius: 5px;">
              <h3 style="margin-top: 0;">From</h3>
              <p style="margin: 5px 0;"><strong>Name:</strong> ${data.submitterName}</p>
              <p style="margin: 5px 0;"><strong>Email:</strong> ${data.submitterEmail}</p>
              ${phoneLine}
              <p style="margin: 5px 0;"><strong>Service:</strong> ${data.serviceInterestedIn}</p>
              <p style="margin: 5px 0;"><strong>Submitted:</strong> ${submittedAtStr}</p>
              <p style="margin: 5px 0;"><strong>Submission ID:</strong> ${data.submissionId}</p>
            </div>
            <div style="background-color: #e8f4f8; border-left: 4px solid #3498db; padding: 15px; margin: 20px 0;">
              <h3 style="margin-top: 0;">Message</h3>
              <p style="white-space: pre-wrap; margin: 0;">${(data.message || '').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</p>
            </div>
          </div>
        </body>
      </html>
    `;
  }

  private getCancellationEmailTemplate(data: CancellationEmailData): string {
    const refundSection = data.hasAirlineCredits
      ? `<div style="background-color: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0;">
          <h3 style="margin-top: 0; color: #856404;">Airline Credits Issued</h3>
          <p>Instead of a cash refund, the airline has issued travel credits (vouchers) for your booking.</p>
          ${data.airlineCredits && data.airlineCredits.length > 0
            ? `<ul>${data.airlineCredits.map((credit) => `<li><strong>Credit Code:</strong> ${credit.code || 'N/A'}<br><strong>Amount:</strong> ${credit.amount} ${credit.amount_currency}<br><strong>Airline:</strong> ${credit.airline_iata_code || 'N/A'}</li>`).join('')}</ul>`
            : ''}
        </div>`
      : data.refundAmount
        ? `<div style="background-color: #d1ecf1; border-left: 4px solid #0c5460; padding: 15px; margin: 20px 0;">
            <h3 style="margin-top: 0; color: #0c5460;">Refund Information</h3>
            <p><strong>Refund Amount:</strong> ${data.refundAmount} ${data.refundCurrency || ''}</p>
            <p>Your refund will be processed to your original payment method. Please allow 5-10 business days.</p>
          </div>`
        : `<div style="background-color: #f8d7da; border-left: 4px solid #721c24; padding: 15px; margin: 20px 0;"><p><strong>Note:</strong> This booking was non-refundable. No refund will be issued.</p></div>`;

    return `
      <!DOCTYPE html>
      <html>
        <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Booking Cancellation Confirmation</title></head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background-color: #f4f4f4; padding: 20px; text-align: center; margin-bottom: 20px;">
            <h1 style="color: #2c3e50; margin: 0;">Ebony Bruce Travels</h1>
          </div>
          <div style="background-color: #fff; padding: 20px; border: 1px solid #ddd;">
            <h2 style="color: #2c3e50; border-bottom: 2px solid #3498db; padding-bottom: 10px;">Booking Cancellation Confirmation</h2>
            <p>Dear ${data.customerName || 'Valued Customer'},</p>
            <p>We're writing to confirm that your booking has been cancelled.</p>
            <div style="background-color: #f9f9f9; padding: 15px; margin: 20px 0; border-radius: 5px;">
              <p style="margin: 5px 0;"><strong>Booking Reference:</strong> ${data.bookingReference}</p>
              <p style="margin: 5px 0;"><strong>Cancellation Date:</strong> ${data.cancellationDate.toLocaleDateString()}</p>
            </div>
            ${refundSection}
            <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
              <p>If you have any questions or need assistance, please don't hesitate to contact our support team.</p>
              <p style="margin-top: 20px;">Best regards,<br><strong>The Ebony Bruce Travels Team</strong></p>
            </div>
          </div>
        </body>
      </html>
    `;
  }

  private getRefundEmailTemplate(data: RefundEmailData): string {
    return `
      <!DOCTYPE html>
      <html>
        <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Refund Processed</title></head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background-color: #f4f4f4; padding: 20px; text-align: center; margin-bottom: 20px;">
            <h1 style="color: #2c3e50; margin: 0;">Ebony Bruce Travels</h1>
          </div>
          <div style="background-color: #fff; padding: 20px; border: 1px solid #ddd;">
            <h2 style="color: #2c3e50; border-bottom: 2px solid #27ae60; padding-bottom: 10px;">Refund Processed</h2>
            <p>Dear ${data.customerName || 'Valued Customer'},</p>
            <p>We're pleased to inform you that your refund has been processed.</p>
            <div style="background-color: #d4edda; border-left: 4px solid #27ae60; padding: 15px; margin: 20px 0;">
              <h3 style="margin-top: 0; color: #155724;">Refund Details</h3>
              <p style="margin: 5px 0;"><strong>Booking Reference:</strong> ${data.bookingReference}</p>
              <p style="margin: 5px 0;"><strong>Refund Amount:</strong> ${data.refundAmount} ${data.refundCurrency}</p>
              <p style="margin: 5px 0;"><strong>Refund Date:</strong> ${data.refundDate.toLocaleDateString()}</p>
            </div>
            <p>Please allow 5-10 business days for the funds to appear in your account.</p>
            <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
              <p style="margin-top: 20px;">Best regards,<br><strong>The Ebony Bruce Travels Team</strong></p>
            </div>
          </div>
        </body>
      </html>
    `;
  }

  private getAirlineChangeEmailTemplate(data: AirlineChangeEmailData): string {
    const actionSection = data.actionRequired
      ? `<div style="background-color: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0;">
          <h3 style="margin-top: 0; color: #856404;">Action Required</h3>
          <p>Please review the changes to your flight and take necessary action through your booking dashboard.</p>
        </div>`
      : '';

    return `
      <!DOCTYPE html>
      <html>
        <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Flight Update</title></head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background-color: #f4f4f4; padding: 20px; text-align: center; margin-bottom: 20px;">
            <h1 style="color: #2c3e50; margin: 0;">Ebony Bruce Travels</h1>
          </div>
          <div style="background-color: #fff; padding: 20px; border: 1px solid #ddd;">
            <h2 style="color: #2c3e50; border-bottom: 2px solid #e74c3c; padding-bottom: 10px;">Flight Update</h2>
            <p>Dear ${data.customerName || 'Valued Customer'},</p>
            <p>The airline has made changes to your flight booking.</p>
            <div style="background-color: #f9f9f9; padding: 15px; margin: 20px 0; border-radius: 5px;">
              <p style="margin: 5px 0;"><strong>Booking Reference:</strong> ${data.bookingReference}</p>
            </div>
            ${actionSection}
            <div style="background-color: #f8f9fa; padding: 15px; margin: 20px 0; border-radius: 5px;">
              <h3 style="margin-top: 0;">Change Details</h3>
              <pre style="white-space: pre-wrap; font-family: Arial, sans-serif;">${JSON.stringify(data.changeDetails, null, 2)}</pre>
            </div>
            <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
              <p style="margin-top: 20px;">Best regards,<br><strong>The Ebony Bruce Travels Team</strong></p>
            </div>
          </div>
        </body>
      </html>
    `;
  }

  private getRegistrationEmailTemplate(data: RegistrationEmailData): string {
    return `
      <!DOCTYPE html>
      <html>
        <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Welcome to Ebony Bruce Travels</title></head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background-color: #f4f4f4; padding: 20px; text-align: center; margin-bottom: 20px;">
            <h1 style="color: #2c3e50; margin: 0;">Ebony Bruce Travels</h1>
          </div>
          <div style="background-color: #fff; padding: 20px; border: 1px solid #ddd;">
            <h2 style="color: #2c3e50; border-bottom: 2px solid #3498db; padding-bottom: 10px;">Welcome to Ebony Bruce Travels!</h2>
            <p>Dear ${data.customerName || 'Valued Customer'},</p>
            <p>Thank you for creating an account with Ebony Bruce Travels! We're excited to have you on board.</p>
            <div style="background-color: #d4edda; border-left: 4px solid #27ae60; padding: 15px; margin: 20px 0;">
              <h3 style="margin-top: 0; color: #155724;">Your Account Details</h3>
              <p style="margin: 5px 0;"><strong>Email:</strong> ${data.email}</p>
            </div>
            <p>You can now:</p>
            <ul>
              <li>Search and book flights, hotels, and car rentals</li>
              <li>Manage your bookings from your dashboard</li>
              <li>Receive exclusive travel deals and promotions</li>
              <li>Track your booking status in real-time</li>
            </ul>
            ${data.verificationUrl ? `
            <div style="background-color: #d1ecf1; border-left: 4px solid #0c5460; padding: 15px; margin: 20px 0;">
              <h3 style="margin-top: 0; color: #0c5460;">Verify Your Email</h3>
              <p>Please verify your email address to complete your registration.</p>
              <div style="text-align: center; margin: 20px 0;">
                <a href="${data.verificationUrl}" style="display: inline-block; background-color: #0c5460; color: #fff; padding: 12px 30px; text-decoration: none; border-radius: 5px; font-weight: bold;">Verify Email Address</a>
              </div>
              <p style="font-size: 12px; color: #666;">Or copy and paste this link into your browser: ${data.verificationUrl}</p>
            </div>` : ''}
            <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
              <p style="margin-top: 20px;">Best regards,<br><strong>The Ebony Bruce Travels Team</strong></p>
            </div>
          </div>
        </body>
      </html>
    `;
  }

  private getLoginNotificationEmailTemplate(data: LoginNotificationEmailData): string {
    const loginTime = data.loginTime.toLocaleString('en-US', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZoneName: 'short',
    });

    return `
      <!DOCTYPE html>
      <html>
        <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>New Sign-In Detected</title></head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background-color: #f4f4f4; padding: 20px; text-align: center; margin-bottom: 20px;">
            <h1 style="color: #2c3e50; margin: 0;">Ebony Bruce Travels</h1>
          </div>
          <div style="background-color: #fff; padding: 20px; border: 1px solid #ddd;">
            <h2 style="color: #2c3e50; border-bottom: 2px solid #e74c3c; padding-bottom: 10px;">New Sign-In Detected</h2>
            <p>Dear ${data.customerName || 'Valued Customer'},</p>
            <p>We detected a new sign-in to your Ebony Bruce Travels account.</p>
            <div style="background-color: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0;">
              <h3 style="margin-top: 0; color: #856404;">Sign-In Details</h3>
              <p style="margin: 5px 0;"><strong>Time:</strong> ${loginTime}</p>
              ${data.ipAddress ? `<p style="margin: 5px 0;"><strong>IP Address:</strong> ${data.ipAddress}</p>` : ''}
              ${data.userAgent ? `<p style="margin: 5px 0;"><strong>Device:</strong> ${data.userAgent}</p>` : ''}
            </div>
            <div style="background-color: #f8d7da; border-left: 4px solid #dc3545; padding: 15px; margin: 20px 0;">
              <h3 style="margin-top: 0; color: #721c24;">Was this you?</h3>
              <p>If you recognize this sign-in, no action is needed.</p>
              <p><strong>If you did NOT initiate this sign-in, please change your password immediately.</strong></p>
            </div>
            <div style="text-align: center; margin: 30px 0;">
              <a href="${data.changePasswordUrl}" style="display: inline-block; background-color: #dc3545; color: #fff; padding: 12px 30px; text-decoration: none; border-radius: 5px; font-weight: bold;">Change Password</a>
            </div>
            <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
              <p style="margin-top: 20px;">Best regards,<br><strong>The Ebony Bruce Travels Security Team</strong></p>
            </div>
          </div>
        </body>
      </html>
    `;
  }

  private getPasswordResetEmailTemplate(data: PasswordResetEmailData): string {
    return `
      <!DOCTYPE html>
      <html>
        <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Reset Your Password</title></head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background-color: #f4f4f4; padding: 20px; text-align: center; margin-bottom: 20px;">
            <h1 style="color: #2c3e50; margin: 0;">Ebony Bruce Travels</h1>
          </div>
          <div style="background-color: #fff; padding: 20px; border: 1px solid #ddd;">
            <h2 style="color: #2c3e50; border-bottom: 2px solid #e74c3c; padding-bottom: 10px;">Reset Your Password</h2>
            <p>Dear ${data.customerName || 'Valued Customer'},</p>
            <p>We received a request to reset your password for your Ebony Bruce Travels account.</p>
            <div style="background-color: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0;">
              <p><strong>This link will expire in ${data.expiresIn}.</strong></p>
              <p>If you did not request a password reset, please ignore this email.</p>
            </div>
            <div style="text-align: center; margin: 30px 0;">
              <a href="${data.resetUrl}" style="display: inline-block; background-color: #e74c3c; color: #fff; padding: 12px 30px; text-decoration: none; border-radius: 5px; font-weight: bold;">Reset Password</a>
            </div>
            <p style="font-size: 12px; color: #666;">Or copy and paste this link into your browser: ${data.resetUrl}</p>
            <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
              <p style="margin-top: 20px;">Best regards,<br><strong>The Ebony Bruce Travels Security Team</strong></p>
            </div>
          </div>
        </body>
      </html>
    `;
  }

  private getBookingConfirmationEmailTemplate(data: BookingConfirmationEmailData): string {
    const productTypeLabel = data.productType === 'HOTEL' ? 'Hotel'
      : data.productType === 'FLIGHT_INTERNATIONAL' || data.productType === 'FLIGHT_DOMESTIC' ? 'Flight'
      : data.productType === 'CAR_RENTAL' ? 'Car Rental'
      : 'Booking';

    const passengerName = data.passengerDetails?.name || data.customerName || 'Valued Customer';
    const passengerEmail = data.passengerDetails?.email || 'N/A';
    const passengerPhone = data.passengerDetails?.phone || 'N/A';
    const passengerAddress = data.passengerDetails?.address || '';
    const passengerCity = data.passengerDetails?.city || '';
    const passengerCountry = data.passengerDetails?.country || '';
    const otherPassengers = data.otherPassengers || [];

    const origin = data.bookingDetails?.origin || 'N/A';
    const destination = data.bookingDetails?.destination || 'N/A';
    const departureDate = data.bookingDetails?.departureDate || '';
    const arrivalDate = data.bookingDetails?.arrivalDate || '';
    const airlineName = data.bookingDetails?.airlineName || '';
    const flightNumber = data.bookingDetails?.flightNumber || '';
    const cabinClass = data.bookingDetails?.cabinClass || 'Economy';
    const bookingClass = data.bookingDetails?.bookingClass || 'Economy';
    const stops = data.bookingDetails?.stops || 0;

    const hotelName = data.bookingDetails?.hotelName || '';
    const hotelAddress = data.bookingDetails?.hotelAddress || '';
    const hotelCity = data.bookingDetails?.hotelCity || '';
    const hotelCountry = data.bookingDetails?.hotelCountry || '';
    const hotelRating = data.bookingDetails?.hotelRating || null;
    const hotelCheckInTime = data.bookingDetails?.hotelCheckInTime || '15:00';
    const hotelCheckOutTime = data.bookingDetails?.hotelCheckOutTime || '12:00';
    const hotelPhone = data.bookingDetails?.hotelPhone || '';
    const roomType = data.bookingDetails?.roomType || 'Standard Room';
    const numberOfRooms = data.bookingDetails?.numberOfRooms || 1;
    const boardType = data.bookingDetails?.boardType || 'Room Only';
    const guests = data.bookingDetails?.guests || 1;

    const passengerSection = `
      <div style="background-color: #f0f7ff; padding: 15px; margin: 20px 0; border-radius: 5px; border-left: 4px solid #3498db;">
      <h3 style="margin-top: 0; color: #2c3e50;">${emailIcon(EMAIL_ICONS.user, 'Passenger')}Passenger Details</h3>
        <table style="width: 100%; border-collapse: collapse;">
          <tr><td style="padding: 6px 0; font-weight: bold; width: 35%;">Lead Passenger:</td><td style="padding: 6px 0; width: 65%; color: #2c3e50; font-weight: 500;">${passengerName}</td></tr>
          <tr><td style="padding: 6px 0; font-weight: bold;">Email:</td><td style="padding: 6px 0;">${passengerEmail}</td></tr>
          <tr><td style="padding: 6px 0; font-weight: bold;">Phone:</td><td style="padding: 6px 0;">${passengerPhone}</td></tr>
          ${passengerAddress ? `<tr><td style="padding: 6px 0; font-weight: bold;">Address:</td><td style="padding: 6px 0;">${passengerAddress}${passengerCity ? `, ${passengerCity}` : ''}${passengerCountry ? `, ${passengerCountry}` : ''}</td></tr>` : ''}
          ${otherPassengers.length > 0 ? `<tr><td style="padding: 6px 0; font-weight: bold; vertical-align: top;">Other Passengers:</td><td style="padding: 6px 0;">${otherPassengers.join(', ')}</td></tr>` : ''}
        </table>
      </div>
    `;

    const isFlight = data.bookingDetails?.origin && data.bookingDetails?.destination;
    const flightDetailsSection = isFlight ? `
      <div style="background-color: #f9f9f9; padding: 15px; margin: 20px 0; border-radius: 5px; border-left: 4px solid #3498db;">
      <h3 style="margin-top: 0; color: #2c3e50;">${emailIcon(EMAIL_ICONS.plane, 'Flight')}Flight Details</h3>
        <table style="width: 100%; border-collapse: collapse;">
          ${airlineName ? `<tr><td style="padding: 8px 0; font-weight: bold; width: 35%;">Airline:</td><td style="padding: 8px 0; width: 65%; color: #2c3e50; font-weight: 500;">${airlineName}</td></tr>` : ''}
          ${flightNumber ? `<tr><td style="padding: 8px 0; font-weight: bold;">Flight Number:</td><td style="padding: 8px 0;">${flightNumber}</td></tr>` : ''}
          ${data.bookingDetails?.isMultiCity && data.bookingDetails?.allSegments?.length > 0 ? `
            <tr><td style="padding: 8px 0; font-weight: bold; vertical-align: top;">Route (Multi-City):</td>
            <td style="padding: 8px 0;">
              ${data.bookingDetails.allSegments.map((seg: any, idx: number) => `
                <div style="margin-bottom: 5px; padding: 5px; background: #fff; border-radius: 4px; border: 1px solid #eee;">
                  <strong>${idx + 1}.</strong> ${seg.from || 'N/A'} → ${seg.to || 'N/A'}
                  ${seg.date ? `<br><span style="font-size: 11px; color: #666;">${new Date(seg.date).toLocaleDateString()}</span>` : ''}
                  ${seg.airline ? `<br><span style="font-size: 11px; color: #666;">${seg.airline} ${seg.flightNumber ? `• Flight ${seg.flightNumber}` : ''}</span>` : ''}
                </div>
              `).join('')}
            </td></tr>
          ` : `
            <tr><td style="padding: 8px 0; font-weight: bold;">Route:</td><td style="padding: 8px 0; font-weight: 500;">${origin} → ${destination}</td></tr>
            ${departureDate ? `<tr><td style="padding: 8px 0; font-weight: bold;">Departure Date:</td><td style="padding: 8px 0;">${new Date(departureDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</td></tr>` : ''}
            ${departureDate ? `<tr><td style="padding: 8px 0; font-weight: bold;">Departure Time:</td><td style="padding: 8px 0;">${new Date(departureDate).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</td></tr>` : ''}
            ${arrivalDate ? `<tr><td style="padding: 8px 0; font-weight: bold;">Arrival Date:</td><td style="padding: 8px 0;">${new Date(arrivalDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</td></tr>` : ''}
            ${arrivalDate ? `<tr><td style="padding: 8px 0; font-weight: bold;">Arrival Time:</td><td style="padding: 8px 0;">${new Date(arrivalDate).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</td></tr>` : ''}
          `}
          ${cabinClass ? `<tr><td style="padding: 8px 0; font-weight: bold;">Cabin Class:</td><td style="padding: 8px 0;">${cabinClass}</td></tr>` : ''}
          ${bookingClass ? `<tr><td style="padding: 8px 0; font-weight: bold;">Booking Class:</td><td style="padding: 8px 0;">${bookingClass}</td></tr>` : ''}
          <tr><td style="padding: 8px 0; font-weight: bold;">Stops:</td><td style="padding: 8px 0;">${stops === 0 ? 'Direct' : stops === 1 ? '1 stop' : `${stops} stops`}</td></tr>
        </table>
      </div>
    ` : '';

    const isHotel = data.bookingDetails?.hotelName;
    const hotelDetailsSection = isHotel ? `
      <div style="background-color: #f9f9f9; padding: 15px; margin: 20px 0; border-radius: 5px; border-left: 4px solid #e67e22;">
      <h3 style="margin-top: 0; color: #2c3e50;">${emailIcon(EMAIL_ICONS.hotel, 'Hotel')}Hotel Details</h3>
        <table style="width: 100%; border-collapse: collapse;">
          <tr><td style="padding: 8px 0; font-weight: bold; width: 35%;">Hotel Name:</td><td style="padding: 8px 0; width: 65%; color: #2c3e50; font-weight: 500;">${hotelName}</td></tr>
          ${hotelRating ? `<tr><td style="padding: 8px 0; font-weight: bold;">Rating:</td><td style="padding: 8px 0;">${'⭐'.repeat(Math.round(hotelRating))} ${hotelRating}/5</td></tr>` : ''}
          ${hotelAddress ? `<tr><td style="padding: 8px 0; font-weight: bold;">Address:</td><td style="padding: 8px 0;">${hotelAddress}</td></tr>` : ''}
          ${hotelCity && hotelCountry ? `<tr><td style="padding: 8px 0; font-weight: bold;">Location:</td><td style="padding: 8px 0;">${hotelCity}, ${hotelCountry}</td></tr>` : ''}
          ${hotelPhone ? `<tr><td style="padding: 8px 0; font-weight: bold;">Phone:</td><td style="padding: 8px 0;">${hotelPhone}</td></tr>` : ''}
          ${roomType ? `<tr><td style="padding: 8px 0; font-weight: bold;">Room Type:</td><td style="padding: 8px 0;">${roomType}</td></tr>` : ''}
          ${boardType ? `<tr><td style="padding: 8px 0; font-weight: bold;">Board Type:</td><td style="padding: 8px 0;">${boardType}</td></tr>` : ''}
          ${numberOfRooms ? `<tr><td style="padding: 8px 0; font-weight: bold;">Number of Rooms:</td><td style="padding: 8px 0;">${numberOfRooms}</td></tr>` : ''}
          ${guests ? `<tr><td style="padding: 8px 0; font-weight: bold;">Total Guests:</td><td style="padding: 8px 0;">${guests}</td></tr>` : ''}
          ${data.bookingDetails?.checkInDate ? `<tr><td style="padding: 8px 0; font-weight: bold;">Check-in:</td><td style="padding: 8px 0;">${new Date(data.bookingDetails.checkInDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} ${hotelCheckInTime ? `(from ${hotelCheckInTime})` : ''}</td></tr>` : ''}
          ${data.bookingDetails?.checkOutDate ? `<tr><td style="padding: 8px 0; font-weight: bold;">Check-out:</td><td style="padding: 8px 0;">${new Date(data.bookingDetails.checkOutDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} ${hotelCheckOutTime ? `(until ${hotelCheckOutTime})` : ''}</td></tr>` : ''}
        </table>
      </div>
    ` : '';

       // ============ CAR RENTAL DETAILS SECTION ============
       const isCarRentalEmail = data.productType === 'CAR_RENTAL';
       const carDetailsSection = isCarRentalEmail ? `
         <div style="background-color: #f9f9f9; padding: 15px; margin: 20px 0; border-radius: 5px; border-left: 4px solid #10b981;">
         <h3 style="margin-top: 0; color: #2c3e50;">${emailIcon(EMAIL_ICONS.car, 'Car Transfer')}Car Transfer Details</h3>
           <table style="width: 100%; border-collapse: collapse;">
             ${data.bookingDetails?.pickupLocation ? `
               <tr>
                 <td style="padding: 8px 0; font-weight: bold; width: 35%;">Pickup Location:</td>
                 <td style="padding: 8px 0; width: 65%; color: #2c3e50; font-weight: 500;">${data.bookingDetails.pickupLocation}</td>
               </tr>` : ''}
             ${data.bookingDetails?.pickupDateTime && data.bookingDetails.pickupDateTime !== 'N/A' ? `
               <tr>
                 <td style="padding: 8px 0; font-weight: bold;">Pickup Date & Time:</td>
                 <td style="padding: 8px 0;">${new Date(data.bookingDetails.pickupDateTime).toLocaleString('en-GB', { dateStyle: 'full', timeStyle: 'short' })}</td>
               </tr>` : ''}
             ${data.bookingDetails?.dropoffLocation ? `
               <tr>
                 <td style="padding: 8px 0; font-weight: bold;">Dropoff Location:</td>
                 <td style="padding: 8px 0; color: #2c3e50; font-weight: 500;">${data.bookingDetails.dropoffLocation}</td>
               </tr>` : ''}
             ${data.bookingDetails?.dropoffDateTime && data.bookingDetails.dropoffDateTime !== 'N/A' ? `
               <tr>
                 <td style="padding: 8px 0; font-weight: bold;">Dropoff Date & Time:</td>
                 <td style="padding: 8px 0;">${new Date(data.bookingDetails.dropoffDateTime).toLocaleString('en-GB', { dateStyle: 'full', timeStyle: 'short' })}</td>
               </tr>` : ''}
             ${data.bookingDetails?.vehicleType && data.bookingDetails.vehicleType !== 'N/A' ? `
               <tr>
                 <td style="padding: 8px 0; font-weight: bold;">Vehicle / Transfer Type:</td>
                 <td style="padding: 8px 0;">${data.bookingDetails.vehicleType}</td>
               </tr>` : ''}
             ${(data.bookingDetails as any)?.transferType ? `
               <tr>
                 <td style="padding: 8px 0; font-weight: bold;">Transfer Type:</td>
                 <td style="padding: 8px 0;">${(data.bookingDetails as any).transferType}</td>
               </tr>` : ''}
             ${data.bookingDetails?.carProvider && data.bookingDetails.carProvider !== 'N/A' ? `
               <tr>
                 <td style="padding: 8px 0; font-weight: bold;">Provider:</td>
                 <td style="padding: 8px 0;">${data.bookingDetails.carProvider}</td>
               </tr>` : ''}
             ${(data.bookingDetails as any)?.flightNumber ? `
               <tr>
                 <td style="padding: 8px 0; font-weight: bold;">Flight Number:</td>
                 <td style="padding: 8px 0;">${(data.bookingDetails as any).flightNumber}</td>
               </tr>` : ''}
             ${(data.bookingDetails as any)?.airlineCode ? `
               <tr>
                 <td style="padding: 8px 0; font-weight: bold;">Airline Code:</td>
                 <td style="padding: 8px 0;">${(data.bookingDetails as any).airlineCode}</td>
               </tr>` : ''}
             ${data.bookingDetails?.seats && data.bookingDetails.seats !== 'N/A' ? `
               <tr>
                 <td style="padding: 8px 0; font-weight: bold;">Seats:</td>
                 <td style="padding: 8px 0;">${data.bookingDetails.seats}</td>
               </tr>` : ''}
             ${data.bookingDetails?.baggage && data.bookingDetails.baggage !== 'N/A' ? `
               <tr>
                 <td style="padding: 8px 0; font-weight: bold;">Baggage:</td>
                 <td style="padding: 8px 0;">${data.bookingDetails.baggage}</td>
               </tr>` : ''}
             ${data.bookingDetails?.offerId && data.bookingDetails.offerId !== 'N/A' ? `
               <tr>
                 <td style="padding: 8px 0; font-weight: bold;">Offer ID:</td>
                 <td style="padding: 8px 0; font-family: monospace;">${data.bookingDetails.offerId}</td>
               </tr>` : ''}
           </table>
         </div>
       ` : '';
   
       const detailsSection = isHotel
         ? hotelDetailsSection
         : isCarRentalEmail
           ? carDetailsSection
           : flightDetailsSection;

    const defaultNoShowWording = 'In case of no-show, the hotel may charge the full stay amount to the card used at booking. Our service fee is non-refundable once the booking is confirmed.';
    const noShowText = data.noShowWording || (data.productType === 'HOTEL' ? defaultNoShowWording : null);
    const hasHotelPolicy = data.productType === 'HOTEL' && (data.cancellationDeadline || data.cancellationPolicySummary || noShowText);
    const hotelPolicySection = hasHotelPolicy ? `
      <div style="background-color: #fff3cd; border-left: 4px solid #856404; padding: 15px; margin: 20px 0; border-radius: 5px;">
      <h3 style="margin-top: 0; color: #856404;">${emailIcon(EMAIL_ICONS.clipboard, 'Policy')}Cancellation & No-Show Policy</h3>
        ${data.cancellationDeadline ? `<p style="margin: 5px 0;"><strong>Cancellation deadline (UTC):</strong> ${typeof data.cancellationDeadline === 'string' ? data.cancellationDeadline : new Date(data.cancellationDeadline).toISOString().replace('T', ' ').slice(0, 19)} UTC</p>` : ''}
        ${data.cancellationPolicySummary ? `<p style="margin: 5px 0; margin-top: 8px;"><strong>Policy:</strong> ${data.cancellationPolicySummary}</p>` : ''}
        ${noShowText ? `<p style="margin: 10px 0 0 0;"><strong>No-show:</strong> ${noShowText}</p>` : ''}
      </div>
    ` : '';

    return `
      <!DOCTYPE html>
      <html>
        <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Booking Confirmed - ${data.bookingReference}</title></head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background-color: #f4f4f4; padding: 20px; text-align: center; margin-bottom: 20px; border-radius: 8px;">
            <h1 style="color: #2c3e50; margin: 0; font-size: 28px;">Ebony Bruce Travels</h1>
          </div>
          <div style="background-color: #fff; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
          <h2 style="color: #2c3e50; border-bottom: 2px solid #27ae60; padding-bottom: 10px; margin-top: 0;">${emailIcon(EMAIL_ICONS.party, 'Confirmed')}Booking Confirmed!</h2>
            <p>Dear ${data.customerName || 'Valued Customer'},</p>
            <p>We're excited to confirm that your ${productTypeLabel.toLowerCase()} booking has been successfully confirmed!</p>
            <div style="background-color: #d4edda; border-left: 4px solid #27ae60; padding: 15px; margin: 20px 0; border-radius: 5px;">
              <h3 style="margin-top: 0; color: #155724;">Booking Reference</h3>
              <p style="margin: 5px 0; font-size: 24px; font-weight: bold; color: #155724;">${data.bookingReference}</p>
              <p style="margin: 5px 0; font-size: 12px; color: #666;">Please keep this reference number for your records</p>
            </div>
            ${passengerSection}
            ${detailsSection}
            ${hotelPolicySection}
            <div style="background-color: #f9f9f9; padding: 15px; margin: 20px 0; border-radius: 5px;">
            <h3 style="margin-top: 0; color: #2c3e50;">${emailIcon(EMAIL_ICONS.money, 'Pricing')}Total Amount</h3>
              <table style="width: 100%; border-collapse: collapse;">
                <tr style="font-weight: bold; font-size: 18px;"><td style="padding: 12px 0; border-top: 2px solid #2c3e50;">Total:</td><td style="text-align: right; padding: 12px 0; border-top: 2px solid #2c3e50;">${data.pricing.currency} ${data.pricing.totalAmount.toFixed(2)}</td></tr>
              </table>
              </div>
              <div style="background-color: #d1ecf1; border-left: 4px solid #0c5460; padding: 15px; margin: 20px 0; border-radius: 5px;">
              <h3 style="margin-top: 0; color: #0c5460;">What's Next?</h3>
              <p>Your booking is confirmed and you should receive a separate payment receipt shortly.</p>
              <p>You can view your booking details and manage your reservation by logging into your account.</p>
            </div>
            <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
              <p>Thank you for choosing Ebony Bruce Travels!</p>
              <p style="margin-top: 20px;">Best regards,<br><strong>The Ebony Bruce Travels Team</strong></p>
            </div>
          </div>
          <div style="text-align: center; margin-top: 20px; color: #666; font-size: 12px;">
            <p>This is an automated email. Please do not reply to this message.</p>
            <p>Confirmation Date: ${data.confirmationDate.toLocaleString()}</p>
          </div>
        </body>
      </html>
    `;
  }

  private getPaymentReceiptEmailTemplate(data: PaymentReceiptEmailData): string {
    const productTypeLabel = data.productType === 'HOTEL' ? 'Hotel' : data.productType === 'FLIGHT_INTERNATIONAL' || data.productType === 'FLIGHT_DOMESTIC' ? 'Flight' : data.productType === 'CAR_RENTAL' ? 'Car Rental' : 'Booking';

    const bookingDetailsSection = data.bookingDetails
      ? data.bookingDetails.hotelName
        ? `<div style="background-color: #f9f9f9; padding: 15px; margin: 20px 0; border-radius: 5px;">
            <h3 style="margin-top: 0;">Booking Details</h3>
            <p style="margin: 5px 0;"><strong>Hotel:</strong> ${data.bookingDetails.hotelName}</p>
            ${data.bookingDetails.checkInDate ? `<p style="margin: 5px 0;"><strong>Check-in:</strong> ${new Date(data.bookingDetails.checkInDate).toLocaleDateString()}</p>` : ''}
            ${data.bookingDetails.checkOutDate ? `<p style="margin: 5px 0;"><strong>Check-out:</strong> ${new Date(data.bookingDetails.checkOutDate).toLocaleDateString()}</p>` : ''}
          </div>`
        : data.bookingDetails.origin && data.bookingDetails.destination
          ? `<div style="background-color: #f9f9f9; padding: 15px; margin: 20px 0; border-radius: 5px;">
              <h3 style="margin-top: 0;">Booking Details</h3>
              <p style="margin: 5px 0;"><strong>Route:</strong> ${data.bookingDetails.origin} → ${data.bookingDetails.destination}</p>
              ${data.bookingDetails.departureDate ? `<p style="margin: 5px 0;"><strong>Departure:</strong> ${new Date(data.bookingDetails.departureDate).toLocaleDateString()}</p>` : ''}
              ${data.bookingDetails.arrivalDate ? `<p style="margin: 5px 0;"><strong>Arrival:</strong> ${new Date(data.bookingDetails.arrivalDate).toLocaleDateString()}</p>` : ''}
            </div>`
          : ''
      : '';

    return `
      <!DOCTYPE html>
      <html>
        <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Payment Receipt</title></head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background-color: #f4f4f4; padding: 20px; text-align: center; margin-bottom: 20px;">
            <h1 style="color: #2c3e50; margin: 0;">Ebony Bruce Travels</h1>
          </div>
          <div style="background-color: #fff; padding: 20px; border: 1px solid #ddd;">
            <h2 style="color: #2c3e50; border-bottom: 2px solid #3498db; padding-bottom: 10px;">Payment Receipt</h2>
            <p>Dear ${data.customerName || 'Valued Customer'},</p>
            <p>Thank you for your payment. This email serves as your receipt for the ${productTypeLabel.toLowerCase()} booking.</p>
            <div style="background-color: #f9f9f9; padding: 15px; margin: 20px 0; border-radius: 5px;">
              <h3 style="margin-top: 0;">Payment Information</h3>
              <p style="margin: 5px 0;"><strong>Booking Reference:</strong> ${data.bookingReference}</p>
              <p style="margin: 5px 0;"><strong>Payment Intent ID:</strong> ${data.paymentIntentId}</p>
              <p style="margin: 5px 0;"><strong>Payment Date:</strong> ${data.paymentDate.toLocaleString()}</p>
              ${data.paymentMethod ? `<p style="margin: 5px 0;"><strong>Payment Method:</strong> ${data.paymentMethod}</p>` : ''}
            </div>
            ${bookingDetailsSection}
            <div style="background-color: #e8f4f8; border-left: 4px solid #3498db; padding: 15px; margin: 20px 0;">
              <h3 style="margin-top: 0; color: #0c5460;">Amount Paid</h3>
              <p style="font-size: 32px; font-weight: bold; color: #0c5460; margin: 10px 0;">${data.currency.toUpperCase()} ${(data.amount / 100).toFixed(2)}</p>
              <p style="font-size: 12px; color: #666; margin: 5px 0;">Payment processed successfully</p>
            </div>
            <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
              <p>Thank you for choosing Ebony Bruce Travels!</p>
              <p style="margin-top: 20px;">Best regards,<br><strong>The Ebony Bruce Travels Team</strong></p>
            </div>
          </div>
        </body>
      </html>
    `;
  }
}
import { Injectable, Logger, Inject, BadRequestException, GoneException, HttpException, HttpStatus } from '@nestjs/common';
import { WakanowService, WakanowBookRequest, WakanowPassengerDetail } from '@infrastructure/external-apis/wakanow/wakanow.service';
import { BookingRepository } from '@domains/booking/repositories/booking.repository';
import { BOOKING_REPOSITORY } from '@domains/booking/repositories/booking.repository.token';
import { MarkupRepository } from '@infrastructure/database/repositories/markup.repository';
import { BookingStatus, PaymentStatus, ProductType, Provider } from '@prisma/client';
import { BookWakanowFlightDto } from '@presentation/booking/dto/wakanow-flights.dto';
import { MarkupCalculationService } from '@domains/markup/services/markup-calculation.service';

@Injectable()
export class BookWakanowFlightUseCase {
  private readonly logger = new Logger(BookWakanowFlightUseCase.name);
  private readonly DEFAULT_MARKUP_PERCENTAGE = 10;
  private readonly DEFAULT_SERVICE_FEE_PERCENTAGE = 5;
  private readonly MAX_RETRIES = 3;

  constructor(
    private readonly wakanowService: WakanowService,
    @Inject(BOOKING_REPOSITORY)
    private readonly bookingRepository: BookingRepository,
    private readonly markupRepository: MarkupRepository,
    private readonly markupCalculationService: MarkupCalculationService,
  ) {}

 
    async execute(dto: BookWakanowFlightDto, userId: string) {
   
      this.logger.log('🔍 DEBUG - Full DTO contents:', {
        bookingId: dto.bookingId,
        selectDataLength: dto.selectData?.length,
        hasBookingData: !!dto.bookingData,
        bookingDataKeys: dto.bookingData ? Object.keys(dto.bookingData) : [],
        originalShortTokenFromBookingData: dto.bookingData?.originalShortToken,
        originalShortTokenFromTopLevel: dto.originalShortToken,
        fullBookingData: dto.bookingData ? JSON.stringify(dto.bookingData) : 'null',
      });
    
      const { passengers, bookingId, selectData, targetCurrency = 'NGN', priceBreakdown, isMultiCity = false, allSegments = [] } = dto;
    
    this.logger.log(`📍 DTO received: isMultiCity=${isMultiCity}, segments=${allSegments.length}`);
    if (allSegments.length > 0) {
      this.logger.log(`📍 Segments: ${JSON.stringify(allSegments, null, 2)}`);
    }
  
    this.logger.log(`📝 Booking Wakanow flight. BookingId: ${bookingId}`);
    this.logger.log(`👤 UserId: ${userId}`);
    this.logger.log(`👤 Passengers: ${passengers.length}`);
    this.logger.log(`📋 SelectData length: ${selectData?.length || 0}`);
  
    this.validateRequiredFields(bookingId, selectData, passengers);
    this.validateSelectData(selectData);
    this.validatePriceBreakdown(priceBreakdown);
  
    const existingBooking = await this.bookingRepository.findByProviderBookingId(bookingId);
  
    if (existingBooking) {
      this.logger.log(`Booking ${bookingId} already exists, returning existing`);
      return this.buildExistingBookingResponse(existingBooking);
    }
  
    this.validatePassengers(passengers);
  
    // ✅ Normalize all passenger dates before sending to Wakanow
    const normalizedPassengers = passengers.map((p) => ({
      ...p,
      dateOfBirth: this.normalizeDate(p.dateOfBirth),
    }));
  
    normalizedPassengers.forEach((p, idx) => {
      this.logger.log(`🔍 Passenger ${idx + 1} normalized DOB: "${p.dateOfBirth}"`);
    });
  
    // ✅ Use the SelectData from the DTO directly (frontend already called /select)
    // The frontend has already called selectFlight() and got valid SelectData
    this.logger.log('✅ Using SelectData from DTO (frontend already called selectFlight)');
    const heldSelectData = selectData; 
  
    const initialWakanowPassengers: WakanowPassengerDetail[] = normalizedPassengers.map((p) => {
      const detail: any = {
        PassengerType: p.passengerType || 'Adult',
        FirstName: p.firstName,
        LastName: p.lastName,
        DateOfBirth: p.dateOfBirth,
        PhoneNumber: this.normalizePhone(p.phoneNumber),
        Email: p.email,
        Gender: this.normalizeGender(p.gender),
        Title: this.normalizeTitle(p.title),
      };

      // ✅ Use the customer's REAL address fields — no fake defaults
      if (p.address && p.address.trim().length > 0) {
        detail.Address = p.address.trim();
      }
      if (p.city && p.city.trim().length > 0) {
        detail.City = p.city.trim();
      }
      if (p.country && p.country.trim().length > 0) {
        detail.Country = p.country.trim();
      }
      if (p.countryCode && p.countryCode.trim().length > 0) {
        detail.CountryCode = p.countryCode.trim().toUpperCase();
      }
      if (p.postalCode && p.postalCode.trim().length > 0) {
        detail.PostalCode = p.postalCode.trim();
      }

      // Only include MiddleName when it has a value
      if (p.middleName && p.middleName.trim().length > 0) {
        detail.MiddleName = p.middleName;
      }

      // Only include passport fields when present — Wakanow rejects empty strings
      if (p.PassportNumber && p.PassportNumber.trim().length > 0) {
        detail.PassportNumber = p.PassportNumber;
      }
      if (p.ExpiryDate && p.ExpiryDate.trim().length > 0) {
        detail.ExpiryDate = p.ExpiryDate;
      }
      if (p.PassportIssuingAuthority && p.PassportIssuingAuthority.trim().length > 0) {
        detail.PassportIssuingAuthority = p.PassportIssuingAuthority;
      }
      if (p.PassportIssueCountryCode && p.PassportIssueCountryCode.trim().length > 0) {
        detail.PassportIssueCountryCode = p.PassportIssueCountryCode.trim().toUpperCase();
      }

      // IsWakapointRegister is not in Wakanow's /book sample — don't send it
      return detail;
    });
  
    const initialRequest: WakanowBookRequest = {
      PassengerDetails: initialWakanowPassengers,
      BookingItemModels: [
        {
         
          ProductType: 'Flight',
          BookingData: heldSelectData,
          BookingId: bookingId,
          TargetCurrency: targetCurrency,
        },
      ],
      BookingId: bookingId,
    };
  

    const bookResponse = await this.executeWithRetry(initialRequest, bookingId, dto);
  
    const pnr = this.extractPnr(bookResponse);
    const combo = this.extractFlightCombination(bookResponse);
    const price = combo.Price;
    const firstDep = combo.FlightModels[0]?.DepartureCode || '';
    const firstArr = combo.FlightModels[0]?.ArrivalCode || '';
  
    const isDomestic = this.isNigerianRoute(firstDep, firstArr);
    const isInternational = !isDomestic;
  
    // ✅ All international flights require passport
    if (isInternational) {
      this.logger.log(`🌍 International flight detected (${firstDep} → ${firstArr}). Validating passport for all passengers...`);
  
      for (let i = 0; i < passengers.length; i++) {
        const p = passengers[i];
        const passengerLabel = `${p.passengerType || 'Passenger'} ${i + 1}`;
        const passengerName = `${p.firstName || ''} ${p.lastName || ''}`.trim() || passengerLabel;
  
        const missingFields: string[] = [];
  
        if (!p.PassportNumber || p.PassportNumber.trim().length === 0) {
          missingFields.push('Passport Number');
        }
        if (!p.ExpiryDate || p.ExpiryDate.trim().length === 0) {
          missingFields.push('Passport Expiry Date');
        }
        if (!p.PassportIssuingAuthority || p.PassportIssuingAuthority.trim().length === 0) {
          missingFields.push('Passport Issuing Authority');
        }
  
        if (missingFields.length > 0) {
          const destination = dto.destinationCode || firstArr || 'international';
          throw new BadRequestException(
            `${passengerLabel} (${passengerName}): Missing required passport fields: ${missingFields.join(', ')}. ` +
            `Passport is required for all international flights (${destination}). ` +
            `Please go back and complete your passport details.`
          );
        }
      }
  
      this.logger.log(`✅ Passport validation passed for all ${passengers.length} passengers on international flight`);
    } else {
      this.logger.log(`🏠 Domestic flight (${firstDep} → ${firstArr}) - passport not required`);
    }
  
    const productType = isDomestic ? ProductType.FLIGHT_DOMESTIC : ProductType.FLIGHT_INTERNATIONAL;
  
    const priceCalculation = await this.calculatePrices(
      price,
      productType,
      isDomestic,
      priceBreakdown
    );
  
    const booking = await this.createLocalBooking(
      bookResponse,
      pnr,
      combo,
      priceCalculation,
      passengers,
      userId,
      heldSelectData,
      targetCurrency,
      productType,
      isMultiCity,
      allSegments
    );
  
    this.logger.log(`✅ Wakanow flight booked. Local booking: ${booking.id}, PNR: ${pnr}`);
  
    return this.buildSuccessResponse(booking, bookResponse, pnr, combo, passengers, priceCalculation, firstDep, firstArr);
  }

  private validateRequiredFields(bookingId: string, selectData: string, passengers: any[]): void {
    if (!bookingId) {
      throw new BadRequestException('BookingId is required');
    }
    if (!selectData) {
      throw new BadRequestException('SelectData is required');
    }
    if (!passengers || passengers.length === 0) {
      throw new BadRequestException('At least one passenger is required');
    }
  }

  private validateSelectData(selectData: string): void {
    if (!selectData || selectData.trim().length === 0) {
      throw new BadRequestException('SelectData is required for booking');
    }
    
    if (selectData.trim().length < 10) {
      this.logger.warn(`SelectData too short: ${selectData.length} chars`);
      throw new BadRequestException(
        'Invalid booking data. Please search for flights again and complete the booking promptly.'
      );
    }
    
    this.logger.log(`✅ SelectData validated: ${selectData.length} chars`);
    this.logger.log(`✅ SelectData preview: ${selectData.substring(0, 50)}...`);
  }

  private validatePriceBreakdown(priceBreakdown: any): void {
    if (!priceBreakdown) {
      this.logger.warn('⚠️ No price breakdown provided! Will use Wakanow price and recalculate.');
      return;
    }

    this.logger.log('💰 Using price breakdown from select:', {
      basePrice: priceBreakdown.basePrice,
      markupAmount: priceBreakdown.markupAmount,
      markupPercentage: priceBreakdown.markupPercentage,
      serviceFee: priceBreakdown.serviceFee,
      serviceFeePercentage: priceBreakdown.serviceFeePercentage,
      taxes: priceBreakdown.taxes,
      taxPercentage: priceBreakdown.taxPercentage,
      totalAmount: priceBreakdown.totalAmount,
      currency: priceBreakdown.currency,
    });

    if (priceBreakdown.totalAmount <= 0) {
      this.logger.warn('⚠️ Invalid price breakdown: totalAmount <= 0');
      throw new BadRequestException('Invalid price breakdown provided');
    }
    if (priceBreakdown.basePrice <= 0) {
      this.logger.warn('⚠️ Invalid price breakdown: basePrice <= 0');
      throw new BadRequestException('Invalid price breakdown provided');
    }
  }

  private validatePassengers(passengers: any[]): void {
    for (let i = 0; i < passengers.length; i++) {
      const p = passengers[i];
      if (!p.firstName) {
        throw new BadRequestException(`Passenger ${i + 1}: First name is required`);
      }
      if (!p.lastName) {
        throw new BadRequestException(`Passenger ${i + 1}: Last name is required`);
      }
      if (!p.email) {
        throw new BadRequestException(`Passenger ${i + 1}: Email is required`);
      }
      if (!p.phoneNumber) {
        throw new BadRequestException(`Passenger ${i + 1}: Phone is required`);
      }
      
      // ✅ CHECK FOR EMPTY DATE FIRST
      if (!p.dateOfBirth || p.dateOfBirth === '' || p.dateOfBirth === 'mm/dd/yyyy' || p.dateOfBirth === 'MM/DD/YYYY') {
        throw new BadRequestException(
          `Passenger ${i + 1}: Date of birth is required for ${p.passengerType || 'passenger'} "${p.firstName} ${p.lastName}". ` +
          `Please go back and select a valid date of birth.`
        );
      }
      
      // ✅ NORMALIZE DATE FORMAT
      const normalizedDate = this.normalizeDate(p.dateOfBirth);
      
      // ✅ VALIDATE THE NORMALIZED DATE
      const dateObj = new Date(normalizedDate);
      if (isNaN(dateObj.getTime())) {
        throw new BadRequestException(
          `Passenger ${i + 1}: Date of birth is not valid - received: "${p.dateOfBirth}" for ${p.passengerType || 'passenger'} "${p.firstName} ${p.lastName}". ` +
          `Please use MM/DD/YYYY format.`
        );
      }
      
      // ✅ Update with normalized date
      p.dateOfBirth = normalizedDate;
      
      if (!p.title) {
        throw new BadRequestException(`Passenger ${i + 1}: Title is required`);
      }
      if (!p.gender) {
        throw new BadRequestException(`Passenger ${i + 1}: Gender is required`);
      }
    }
  }
  private normalizeDate(dateStr: string): string {
    if (!dateStr) return '';
    
    // Trim whitespace
    dateStr = dateStr.trim();
    
    // Check for placeholder values
    if (dateStr === 'mm/dd/yyyy' || dateStr === 'MM/DD/YYYY' || dateStr === '--/--/----') {
      return '';
    }
    
    this.logger.log(`🔍 Normalizing date: "${dateStr}"`);
    
    // If already in YYYY-MM-DD format
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      this.logger.log(`✅ Date already in YYYY-MM-DD: ${dateStr}`);
      return dateStr;
    }
    
    // If in MM/DD/YYYY format (e.g., 01/19/1990 or 09/20/2024)
    if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(dateStr)) {
      const parts = dateStr.split('/');
      const month = String(parseInt(parts[0])).padStart(2, '0');
      const day = String(parseInt(parts[1])).padStart(2, '0');
      const year = parts[2];
      const result = `${year}-${month}-${day}`;
      this.logger.log(`✅ Converted MM/DD/YYYY to YYYY-MM-DD: ${dateStr} -> ${result}`);
      return result;
    }
    
    // If in DD/MM/YYYY format (common in some countries)
    if (/^\d{1,2}\.\d{1,2}\.\d{4}$/.test(dateStr)) {
      const parts = dateStr.split('.');
      const day = String(parseInt(parts[0])).padStart(2, '0');
      const month = String(parseInt(parts[1])).padStart(2, '0');
      const year = parts[2];
      const result = `${year}-${month}-${day}`;
      this.logger.log(`✅ Converted DD.MM.YYYY to YYYY-MM-DD: ${dateStr} -> ${result}`);
      return result;
    }
    
    // If in MM/DD/YY format (2 digit year)
    if (/^\d{1,2}\/\d{1,2}\/\d{2}$/.test(dateStr)) {
      const parts = dateStr.split('/');
      const month = String(parseInt(parts[0])).padStart(2, '0');
      const day = String(parseInt(parts[1])).padStart(2, '0');
      // Assume 20xx for 2-digit years (e.g., 24 -> 2024)
      const year = 2000 + parseInt(parts[2]);
      const result = `${year}-${month}-${day}`;
      this.logger.log(`✅ Converted MM/DD/YY to YYYY-MM-DD: ${dateStr} -> ${result}`);
      return result;
    }
    
    // If in YYYY/MM/DD format
    if (/^\d{4}\/\d{1,2}\/\d{1,2}$/.test(dateStr)) {
      const parts = dateStr.split('/');
      const year = parts[0];
      const month = String(parseInt(parts[1])).padStart(2, '0');
      const day = String(parseInt(parts[2])).padStart(2, '0');
      const result = `${year}-${month}-${day}`;
      this.logger.log(`✅ Converted YYYY/MM/DD to YYYY-MM-DD: ${dateStr} -> ${result}`);
      return result;
    }
    
    // Try JavaScript Date parsing as last resort
    try {
      const date = new Date(dateStr);
      if (!isNaN(date.getTime())) {
        const result = date.toISOString().split('T')[0];
        this.logger.log(`✅ Parsed with Date constructor: ${dateStr} -> ${result}`);
        return result;
      }
    } catch (e) {
      // Ignore
    }
    
    // If all fails, log warning and return original
    this.logger.warn(`⚠️ Unable to parse date: ${dateStr}`);
    return dateStr;
  }

  private buildExistingBookingResponse(existingBooking: any): any {
    return {
      ...existingBooking,
      wakanow_booking_id: existingBooking.providerBookingId,
      pnr_reference: existingBooking.bookingData?.pnrReferenceNumber || 'Pending',
      message: 'Booking already exists',
      requiresPayment: existingBooking.paymentStatus === PaymentStatus.PENDING,
      paymentStatus: existingBooking.paymentStatus,
      localBookingId: existingBooking.id,
    };
  }
  private async updateBookingBookingId(oldBookingId: string, newBookingId: string): Promise<void> {
    try {
      // Find the booking by the old providerBookingId
      const booking = await this.bookingRepository.findByProviderBookingId(oldBookingId);
      if (booking) {
        // Update with the new BookingId
        await this.bookingRepository.update(booking.id, {
          providerBookingId: newBookingId,
          bookingData: {
            ...booking.bookingData,
            wakanowBookingId: newBookingId,
          },
        });
        this.logger.log(`✅ Updated booking ${booking.id} from ${oldBookingId} to ${newBookingId}`);
      }
    } catch (error) {
      this.logger.warn(`⚠️ Could not update booking: ${error.message}`);
   
    }
  }

  private async executeWithRetry(
    wakanowRequest: WakanowBookRequest, 
    bookingId: string,
    dto: BookWakanowFlightDto
  ): Promise<any> {
    let attempt = 0;
    let currentRequest = wakanowRequest;
    let currentBookingId = bookingId;
  
    while (attempt < this.MAX_RETRIES) {
      try {
        attempt++;
        this.logger.log(`📖 Booking attempt ${attempt}/${this.MAX_RETRIES}...`);
        this.logger.log(`📖 Using BookingId: ${currentBookingId}`);
        this.logger.log(`📖 Using SelectData length: ${currentRequest.BookingItemModels[0].BookingData?.length || 0}`);
        
        return await this.wakanowService.bookFlight(currentRequest);
      } catch (error: any) {
        const errorMsg = error?.message?.toLowerCase() || '';
        const errorString = JSON.stringify(error)?.toLowerCase() || '';
        const errorStatus = error?.status || error?.response?.status || 0;
  
        const wakanowMessage = (error?.response?.wakanowMessage || error?.wakanowMessage || '').toLowerCase();
const isExplicitlyExpired =
  errorMsg.includes('not selected by you') ||
  errorMsg.includes('session expired') ||
  errorMsg.includes('session has expired') ||
  wakanowMessage.includes('expired') ||
  wakanowMessage.includes('selection has expired');

if (isExplicitlyExpired) {
          
          this.logger.warn(`⚠️ Selection expired for BookingId: ${currentBookingId}, attempting to refresh...`);
  
        
          try {

            const candidateTokens: Array<string | undefined> = [
              (dto as any).originalSelectData,
              dto.bookingData?.originalSelectData,
              dto.bookingData?.originalShortToken,
              (dto as any).originalShortToken,
            ];
            
            const originalShortToken = candidateTokens.find(
              (t): t is string => typeof t === 'string' && t.length > 0
            );
            
            if (!originalShortToken) {
              this.logger.error('❌ No original short token available for refresh. Cannot refresh selection.');
              throw new BadRequestException(
                'Your flight selection has expired. Please search for flights again and complete the booking promptly.'
              );
            }
            
            const isShort = originalShortToken.length < 500;
            this.logger.log(`🔄 Refreshing selection with ${isShort ? 'SHORT' : 'LONG'} token (length: ${originalShortToken.length})...`);
            
            if (!isShort) {
              this.logger.warn('⚠️ Using LONG token for refresh - this will fail. Ensure frontend passes originalShortToken in bookingData');
            }
            
            const freshSelectResponse = await this.wakanowService.selectFlight({
              SelectData: originalShortToken,
              TargetCurrency: dto.targetCurrency || 'NGN',
            });
  
            this.logger.log(`✅ Refreshed selection. New BookingId: ${freshSelectResponse.BookingId}`);
            this.logger.log(`✅ New SelectData length: ${freshSelectResponse.SelectData?.length || 0}`);
  
          
            currentRequest = {
              ...currentRequest,
              BookingId: freshSelectResponse.BookingId,
              BookingItemModels: [{
                ...currentRequest.BookingItemModels[0],
                BookingData: freshSelectResponse.SelectData,
                BookingId: freshSelectResponse.BookingId,
              }],
            };
            
            currentBookingId = freshSelectResponse.BookingId;
  
            // ✅ Update the booking reference in the database if it exists
            try {
              await this.updateBookingBookingId(bookingId, freshSelectResponse.BookingId);
              this.logger.log(`✅ Updated booking record with new BookingId: ${freshSelectResponse.BookingId}`);
            } catch (updateError) {
              this.logger.warn(`⚠️ Could not update booking record: ${updateError.message}`);
            }
  
            // ✅ Retry the booking with fresh data
            this.logger.log(`🔄 Retrying booking with fresh session...`);
            
            // Don't increment attempt - we want to retry with the fresh session
            continue;
  
          } catch (refreshError) {
            this.logger.error('❌ Failed to refresh selection:', refreshError);
            
            // If refresh fails, throw the original error
            throw new BadRequestException(
              'Your flight selection has expired. Please search for flights again and complete the booking promptly.'
            );
          }
        }
  
        // ✅ Handle server errors with retry
        if ((errorStatus === 500 || errorStatus === 0 || errorStatus === 502 || errorStatus === 503) && attempt < this.MAX_RETRIES) {
          this.logger.warn(`⚠️ Booking attempt ${attempt} failed with ${errorStatus}, retrying in ${1000 * attempt}ms...`);
          await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
          continue;
        }
  
        // ✅ Handle 400 errors with retry (but not for expired sessions - already handled above)
        if (errorStatus === 400 && attempt < 2 && !errorMsg.includes('expired') && !errorMsg.includes('not selected')) {
          this.logger.warn(`⚠️ Booking attempt ${attempt} failed with 400, retrying once...`);
          await new Promise(resolve => setTimeout(resolve, 1000));
          continue;
        }
  
        throw error;
      }
    }
  
    this.logger.error('❌ All booking retry attempts failed');
    throw new HttpException(
      'Failed to book flight after multiple attempts. Please try again.',
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }

  private extractPnr(bookResponse: any): string {
    return bookResponse.FlightBookingResult?.FlightBookingSummaryModel?.PnrReferenceNumber || 
           bookResponse.FlightBookingResult?.PnReferenceNumber ||
           'PENDING_ISSUE';
  }

  private extractFlightCombination(bookResponse: any): any {
    const combo = bookResponse.FlightBookingResult?.FlightBookingSummaryModel?.FlightSummaryModel?.FlightCombination;
    if (!combo) {
      throw new Error('Flight booking failed: Invalid response from Wakanow (missing FlightCombination)');
    }
    return combo;
  }

  private async calculatePrices(
    price: any,
    productType: ProductType,
    isDomestic: boolean,
    priceBreakdown: any
  ): Promise<{
    basePrice: number;
    markupAmount: number;
    markupPercentage: number;
    serviceFee: number;
    serviceFeePercentage: number;
    totalAmount: number;
    currency: string;
    breakdown: string;
    taxPercentage: number;
    taxes: number;
  }> {

    if (priceBreakdown && priceBreakdown.totalAmount > 0) {
      const markupPct = priceBreakdown.markupPercentage || this.DEFAULT_MARKUP_PERCENTAGE;
      const servicePct = priceBreakdown.serviceFeePercentage || this.DEFAULT_SERVICE_FEE_PERCENTAGE;
      
      return {
        basePrice: priceBreakdown.basePrice,
        markupAmount: priceBreakdown.markupAmount,
        markupPercentage: markupPct,
        serviceFee: priceBreakdown.serviceFee,
        serviceFeePercentage: servicePct,
        totalAmount: priceBreakdown.totalAmount,
        currency: priceBreakdown.currency || price.CurrencyCode || 'NGN',
        taxPercentage: priceBreakdown.taxPercentage || markupPct + servicePct,
        taxes: priceBreakdown.taxes || priceBreakdown.markupAmount + priceBreakdown.serviceFee,
        breakdown: `${priceBreakdown.basePrice} + ${priceBreakdown.markupAmount} (${markupPct}% markup) + ${priceBreakdown.serviceFee} (${servicePct}% service fee) = ${priceBreakdown.totalAmount}`,
      };
    }


    this.logger.warn('⚠️ No price breakdown provided, calculating from Wakanow price...');
    
    try {
      const markupConfig = await this.markupRepository.findActiveMarkupByProductType(
        productType,
        price.CurrencyCode
      );

      if (markupConfig) {
        const result = this.markupCalculationService.calculateTotal(
          price.Amount,
          productType,
          price.CurrencyCode,
          markupConfig
        );
        
        const markupPct = markupConfig.markupPercentage || this.DEFAULT_MARKUP_PERCENTAGE;
        const servicePct = result.serviceFeePercentage || this.DEFAULT_SERVICE_FEE_PERCENTAGE;
        
        return {
          basePrice: price.Amount,
          markupAmount: result.markupAmount,
          markupPercentage: markupPct,
          serviceFee: result.serviceFee,
          serviceFeePercentage: servicePct,
          totalAmount: result.totalAmount,
          currency: price.CurrencyCode,
          taxPercentage: markupPct + servicePct,
          taxes: result.markupAmount + result.serviceFee,
          breakdown: `${price.Amount} + ${result.markupAmount} (${markupPct}% markup) + ${result.serviceFee} (${servicePct}% service fee) = ${result.totalAmount}`,
        };
      }
    } catch (error) {
      this.logger.warn('Failed to fetch markup config, using defaults:', error);
    }


    const defaultMarkupPct = isDomestic ? 10 : 15;
    const defaultServicePct = this.DEFAULT_SERVICE_FEE_PERCENTAGE;
    const markupAmt = (price.Amount * defaultMarkupPct) / 100;
    const serviceFeeAmt = (price.Amount * defaultServicePct) / 100;
    const total = price.Amount + markupAmt + serviceFeeAmt;

    return {
      basePrice: price.Amount,
      markupAmount: markupAmt,
      markupPercentage: defaultMarkupPct,
      serviceFee: serviceFeeAmt,
      serviceFeePercentage: defaultServicePct,
      totalAmount: total,
      currency: price.CurrencyCode || 'NGN',
      taxPercentage: defaultMarkupPct + defaultServicePct,
      taxes: markupAmt + serviceFeeAmt,
      breakdown: `${price.Amount} + ${markupAmt} (${defaultMarkupPct}% markup) + ${serviceFeeAmt} (${defaultServicePct}% service fee) = ${total}`,
    };
  }

  private async createLocalBooking(
    bookResponse: any,
    pnr: string,
    combo: any,
    prices: any,
    passengers: any[],
    userId: string,
    selectData: string,
    targetCurrency: string,
    productType: ProductType,
    isMultiCity: boolean = false,
    allSegments: any[] = []  
  ): Promise<any> {
    const date = new Date();
    const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
    const random = Math.floor(100000 + Math.random() * 900000);
    const reference = `EBT-${dateStr}-${random}`;
    const formattedPassengers = passengers.map((p: any) => ({
      firstName: p.firstName || p.given_name || 'Guest',
      lastName: p.lastName || p.family_name || 'User',
      email: p.email || p.Email || 'guest@example.com',
      phone: p.phoneNumber || p.phone || p.phone_number || '+2340000000000',
      title: p.title || 'Mr',
      gender: p.gender || 'Male',
      dateOfBirth: p.dateOfBirth || p.born_on || '1990-01-01',
      passengerType: p.passengerType || 'Adult',
    }));
  
    // ✅ Get the first passenger's email for bookingData
    const firstPassengerEmail = formattedPassengers[0]?.email || 'guest@example.com';
  
    // ✅ EXTRACT TECHNICAL STOPS
    const technicalStops = this.extractTechnicalStops(combo);
    const hasTechnicalStops = this.hasTechnicalStops(combo);
    const totalTechnicalStops = this.countTechnicalStops(combo);
  
    if (hasTechnicalStops) {
      this.logger.log(`⚠️ Flight has ${totalTechnicalStops} technical stop(s)`);
    }

    const calculatedIsMultiCity = this.calculateIsMultiCityFromCombo(combo, isMultiCity, allSegments);
  
    const bookingData = {
      wakanowBookingId: bookResponse.BookingId,
      pnrReferenceNumber: pnr,
      selectData,
      flightSummary: combo,
      targetCurrency,
      ticketStatus: bookResponse.FlightBookingResult?.FlightBookingSummaryModel?.TicketStatus || 'PENDING',
      pnrStatus: bookResponse.FlightBookingResult?.FlightBookingSummaryModel?.PnrStatus || 'PENDING',
      passengerEmail: firstPassengerEmail,
      technicalStops: technicalStops,
      hasTechnicalStops: hasTechnicalStops,
      totalTechnicalStops: totalTechnicalStops,
      isMultiCity: calculatedIsMultiCity, 
  allSegments: allSegments,
      priceBreakdown: {
        basePrice: prices.basePrice,
        markupAmount: prices.markupAmount,
        markupPercentage: prices.markupPercentage,
        serviceFee: prices.serviceFee,
        serviceFeePercentage: prices.serviceFeePercentage,
        taxPercentage: prices.taxPercentage,
        taxes: prices.taxes,
        totalAmount: prices.totalAmount,
        currency: prices.currency,
        breakdown: prices.breakdown,
      },
    };

    this.logger.log(`📍 Stored in bookingData: isMultiCity=${calculatedIsMultiCity} (original from DTO: ${isMultiCity}), segments=${allSegments.length}`);

    return await this.bookingRepository.create({
      reference,
      userId,
      productType,
      status: BookingStatus.PAYMENT_PENDING,
      provider: Provider.WAKANOW,
      providerBookingId: bookResponse.BookingId,
      providerData: bookResponse as any,
      basePrice: prices.basePrice,
      markupAmount: prices.markupAmount,
      serviceFee: prices.serviceFee,
      totalAmount: prices.totalAmount,
      currency: prices.currency,
      bookingData: bookingData,
      passengerInfo: formattedPassengers, 
      paymentStatus: PaymentStatus.PENDING,
    });
  }

  private buildSuccessResponse(
    booking: any,
    bookResponse: any,
    pnr: string,
    combo: any,
    passengers: any[],
    prices: any,
    firstDep: string,
    firstArr: string
  ): any {
    return {
      ...booking,
      wakanow_booking_id: bookResponse.BookingId,
      pnr_reference: pnr,
      pnr_date: bookResponse.FlightBookingResult?.FlightBookingSummaryModel?.PnrDate,
      flight_summary: combo,
      passengers: bookResponse.FlightBookingResult?.FlightBookingSummaryModel?.TravellerDetails,
      message: 'Flight booked successfully. Please proceed to payment to issue tickets.',
      requiresPayment: true,
      paymentStatus: PaymentStatus.PENDING,
      localBookingId: booking.id,
      paymentInstructions: {
        url: `/api/v1/payments/initiate?bookingId=${booking.id}`,
        amount: prices.totalAmount,
        currency: prices.currency,
        reference: booking.reference,
        description: `Flight booking ${booking.reference} - ${firstDep} to ${firstArr}`,
        passengerCount: passengers.length,
      },
      priceBreakdown: {
        basePrice: prices.basePrice,
        markupAmount: prices.markupAmount,
        markupPercentage: prices.markupPercentage,
        serviceFee: prices.serviceFee,
        serviceFeePercentage: prices.serviceFeePercentage,
        taxes: prices.taxes,
        taxPercentage: prices.taxPercentage,
        totalAmount: prices.totalAmount,
        currency: prices.currency,
        breakdown: prices.breakdown,
      },
    };
  }

  private isNigerianRoute(origin: string, destination: string): boolean {
    const nigerianAirports = ['LOS', 'ABV', 'KAN', 'PHC', 'QOW', 'ENU', 'ILR', 'JOS', 'YOL', 'CBQ', 'BNI', 'AKR', 'MIU', 'QRW'];
    return (
      nigerianAirports.includes(origin.toUpperCase()) &&
      nigerianAirports.includes(destination.toUpperCase())
    );
  }

private isNorthAmericaDestination(firstDep: string, firstArr: string, dto: BookWakanowFlightDto): boolean {

  if (dto.isNorthAmerica !== undefined) {
    return dto.isNorthAmerica;
  }
  if (dto.destinationCode) {
    const northAmericanAirports = [
      'JFK', 'EWR', 'LGA', 'LAX', 'SFO', 'ORD', 'DFW', 'ATL', 'IAH', 'MIA', 
      'BOS', 'SEA', 'DEN', 'PHX', 'DTW', 'MSP', 'CLT', 'PDX', 'SAN', 'LAS',
      'IAD', 'DCA', 'BWI', 'PHL', 'STL', 'MCI', 'IND', 'CMH', 'PIT', 'CLE',
      'MCO', 'TPA', 'FLL', 'PBI', 'RSW', 'JAX', 'BNA', 'MSY', 'SLC', 'ABQ',
      'YYZ', 'YVR', 'YUL', 'YYC', 'YOW', 'YHZ', 'YEG', 'YQB', 'YWG', 'YXE',
      'MEX', 'CUN', 'GDL', 'MTY', 'PVR', 'SJD', 'BJX', 'QRO', 'VER', 'CZM'
    ];
    return northAmericanAirports.includes(dto.destinationCode.toUpperCase());
  }
  
  if (firstArr) {
    const northAmericanAirports = [
      'JFK', 'EWR', 'LGA', 'LAX', 'SFO', 'ORD', 'DFW', 'ATL', 'IAH', 'MIA', 
      'BOS', 'SEA', 'DEN', 'PHX', 'DTW', 'MSP', 'CLT', 'PDX', 'SAN', 'LAS',
      'IAD', 'DCA', 'BWI', 'PHL', 'STL', 'MCI', 'IND', 'CMH', 'PIT', 'CLE',
      'MCO', 'TPA', 'FLL', 'PBI', 'RSW', 'JAX', 'BNA', 'MSY', 'SLC', 'ABQ',
      'YYZ', 'YVR', 'YUL', 'YYC', 'YOW', 'YHZ', 'YEG', 'YQB', 'YWG', 'YXE',
      'MEX', 'CUN', 'GDL', 'MTY', 'PVR', 'SJD', 'BJX', 'QRO', 'VER', 'CZM'
    ];
    return northAmericanAirports.includes(firstArr.toUpperCase());
  }
  
  return false;
}

private extractTechnicalStops(combo: any): any[] {
  const flightModels = combo?.FlightModels || [];
  const technicalStops: any[] = [];
  
  flightModels.forEach((fm: any) => {
    (fm.FlightLegs || []).forEach((leg: any) => {
      if (leg.TechnicalStops && leg.TechnicalStops.length > 0) {
        leg.TechnicalStops.forEach((stop: any) => {
          technicalStops.push({
            airline: fm.AirlineName,
            flightNumber: leg.FlightNumber,
            legFrom: leg.DepartureCode,
            legFromName: leg.DepartureName,
            legTo: leg.DestinationCode,
            legToName: leg.DestinationName,
            stopLocation: stop.Location || stop.City || 'Unknown',
            stopCode: stop.Code || stop.AirportCode || null,
            stopDuration: stop.Duration || 'N/A',
            arrivalTime: stop.ArrivalTime || null,
            departureTime: stop.DepartureTime || null,
          });
        });
      }
    });
  });
  
  return technicalStops;
}

private hasTechnicalStops(combo: any): boolean {
  const flightModels = combo?.FlightModels || [];
  return flightModels.some((fm: any) =>
    (fm.FlightLegs || []).some((leg: any) =>
      (leg.TechnicalStops || []).length > 0
    )
  );
}

private countTechnicalStops(combo: any): number {
  const flightModels = combo?.FlightModels || [];
  let count = 0;
  flightModels.forEach((fm: any) => {
    (fm.FlightLegs || []).forEach((leg: any) => {
      count += (leg.TechnicalStops || []).length;
    });
  });
  return count;
}
private calculateIsMultiCityFromCombo(combo: any, dtoIsMultiCity: boolean, dtoSegments: any[]): boolean {
  try {
    const flightModels = combo?.FlightModels || [];

    if (flightModels.length > 0) {
      const routes = flightModels.map(f => 
        `${f.DepartureCode}->${f.ArrivalCode}`
      );
      const uniqueRoutes = new Set(routes);
   
      const first = flightModels[0];
      const last = flightModels[flightModels.length - 1];
      
    
      if (flightModels.length === 1) {
        this.logger.log(`📍 Calculated isMultiCity=false: one-way flight (${routes[0]})`);
        return false;
      }
      
     
      if (flightModels.length === 2) {
        const isRoundTrip = first.DepartureCode === last.ArrivalCode;
        if (isRoundTrip) {
          this.logger.log(`📍 Calculated isMultiCity=false: round trip detected (${routes.join(', ')})`);
          return false;
        } else {
        
          this.logger.log(`📍 Calculated isMultiCity=true: 2 different routes (${routes.join(', ')})`);
          return true;
        }
      }
      
    
      if (flightModels.length >= 3) {
        const isRoundTrip = first.DepartureCode === last.ArrivalCode && uniqueRoutes.size === 2;
        if (isRoundTrip) {
          this.logger.log(`📍 Calculated isMultiCity=false: round trip with stopovers (${routes.join(', ')})`);
          return false;
        }
       
        if (uniqueRoutes.size > 1) {
          this.logger.log(`📍 Calculated isMultiCity=true: ${flightModels.length} flights with multiple routes (${routes.join(', ')})`);
          return true;
        }
      }
      
      return false;
    }
    
 
    if (dtoSegments && dtoSegments.length > 0) {
      const routes = dtoSegments.map(s => 
        `${s.DepartureCode || s.departureCode}->${s.ArrivalCode || s.arrivalCode}`
      );
      const uniqueRoutes = new Set(routes);
      
 
      if (routes.length === 1) {
        this.logger.log(`📍 Calculated isMultiCity=false: one-way from dtoSegments`);
        return false;
      }
  
      const first = dtoSegments[0];
      const last = dtoSegments[dtoSegments.length - 1];
      const isRoundTrip = (first.DepartureCode || first.departureCode) === (last.ArrivalCode || last.arrivalCode);
      
      if (isRoundTrip && routes.length === 2) {
        this.logger.log(`📍 Calculated isMultiCity=false: round trip from dtoSegments`);
        return false;
      }
      
      if (uniqueRoutes.size > 1 && !isRoundTrip) {
        this.logger.log(`📍 Calculated isMultiCity=true: multiple routes from dtoSegments (${routes.join(', ')})`);
        return true;
      }
    }
    

    this.logger.log(`📍 Using DTO isMultiCity value: ${dtoIsMultiCity}`);
    return dtoIsMultiCity;
  } catch (error) {
    this.logger.warn('Failed to calculate isMultiCity, using DTO value', error);
    return dtoIsMultiCity;
  }
}

private normalizeGender(g: string | undefined): string {
  if (!g) return 'Male';
  const s = g.toLowerCase().trim();
  if (s === 'm' || s === 'male') return 'Male';
  if (s === 'f' || s === 'female') return 'Female';
  return g;
}

private normalizeTitle(t: string | undefined): string {
  if (!t) return 'Mr';
  const s = t.toLowerCase().trim().replace(/\.$/, '');
  const map: Record<string, string> = {
    mr: 'Mr', mrs: 'Mrs', miss: 'Miss', ms: 'Ms', dr: 'Dr', prof: 'Prof',
  };
  return map[s] || 'Mr';
}

private normalizePhone(p: string | undefined): string {
  if (!p) return '+2348000000000';
  let s = p.replace(/[\s\-()]/g, '');
  if (!s.startsWith('+')) {
    if (s.startsWith('0')) s = '+234' + s.slice(1);
    else if (s.startsWith('234')) s = '+' + s;
    else s = '+' + s;
  }
  return s;
}

}


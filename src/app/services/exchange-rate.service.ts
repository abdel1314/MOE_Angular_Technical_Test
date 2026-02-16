import { Injectable } from '@angular/core';
import { BehaviorSubject, interval } from 'rxjs';

export interface ConversionHistory {
  timestamp: Date;
  realRate: number;
  usedRate: number;
  inputAmount: number;
  inputCurrency: 'EUR' | 'USD';
  outputAmount: number;
  outputCurrency: 'EUR' | 'USD';
}

@Injectable({
  providedIn: 'root'
})
export class ExchangeRateService {
  private readonly INITIAL_RATE = 1.1;
  private readonly UPDATE_INTERVAL = 3000; // 3 seconds
  private readonly MAX_VARIATION = 0.05;
  private readonly THRESHOLD_PERCENTAGE = 0.02; // 2%

  private realRateSubject = new BehaviorSubject<number>(this.INITIAL_RATE);
  private fixedRateSubject = new BehaviorSubject<number | null>(null);
  private conversionHistorySubject = new BehaviorSubject<ConversionHistory[]>([]);

  public realRate$ = this.realRateSubject.asObservable();
  public fixedRate$ = this.fixedRateSubject.asObservable();
  public conversionHistory$ = this.conversionHistorySubject.asObservable();

  constructor() {
    this.startRateUpdates();
  }

  private startRateUpdates(): void {
    interval(this.UPDATE_INTERVAL).subscribe(() => {
      this.updateRealRate();
    });
  }

  private updateRealRate(): void {
    const currentRate = this.realRateSubject.value;
    const variation = (Math.random() * 2 - 1) * this.MAX_VARIATION; // Random between -0.05 and +0.05
    const newRate = Math.max(0.5, currentRate + variation); // Prevent negative rates
    
    this.realRateSubject.next(newRate);

    // Check if fixed rate should be disabled
    const fixedRate = this.fixedRateSubject.value;
    if (fixedRate !== null) {
      const difference = Math.abs(newRate - fixedRate);
      const percentageChange = difference / fixedRate;
      
      if (percentageChange > this.THRESHOLD_PERCENTAGE) {
        this.fixedRateSubject.next(null);
      }
    }
  }

  public getRealRate(): number {
    return this.realRateSubject.value;
  }

  public getEffectiveRate(): number {
    const fixedRate = this.fixedRateSubject.value;
    return fixedRate !== null ? fixedRate : this.realRateSubject.value;
  }

  public setFixedRate(rate: number | null): void {
    this.fixedRateSubject.next(rate);
  }

  public getFixedRate(): number | null {
    return this.fixedRateSubject.value;
  }

  public addToHistory(conversion: ConversionHistory): void {
    const currentHistory = this.conversionHistorySubject.value;
    const newHistory = [conversion, ...currentHistory].slice(0, 5); // Keep only last 5
    this.conversionHistorySubject.next(newHistory);
  }

  public convert(amount: number, fromCurrency: 'EUR' | 'USD'): number {
    const rate = this.getEffectiveRate();
    
    if (fromCurrency === 'EUR') {
      return amount * rate;
    } else {
      return amount / rate;
    }
  }
}
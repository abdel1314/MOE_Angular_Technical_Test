import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, interval } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { ExchangeRateService, ConversionHistory } from './services/exchange-rate.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  private readonly POLLING_INTERVAL = 500; // 500ms for smooth updates

  // Exchange rates
  realRate: number = 0;
  fixedRate: number | null = null;
  fixedRateInput: string = '';
  isFixedRateActive: boolean = false;

  // Conversion
  inputAmount: number = 0;
  outputAmount: number = 0;
  inputCurrency: 'EUR' | 'USD' = 'EUR';
  
  // History
  conversionHistory: ConversionHistory[] = [];

  constructor(public exchangeRateService: ExchangeRateService) {}

  ngOnInit(): void {
    // Subscribe to real rate changes
    this.exchangeRateService.realRate$
      .pipe(takeUntil(this.destroy$))
      .subscribe(rate => {
        this.realRate = rate;
      });

    // Subscribe to fixed rate changes
    this.exchangeRateService.fixedRate$
      .pipe(takeUntil(this.destroy$))
      .subscribe(rate => {
        this.fixedRate = rate;
        this.isFixedRateActive = rate !== null;
        if (rate === null) {
          this.fixedRateInput = '';
        }
      });

    // Subscribe to conversion history
    this.exchangeRateService.conversionHistory$
      .pipe(takeUntil(this.destroy$))
      .subscribe(history => {
        this.conversionHistory = history;
      });

    // Start polling for auto-update
    interval(this.POLLING_INTERVAL)
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        if (this.inputAmount > 0) {
          this.updateConversion(false);
        }
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  get outputCurrency(): 'EUR' | 'USD' {
    return this.inputCurrency === 'EUR' ? 'USD' : 'EUR';
  }

  get effectiveRate(): number {
    return this.exchangeRateService.getEffectiveRate();
  }

  onInputAmountChange(): void {
    this.updateConversion(true);
  }

  private updateConversion(addToHistory: boolean): void {
    if (this.inputAmount <= 0) {
      this.outputAmount = 0;
      return;
    }

    const outputValue = this.exchangeRateService.convert(this.inputAmount, this.inputCurrency);
    this.outputAmount = outputValue;

    if (addToHistory) {
      const conversion: ConversionHistory = {
        timestamp: new Date(),
        realRate: this.realRate,
        usedRate: this.effectiveRate,
        inputAmount: this.inputAmount,
        inputCurrency: this.inputCurrency,
        outputAmount: this.outputAmount,
        outputCurrency: this.outputCurrency
      };
      
      this.exchangeRateService.addToHistory(conversion);
    }
  }

  toggleCurrency(): void {
    // Swap currencies and values
    const previousInput = this.inputAmount;
    const previousOutput = this.outputAmount;
    
    this.inputCurrency = this.outputCurrency;
    this.inputAmount = previousOutput;
    this.outputAmount = previousInput;
    
    // Add to history with new conversion
    if (this.inputAmount > 0) {
      this.updateConversion(true);
    }
  }

  setFixedRate(): void {
    const rate = parseFloat(this.fixedRateInput);
    if (!isNaN(rate) && rate > 0) {
      this.exchangeRateService.setFixedRate(rate);
    }
  }

  clearFixedRate(): void {
    this.exchangeRateService.setFixedRate(null);
    this.fixedRateInput = '';
  }

  formatRate(rate: number): string {
    return rate.toFixed(4);
  }

  formatAmount(amount: number): string {
    return amount.toFixed(2);
  }

  formatTime(date: Date): string {
    return date.toLocaleTimeString('fr-FR', { 
      hour: '2-digit', 
      minute: '2-digit', 
      second: '2-digit' 
    });
  }
}
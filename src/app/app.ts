import {
  AfterViewInit,
  Component,
  ElementRef,
  HostBinding,
  HostListener,
  OnDestroy,
  OnInit,
  PLATFORM_ID,
  ViewChild,
  WritableSignal,
  inject,
  signal,
} from '@angular/core';
import { DOCUMENT, isPlatformBrowser, NgOptimizedImage } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Meta, Title } from '@angular/platform-browser';
import { environment } from '../environments/environment';
import { CALCULATOR_ASSUMPTIONS } from '../environments/calculator-assumptions';

type PropertyType = 'home' | 'small-business' | 'commercial';
type UsageLevel = 'light' | 'typical' | 'heavy';
type FormKind = 'quote' | 'contact';

interface ApiResponse {
  message?: string;
}

@Component({
  imports: [FormsModule, NgOptimizedImage],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App implements OnInit, AfterViewInit, OnDestroy {
  @HostBinding('attr.aria-busy') protected get busy(): string {
    return this.preloaderVisible() ? 'true' : 'false';
  }

  @ViewChild('siteNav') private siteNav?: ElementRef<HTMLElement>;
  @ViewChild('menuButton') private menuButton?: ElementRef<HTMLButtonElement>;

  protected readonly preloaderVisible = signal(true);
  protected readonly preloaderLeaving = signal(false);
  protected readonly menuOpen = signal(false);
  protected readonly isScrolled = signal(false);
  protected readonly activeSection = signal('home');
  protected readonly formStatus = signal('');
  protected readonly formError = signal('');
  protected readonly quoteStatus = signal('');
  protected readonly quoteError = signal('');
  protected readonly quoteSubmitting = signal(false);
  protected readonly contactSubmitting = signal(false);
  protected readonly navItems = [
    { id: 'home', label: 'Home' },
    { id: 'about', label: 'About' },
    { id: 'services', label: 'Services' },
    { id: 'calculator', label: 'Savings Calculator' },
    { id: 'why-us', label: 'Why Us' },
    { id: 'contact', label: 'Contact' },
  ];
  protected readonly services = [
    {
      icon: '☼',
      title: 'Solar panel installation',
      detail: 'Turn Nigeria’s sunshine into reliable, lower-cost power.',
    },
    {
      icon: '▰',
      title: 'Inverters & battery storage',
      detail: 'Store clean energy and keep your essentials running.',
    },
    {
      icon: '⌂',
      title: 'Home & business backup',
      detail: 'Stay comfortable and productive when the grid goes down.',
    },
    {
      icon: '⌕',
      title: 'Energy audits & consultation',
      detail: 'Get a right-sized plan based on how you actually use power.',
    },
    {
      icon: '↻',
      title: 'Maintenance & after-sales',
      detail: 'Keep your system performing with support you can count on.',
    },
  ];
  protected readonly reasons = [
    { icon: '✓', title: 'Quality equipment', text: 'Carefully selected components built for dependable everyday use.' },
    { icon: '⌁', title: 'Skilled installation', text: 'A considered, safety-first approach from site survey to switch-on.' },
    { icon: '◇', title: 'Clear recommendations', text: 'Straightforward options and pricing, without the hard sell.' },
    { icon: '↗', title: 'Support that stays', text: 'Practical after-sales care to help your system work its best.' },
  ];
  protected readonly faqs = [
    {
      question: 'How do I know what size solar or inverter system I need?',
      answer: 'We start with your energy bills, the appliances you need to run, and a site assessment. That lets us recommend a system sized for your real priorities rather than a guess.',
    },
    {
      question: 'Can I add battery storage to my existing solar system?',
      answer: 'Often, yes. Compatibility depends on your current inverter and battery setup. Share your equipment details and we can assess the best upgrade path.',
    },
    {
      question: 'How long does installation take?',
      answer: 'Timing depends on system size, site readiness, and equipment availability. We’ll confirm a practical schedule after assessing your property.',
    },
    {
      question: 'Do you provide maintenance and after-sales support?',
      answer: 'Yes. We can help with system checks, maintenance guidance, and support after installation. Ask us about the support options available for your setup.',
    },
    {
      question: 'Are the calculator savings guaranteed?',
      answer: 'No. The calculator gives a quick estimate using typical assumptions. Actual savings and payback depend on your site, usage, equipment, tariffs, and installation cost.',
    },
  ];
  protected readonly testimonials = [
    { quote: '“Our power needs finally feel manageable. The team explained every option clearly.”', name: 'Homeowner', context: 'Residential solar & backup' },
    { quote: '“We wanted fewer interruptions during the workday. The new setup has made a real difference.”', name: 'Small business owner', context: 'Inverter & battery storage' },
    { quote: '“From the first assessment to the handover, the process was straightforward.”', name: 'Project client', context: 'Solar installation' },
  ];

  protected monthlySpend = 150000;
  protected propertyType: PropertyType = 'home';
  protected usageLevel: UsageLevel = 'typical';
  protected quoteName = '';
  protected quoteEmail = '';
  protected quotePhone = '';
  protected contactName = '';
  protected contactEmail = '';
  protected contactPhone = '';
  protected contactMessage = '';
  protected readonly whatsappNumber = environment.WHATSAPP_NUMBER;
  protected readonly environment = environment;
  protected readonly CALCULATOR_ASSUMPTIONS = CALCULATOR_ASSUMPTIONS;
  protected readonly currentYear = new Date().getFullYear();
  protected readonly whatsappMessage =
    "Hello Tim's Energy, I'd like to get powered. Please help me with an energy solution.";

  private readonly platformId = inject(PLATFORM_ID);
  private readonly titleService = inject(Title);
  private readonly meta = inject(Meta);
  private loaderTimer?: number;
  private safetyTimer?: number;
  private fadeTimer?: number;
  private sectionObserver?: IntersectionObserver;

  constructor() {
    this.setSeo();
  }

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    document.body.classList.add('loading');
    this.safetyTimer = window.setTimeout(() => this.dismissPreloader(), 4000);
    this.loaderTimer = window.setTimeout(() => this.dismissPreloader(), 850);
  }

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    this.setupSectionObserver();
    this.updateScrollState();
  }

  ngOnDestroy(): void {
    this.sectionObserver?.disconnect();
    this.clearTimer(this.loaderTimer);
    this.clearTimer(this.safetyTimer);
    this.clearTimer(this.fadeTimer);
    if (isPlatformBrowser(this.platformId)) document.body.classList.remove('loading');
  }

  protected get estimatedSavings(): number {
    const propertyFactor = CALCULATOR_ASSUMPTIONS.propertyFactors[this.propertyType];
    const usageFactor = CALCULATOR_ASSUMPTIONS.usageFactors[this.usageLevel];
    return Math.round(this.validMonthlySpend * propertyFactor * usageFactor);
  }

  protected get validMonthlySpend(): number {
    return Number.isFinite(this.monthlySpend)
      ? Math.min(1_000_000_000, Math.max(0, this.monthlySpend))
      : 0;
  }

  protected get annualSavings(): number {
    return this.estimatedSavings * 12;
  }

  protected get estimatedPaybackMonths(): number {
    if (this.estimatedSavings <= 0) return 0;
    const systemEstimate = this.validMonthlySpend * CALCULATOR_ASSUMPTIONS.systemCostMonths[this.propertyType];
    return Math.max(1, Math.round(systemEstimate / this.estimatedSavings));
  }

  protected get afterPowerRatio(): number {
    if (this.validMonthlySpend <= 0) return 0;
    return Math.max(0, Math.min(100, Math.round(((this.validMonthlySpend - this.estimatedSavings) / this.validMonthlySpend) * 100)));
  }

  protected formatNaira(value: number): string {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      maximumFractionDigits: 0,
    }).format(value);
  }

  protected getWhatsAppUrl(message = this.whatsappMessage): string {
    return `https://wa.me/${this.whatsappNumber}?text=${encodeURIComponent(message)}`;
  }

  protected getCalculatorWhatsAppUrl(): string {
    const message = `${this.whatsappMessage}\n\nMy estimate:\nMonthly energy spend: ${this.formatNaira(this.validMonthlySpend)}\nProperty: ${this.propertyLabel(this.propertyType)}\nAppliance load: ${this.usageLabel(this.usageLevel)}\nEstimated monthly savings: ${this.formatNaira(this.estimatedSavings)}\nEstimated annual savings: ${this.formatNaira(this.annualSavings)}\nEstimated payback: ${this.estimatedPaybackMonths} months`;
    return this.getWhatsAppUrl(message);
  }

  protected navigateHome(event: MouseEvent): void {
    event.preventDefault();
    this.closeMenu();
    if (isPlatformBrowser(this.platformId)) {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
      document.getElementById('home')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      this.activeSection.set('home');
    }
  }

  protected closeMenu(): void {
    this.menuOpen.set(false);
    if (isPlatformBrowser(this.platformId)) document.body.classList.remove('menu-open');
  }

  protected toggleMenu(): void {
    const opening = !this.menuOpen();
    this.menuOpen.set(opening);
    if (!isPlatformBrowser(this.platformId)) return;
    document.body.classList.toggle('menu-open', opening);
    if (opening) {
      window.setTimeout(() => this.siteNav?.nativeElement.querySelector<HTMLElement>('.mobile-menu a')?.focus(), 0);
    } else {
      this.menuButton?.nativeElement.focus();
    }
  }

  protected onNavLinkClick(): void {
    if (this.menuOpen()) this.closeMenu();
  }

  protected onOutsideClick(event: MouseEvent): void {
    if (this.menuOpen() && !this.siteNav?.nativeElement.contains(event.target as Node)) {
      this.closeMenu();
    }
  }

  protected onGlobalKeydown(event: KeyboardEvent): void {
    if (!this.menuOpen()) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      this.closeMenu();
      this.menuButton?.nativeElement.focus();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = this.siteNav?.nativeElement.querySelectorAll<HTMLElement>(
      '.mobile-menu a[href], .mobile-menu button:not([disabled])',
    );
    if (!focusable?.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  protected async submitForm(kind: FormKind, event: SubmitEvent): Promise<void> {
    event.preventDefault();
    const isQuote = kind === 'quote';
    const setBusy: WritableSignal<boolean> = isQuote ? this.quoteSubmitting : this.contactSubmitting;
    const setStatus: WritableSignal<string> = isQuote ? this.quoteStatus : this.formStatus;
    const setError: WritableSignal<string> = isQuote ? this.quoteError : this.formError;
    setStatus.set('');
    setError.set('');
    if (isQuote && (!Number.isFinite(this.monthlySpend) || this.monthlySpend < 1000 || this.monthlySpend > 1_000_000_000)) {
      setError.set('Enter a monthly spend between ₦1,000 and ₦1,000,000,000 before requesting a quote.');
      return;
    }
    setBusy.set(true);

    const payload = isQuote
      ? {
          type: 'quote',
          name: this.quoteName.trim(),
          email: this.quoteEmail.trim(),
          phone: this.quotePhone.trim(),
          monthlySpend: this.validMonthlySpend,
          propertyType: this.propertyType,
          usageLevel: this.usageLevel,
          estimatedMonthlySavings: this.estimatedSavings,
          estimatedAnnualSavings: this.annualSavings,
          estimatedPaybackMonths: this.estimatedPaybackMonths,
        }
      : {
          type: 'contact',
          name: this.contactName.trim(),
          email: this.contactEmail.trim(),
          phone: this.contactPhone.trim(),
          message: this.contactMessage.trim(),
        };

    try {
      const response = await fetch(`${environment.API_ORIGIN}/api/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as ApiResponse;
      if (!response.ok) throw new Error(result.message || 'We could not send your request. Please try WhatsApp instead.');
      setStatus.set(result.message || 'Thanks — your request has been received. We’ll be in touch soon.');
      if (isQuote) {
        this.quoteName = '';
        this.quoteEmail = '';
        this.quotePhone = '';
      } else {
        this.contactName = '';
        this.contactEmail = '';
        this.contactPhone = '';
        this.contactMessage = '';
      }
    } catch (error) {
      setError.set(error instanceof Error ? error.message : 'Something went wrong. Please try WhatsApp instead.');
    } finally {
      setBusy.set(false);
    }
  }

  @HostListener('window:scroll')
  protected updateScrollState(): void {
    if (isPlatformBrowser(this.platformId)) this.isScrolled.set(window.scrollY > 18);
  }

  @HostListener('document:click', ['$event'])
  protected documentClick(event: MouseEvent): void {
    this.onOutsideClick(event);
  }

  @HostListener('document:keydown', ['$event'])
  protected documentKeydown(event: KeyboardEvent): void {
    this.onGlobalKeydown(event);
  }

  private propertyLabel(value: PropertyType): string {
    return { home: 'Home', 'small-business': 'Small business', commercial: 'Commercial' }[value];
  }

  private usageLabel(value: UsageLevel): string {
    return { light: 'Light', typical: 'Typical', heavy: 'Heavy' }[value];
  }

  private dismissPreloader(): void {
    if (!this.preloaderVisible() || this.preloaderLeaving()) return;
    this.preloaderLeaving.set(true);
    this.clearTimer(this.safetyTimer);
    this.fadeTimer = window.setTimeout(() => {
      this.preloaderVisible.set(false);
      document.body.classList.remove('loading');
    }, 350);
  }

  private clearTimer(timer: number | undefined): void {
    if (timer !== undefined && isPlatformBrowser(this.platformId)) window.clearTimeout(timer);
  }

  private setupSectionObserver(): void {
    if (typeof IntersectionObserver === 'undefined') return;
    this.sectionObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) this.activeSection.set(visible.target.id);
      },
      { rootMargin: '-25% 0px -60% 0px', threshold: [0, 0.15, 0.4] },
    );
    this.navItems.forEach(({ id }) => {
      const section = document.getElementById(id);
      if (section) this.sectionObserver?.observe(section);
    });
  }

  private setSeo(): void {
    const title = 'Tim’s Energy | Solar & Backup Power Solutions Nigeria';
    const description =
      'Explore reliable energy solutions, solar installation, and inverter and battery backup for homes and businesses across Nigeria.';
    this.titleService.setTitle(title);
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ name: 'theme-color', content: '#0B1B3A' });
    this.meta.updateTag({ property: 'og:type', content: 'website' });
    this.meta.updateTag({ property: 'og:site_name', content: "Tim's Energy" });
    this.meta.updateTag({ property: 'og:title', content: title });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.updateTag({ property: 'og:url', content: environment.SITE_URL });
    this.meta.updateTag({ property: 'og:image', content: `${environment.SITE_URL}/assets/og-image.png` });
    this.meta.updateTag({ name: 'twitter:card', content: 'summary_large_image' });
    this.meta.updateTag({ name: 'twitter:title', content: title });
    this.meta.updateTag({ name: 'twitter:description', content: description });
    this.meta.updateTag({ name: 'twitter:image', content: `${environment.SITE_URL}/assets/og-image.png` });

    const doc = inject(DOCUMENT);
    let canonical = doc.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = doc.createElement('link');
      canonical.rel = 'canonical';
      doc.head.appendChild(canonical);
    }
    canonical.href = environment.SITE_URL;

    const structuredData = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': ['Organization', 'LocalBusiness'],
          name: "Tim's Energy",
          slogan: 'Energy Solutions You Can Rely On.',
          url: environment.SITE_URL,
          logo: `${environment.SITE_URL}/assets/logo.svg`,
          image: `${environment.SITE_URL}/assets/og-image.svg`,
          telephone: environment.CONTACT_PHONE,
          email: environment.CONTACT_EMAIL,
          areaServed: { '@type': 'Country', name: 'Nigeria' },
          description,
        },
        { '@type': 'WebSite', name: "Tim's Energy", url: environment.SITE_URL },
        {
          '@type': 'FAQPage',
          mainEntity: this.faqs.map(({ question, answer }) => ({
            '@type': 'Question',
            name: question,
            acceptedAnswer: { '@type': 'Answer', text: answer },
          })),
        },
      ],
    };
    let script = doc.getElementById('structured-data');
    if (!script) {
      script = doc.createElement('script');
      script.id = 'structured-data';
      script.setAttribute('type', 'application/ld+json');
      doc.head.appendChild(script);
    }
    script.textContent = JSON.stringify(structuredData);
  }
}

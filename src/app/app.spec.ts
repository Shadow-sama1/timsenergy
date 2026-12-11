import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
    })
      .compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render the energy solutions hero', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Reliable solar and backup power');
  });

  it('includes the calculator estimate in its WhatsApp message', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await fixture.whenStable();
    const link = fixture.nativeElement.querySelector('.calculator-results .button') as HTMLAnchorElement;
    const message = new URL(link.href).searchParams.get('text') ?? '';

    expect(message).toContain('Monthly energy spend:');
    expect(message).toContain('Estimated monthly savings:');
    expect(message).toContain('Estimated payback:');
  });
});

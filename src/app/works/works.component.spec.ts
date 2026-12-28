import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { WorksComponent } from './works.component';
import { works } from './works.component.data';

describe('WorksComponent', () => {
  let fixture: ComponentFixture<WorksComponent>;
  let component: WorksComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WorksComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(WorksComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('exposes page metadata used by the site chrome', () => {
    expect(component.name).toBe('works');
    expect(component.title).toBe('制作実績');
    expect(component.description).toContain('制作実績');
    expect(component.keywords).toContain('制作実績');
    for (const work of works) {
      expect(component.keywords).toContain(work.title);
    }
  });

  it('renders every work title, client, and inquiry link', () => {
    const element: HTMLElement = fixture.nativeElement;
    const text = element.textContent ?? '';

    expect(element.querySelectorAll('.card').length).toBe(works.length);
    for (const work of works) {
      expect(text).toContain(work.title);
      expect(text).toContain(work.client);
    }

    const inquiryLinks = [...element.querySelectorAll('a')].filter((anchor) =>
      (anchor.textContent ?? '').includes('類似案件のご相談'),
    );
    expect(inquiryLinks.length).toBe(works.length);
    expect(inquiryLinks.every((anchor) => anchor.getAttribute('href') === '/inquiry')).toBe(true);
    expect(text).toContain('お問い合わせフォームへ');
  });

  it('renders public links only for works that have them', () => {
    const element: HTMLElement = fixture.nativeElement;
    const externalLinks = [...element.querySelectorAll('a[target="_blank"]')];
    const expected = works.filter((work) => work.link);

    expect(externalLinks.length).toBe(expected.length);
    for (const work of expected) {
      const link = externalLinks.find((anchor) => anchor.getAttribute('href') === work.link?.url);
      expect(link?.textContent?.trim()).toBe(work.link?.text);
    }
  });

  it('renders every thumbnail as a labeled button with alt text', () => {
    const element: HTMLElement = fixture.nativeElement;
    const buttons = [...element.querySelectorAll('button.thumbnail')] as HTMLButtonElement[];
    const images = works.flatMap((work) => work.images);

    expect(buttons.length).toBe(images.length);
    buttons.forEach((button, index) => {
      const image = images[index];
      const img = button.querySelector('img');

      expect(button.type).toBe('button');
      expect(button.getAttribute('aria-label')).toBe(`${image.alt}を拡大表示`);
      expect(img?.getAttribute('src')).toBe(image.thumb);
      expect(img?.getAttribute('alt')).toBe(image.alt);
    });
  });

  it('opens the lightbox on the clicked image of the matching work', () => {
    const work = works[0];
    const image = work.images[2];

    component.openLightbox(image.src);

    expect(component.sources()).toEqual(work.images.map((item) => item.src));
    expect(component.slide()).toBe(3);
    expect(component.toggler()).toBe(true);
  });

  it('toggles the lightbox again when another image is opened', () => {
    component.openLightbox(works[0].images[0].src);
    component.openLightbox(works[1].images[1].src);

    expect(component.sources()).toEqual(works[1].images.map((image) => image.src));
    expect(component.slide()).toBe(2);
    expect(component.toggler()).toBe(false);
  });

  it('ignores unknown image sources', () => {
    component.openLightbox('/images/does-not-exist.jpg');

    expect(component.sources()).toEqual([]);
    expect(component.slide()).toBe(0);
    expect(component.toggler()).toBe(false);
  });

  it('opens the lightbox when a thumbnail button is clicked', () => {
    const thumbnail: HTMLButtonElement | null = fixture.nativeElement.querySelector('button.thumbnail');
    expect(thumbnail).toBeTruthy();

    thumbnail?.click();
    fixture.detectChanges();

    expect(component.sources()).toEqual(works[0].images.map((image) => image.src));
    expect(component.slide()).toBe(1);
    expect(component.toggler()).toBe(true);
  });
});

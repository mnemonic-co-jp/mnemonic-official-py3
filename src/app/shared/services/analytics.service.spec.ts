import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AnalyticsService } from './analytics.service';

describe('AnalyticsService', () => {
  let service: AnalyticsService;
  let router: Router;
  let gtagSpy: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    gtagSpy = vi.fn();
    (globalThis as { gtag?: typeof gtagSpy }).gtag = gtagSpy;

    await TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: '', component: class {} },
          { path: 'about', component: class {} },
          { path: 'blog/:id', component: class {} },
        ]),
      ],
    }).compileComponents();

    service = TestBed.inject(AnalyticsService);
    router = TestBed.inject(Router);
    service.start();
  });

  afterEach(() => {
    delete (globalThis as { gtag?: typeof gtagSpy }).gtag;
  });

  it('sends one page_view after navigation with title and location', async () => {
    document.title = 'ニーモニックについて | ニモニク - 株式会社ニーモニック';
    await router.navigateByUrl('/about');
    await Promise.resolve();
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(gtagSpy).toHaveBeenCalledTimes(1);
    expect(gtagSpy).toHaveBeenCalledWith('event', 'page_view', {
      page_title: 'ニーモニックについて | ニモニク - 株式会社ニーモニック',
      page_location: location.href,
      page_path: '/about',
    });
  });

  it('waits for the blog title before sending page_view', async () => {
    document.title = 'ブログ記事 | ニモニク - 株式会社ニーモニック';
    await router.navigateByUrl('/blog/123');
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(gtagSpy).not.toHaveBeenCalled();

    document.title = 'ブログ記事: テスト記事 | ニモニク - 株式会社ニーモニック';
    service.notifyBlogTitleReady();

    expect(gtagSpy).toHaveBeenCalledTimes(1);
    expect(gtagSpy).toHaveBeenCalledWith('event', 'page_view', {
      page_title: 'ブログ記事: テスト記事 | ニモニク - 株式会社ニーモニック',
      page_location: location.href,
      page_path: '/blog/123',
    });
  });
});

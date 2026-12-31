import { Component, AfterViewInit, DestroyRef, inject, signal } from '@angular/core';
import { CommonModule, DOCUMENT } from '@angular/common';
import { NavigationEnd, Router, RouterModule, RouterOutlet } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NgbToastModule } from '@ng-bootstrap/ng-bootstrap';
import { filter } from 'rxjs';
import { format } from 'date-fns';
import { ToastService } from '../shared/services/toast.service';
import { SeoService } from '../shared/services/seo.service';

interface ComponentRef {
  name?: string;
  title?: string;
  description?: string;
  keywords?: string;
}

interface AdsWindow extends Window {
  adsbygoogle?: unknown[];
}

const ADSENSE_CLIENT = 'ca-pub-4887705385405786';
const ADSENSE_SLOT = '1560402219';

@Component({
  standalone: true,
  imports: [CommonModule, RouterModule, RouterOutlet, NgbToastModule],
  templateUrl: './base.component.html',
  styleUrls: ['./base.component.scss'],
})
export class BaseComponent implements AfterViewInit {
  isHome = signal<boolean>(false);
  is404 = signal<boolean>(false);
  private document = inject(DOCUMENT);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);
  private seo = inject(SeoService);
  toastService = inject(ToastService);
  currentYear: string = format(new Date(), 'yyyy');
  private viewReady = false;
  private loadedAdUrl: string | null = null;

  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.refreshSidebarAd());
  }

  ngAfterViewInit(): void {
    this.viewReady = true;
    this.refreshSidebarAd();
  }

  onActivate(componentRef: ComponentRef) {
    // NOTE: 変更タイミングをずらさないと NG0100 のエラーになる
    setTimeout(() => {
      this.isHome.set(componentRef?.name === 'home');
      this.is404.set(componentRef?.name === 'not-found');
    });
    const robots = componentRef?.name === 'blog-detail' && this.router.url.includes('/preview')
      ? 'noindex, nofollow'
      : null;
    const page = Number(this.router.parseUrl(this.router.url).queryParams['page'] || '1');
    const title = componentRef?.name === 'blog' && page > 1
      ? `ブログ記事一覧（${page}ページ目）`
      : componentRef?.title;
    this.seo.apply({
      title,
      description: componentRef?.description,
      path: this.router.url,
      robots,
    });
  }

  private refreshSidebarAd(): void {
    if (!this.viewReady) {
      return;
    }

    const url = this.router.url;
    if (this.loadedAdUrl === url) {
      return;
    }

    const host = this.document.getElementById('adsense-slot');
    if (!host) {
      return;
    }

    this.loadedAdUrl = url;
    host.replaceChildren();

    const ins = this.document.createElement('ins');
    ins.className = 'adsbygoogle';
    ins.setAttribute('style', 'display:inline-block;background-color:#f0f0f0;width:158px;height:450px');
    ins.setAttribute('data-ad-client', ADSENSE_CLIENT);
    ins.setAttribute('data-ad-slot', ADSENSE_SLOT);
    host.appendChild(ins);

    const adsWindow = this.document.defaultView as AdsWindow | null;
    if (!adsWindow) {
      return;
    }

    try {
      adsWindow.adsbygoogle = adsWindow.adsbygoogle || [];
      adsWindow.adsbygoogle.push({});
    } catch {
      // AdSense 未読込や処理済み枠への再 push は無視する
    }
  }
}

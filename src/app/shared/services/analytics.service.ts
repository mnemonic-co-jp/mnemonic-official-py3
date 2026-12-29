import { Injectable, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { NavigationEnd, Router } from '@angular/router';

declare let gtag: ((...args: unknown[]) => void) | undefined;

@Injectable({
  providedIn: 'root',
})
export class AnalyticsService {
  private router = inject(Router);
  private document = inject(DOCUMENT);
  private started = false;
  private navigationId = 0;
  private pendingBlogPath: string | null = null;
  private readyBlogPath: string | null = null;

  start(): void {
    if (this.started) {
      return;
    }
    this.started = true;

    this.router.events.subscribe((event) => {
      if (!(event instanceof NavigationEnd)) {
        return;
      }

      const pagePath = event.urlAfterRedirects;
      const navigationId = ++this.navigationId;
      // 初回表示では NavigationEnd の時点で onActivate によるタイトル更新がまだ終わっていない
      setTimeout(() => {
        if (navigationId !== this.navigationId) {
          return;
        }
        this.trackNavigation(pagePath);
      });
    });
  }

  private trackNavigation(pagePath: string): void {
    if (this.isBlogDetailPath(pagePath)) {
      this.pendingBlogPath = pagePath;
      if (this.pathsMatch(this.readyBlogPath, pagePath)) {
        this.flushPendingBlogPageView();
      }
      return;
    }

    this.pendingBlogPath = null;
    this.readyBlogPath = null;
    this.sendPageView(pagePath);
  }

  notifyBlogTitleReady(): void {
    this.readyBlogPath = this.router.url;
    if (this.pendingBlogPath && this.pathsMatch(this.pendingBlogPath, this.readyBlogPath)) {
      this.flushPendingBlogPageView();
    }
  }

  private flushPendingBlogPageView(): void {
    if (!this.pendingBlogPath) {
      return;
    }
    const pagePath = this.pendingBlogPath;
    this.pendingBlogPath = null;
    this.readyBlogPath = null;
    this.sendPageView(pagePath);
  }

  private sendPageView(pagePath: string): void {
    if (typeof gtag !== 'function') {
      return;
    }

    gtag('event', 'page_view', {
      page_title: this.document.title,
      page_location: this.document.location.href,
      page_path: pagePath,
    });
  }

  private isBlogDetailPath(url: string): boolean {
    return /^\/blog\/[^/?#]+/.test(this.normalizePath(url));
  }

  private pathsMatch(left: string | null, right: string | null): boolean {
    if (!left || !right) {
      return false;
    }
    return this.normalizePath(left) === this.normalizePath(right);
  }

  private normalizePath(url: string): string {
    return url.split('?')[0].split('#')[0];
  }
}

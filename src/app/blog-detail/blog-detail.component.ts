import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ActivatedRoute, Params } from '@angular/router';
import { differenceInCalendarMonths } from 'date-fns';
import { switchMap } from 'rxjs';
import { NgxTwitterWidgetsModule } from 'ngx-twitter-widgets';
import { MarkdownComponent } from 'ngx-markdown';
import { EntriesService } from '../shared/services/entries.service';
import { AnalyticsService } from '../shared/services/analytics.service';
import { SeoService } from '../shared/services/seo.service';
import { Entry } from '../shared/models/entry.model';

@Component({
  imports: [CommonModule, RouterModule, NgxTwitterWidgetsModule, MarkdownComponent],
  templateUrl: './blog-detail.component.html',
  styleUrl: './blog-detail.component.scss',
})
export class BlogDetailComponent {
  readonly name: string = 'blog-detail';
  readonly title: string = 'ブログ記事';
  readonly description: string = '株式会社ニーモニックの技術ブログ記事です。';
  readonly keywords: string = ',ブログ';
  private route = inject(ActivatedRoute);
  private entriesService = inject(EntriesService);
  private analytics = inject(AnalyticsService);
  private seo = inject(SeoService);
  entry = signal<Entry | null>(null);
  elapsedYears = signal<number>(0);
  isPreview = signal<boolean>(false);

  constructor() {
    this.route.params
      .pipe(
        switchMap((params: Params) => {
          this.isPreview.set(params['action'] === 'preview');
          return this.isPreview()
            ? this.entriesService.adminGet(+params['id'])
            : this.entriesService.get(+params['id']);
        }),
      )
      .subscribe({
        next: (entry: Entry) => this.applyEntry(entry),
        error: () => this.analytics.notifyBlogTitleReady(),
      });
  }

  private applyEntry(entry: Entry): void {
    this.entry.set(entry);
    // 経過年数を計算
    this.elapsedYears.set(Math.floor(differenceInCalendarMonths(new Date(), new Date(entry.date)) / 12));
    const description = this.seo.excerpt(entry.body || '') || `${entry.title} | 株式会社ニーモニックの技術ブログ`;
    this.seo.apply({
      title: `ブログ記事: ${entry.title}`,
      description,
      path: this.isPreview() ? `/blog/${entry.id}/preview` : `/blog/${entry.id}`,
      ogType: 'article',
      robots: this.isPreview() ? 'noindex, nofollow' : null,
      jsonLd: this.isPreview()
        ? []
        : [this.seo.organizationJsonLd(), this.seo.blogPostingJsonLd(entry)],
    });
    this.analytics.notifyBlogTitleReady();
  }
}

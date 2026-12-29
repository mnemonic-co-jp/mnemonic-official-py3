import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ActivatedRoute, Params } from '@angular/router';
import { Title, Meta } from '@angular/platform-browser';
import { differenceInCalendarMonths } from 'date-fns';
import { switchMap } from 'rxjs';
import { NgxTwitterWidgetsModule } from 'ngx-twitter-widgets';
import { MarkdownComponent } from 'ngx-markdown';
import { EntriesService } from '../shared/services/entries.service';
import { AnalyticsService } from '../shared/services/analytics.service';
import { Entry } from '../shared/models/entry.model';

const BASE_TITLE = 'ニモニク - 株式会社ニーモニック';

@Component({
  imports: [CommonModule, RouterModule, NgxTwitterWidgetsModule, MarkdownComponent],
  templateUrl: './blog-detail.component.html',
  styleUrl: './blog-detail.component.scss',
})
export class BlogDetailComponent {
  readonly name: string = 'blog-detail';
  readonly title: string = 'ブログ記事';
  readonly description: string = 'ブログ記事のページです。';
  readonly keywords: string = ',ブログ';
  private route = inject(ActivatedRoute);
  private titleService = inject(Title);
  private meta = inject(Meta);
  private entriesService = inject(EntriesService);
  private analytics = inject(AnalyticsService);
  entry = signal<Entry | null>(null);
  elapsedYears = signal<number>(0);
  isPreview = signal<boolean>(false);

  constructor() {
    this.route.params
      .pipe(
        switchMap((params: Params) => {
          this.isPreview.set(params['action'] === 'preview');
          return this.entriesService.get(+params['id'], this.isPreview());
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
    // ページタイトルに記事名を付与する
    this.titleService.setTitle(`ブログ記事: ${entry.title} | ${BASE_TITLE}`);
    // description を変更
    this.meta.updateTag({
      name: 'description',
      content: `株式会社ニーモニックのオフィシャルサイト。ブログ記事"${entry.title}"のページです。`,
    });
    // keywords も変更
    this.meta.updateTag({
      name: 'keywords',
      content: `Mnemonic,ニーモニック,ニモニク,システム開発,エンジニア,ブログ,${entry.tags}`,
    });
    this.analytics.notifyBlogTitleReady();
  }
}

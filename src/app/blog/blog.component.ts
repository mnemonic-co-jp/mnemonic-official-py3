import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpResponse } from '@angular/common/http';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { EntriesService } from '../shared/services/entries.service';
import { SeoService } from '../shared/services/seo.service';
import { Entry, NoteEntry } from '../shared/models/entry.model';

interface EntryRequestParams {
  sort: string;
  fields: string;
  limit: number;
  offset: number;
}

const PER_PAGE = 20;

@Component({
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './blog.component.html',
  styleUrl: './blog.component.scss',
})
export class BlogComponent {
  readonly name: string = 'blog';
  readonly title: string = 'ブログ記事一覧';
  readonly description: string = '業務でつまずいた技術的な問題と、その解決の記録です。株式会社ニーモニックの技術ブログ。';
  readonly keywords: string = ',ブログ';
  private entriesService = inject(EntriesService);
  private seo = inject(SeoService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  entries = signal<Entry[]>([]);
  noteEntries = signal<NoteEntry[]>([]);
  entriesAreLoading = signal<boolean>(false);
  page = signal<number>(1);
  hasNextPage = signal<boolean>(false);

  constructor() {
    this.route.queryParamMap.subscribe((params) => {
      const rawPage = Number(params.get('page') || '1');
      const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
      this.page.set(page);
      this.seo.apply({
        title: page === 1 ? this.title : `ブログ記事一覧（${page}ページ目）`,
        description: this.description,
        path: page === 1 ? '/blog' : `/blog?page=${page}`,
      });
      this.fetchEntries();
      if (page === 1) {
        this.fetchNoteEntries();
      } else {
        this.noteEntries.set([]);
      }
    });
  }

  fetchEntries(): void {
    this.entriesAreLoading.set(true);
    const params: EntryRequestParams = {
      sort: '-date',
      fields: 'title,date,tags',
      limit: PER_PAGE,
      offset: (this.page() - 1) * PER_PAGE,
    };
    this.entriesService.fetch(params).subscribe({
      next: (response: HttpResponse<Entry[]>) => {
        this.entries.set(response.body as Entry[]);
        this.hasNextPage.set(Boolean(response.headers.get('X-Next-Cursor')));
        this.entriesAreLoading.set(false);
      },
      error: () => this.entriesAreLoading.set(false),
    });
  }

  fetchNoteEntries(): void {
    this.entriesService.fetchNoteEntries().subscribe({
      next: (response: NoteEntry[]) => {
        this.noteEntries.set(response as NoteEntry[]);
      }
    });
  }

  getJoinedTag(entry: Entry): string {
    return entry.tags.join(', ');
  }

  jumpTo(direction: number): void {
    const nextPage = this.page() + direction;
    if (nextPage < 1) {
      return;
    }
    this.router.navigate(['/blog'], {
      queryParams: nextPage === 1 ? {} : { page: nextPage },
    });
  }
}

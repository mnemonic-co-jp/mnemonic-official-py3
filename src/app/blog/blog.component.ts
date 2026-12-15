import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpResponse } from '@angular/common/http';
import { RouterModule } from '@angular/router';
import { EntriesService } from '../shared/services/entries.service';
import { Entry, NoteEntry } from '../shared/models/entry.model';

interface EntryRequestParams {
  sort: string;
  fields: string;
  limit: number;
  cursor?: string;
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
  readonly description: string = 'ブログ記事一覧のページです。';
  readonly keywords: string = ',ブログ';
  private entriesService = inject(EntriesService);
  entries = signal<Entry[]>([]);
  noteEntries = signal<NoteEntry[]>([]);
  entriesAreLoading = signal<boolean>(false);
  page = signal<number>(1);
  cursors = signal<(string | null)[]>([null]);

  constructor() {
    this.fetchEntries();
    this.fetchNoteEntries();
  }

  fetchEntries(): void {
    this.entriesAreLoading.set(true);
    const params: EntryRequestParams = {
      sort: '-date',
      fields: 'title,date,tags',
      limit: PER_PAGE,
    };
    const cursor = this.cursors()[this.page() - 1];
    if (cursor) {
      params.cursor = cursor;
    }
    this.entriesService.fetch(params).subscribe({
      next: (response: HttpResponse<Entry[]>) => {
        this.entries.set(response.body as Entry[]);
        this.entriesAreLoading.set(false);
        const nextCursor = response.headers.get('X-Next-Cursor');
        if (nextCursor) {
          if (!this.cursors()[this.page() - 2]) {
            this.cursors.update((value) => [...value, nextCursor]);
          }
        }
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
    this.page.update((value) => value + direction);
    this.fetchEntries();
    if (this.page() === 1) {
      this.fetchNoteEntries();
    }
  }
}

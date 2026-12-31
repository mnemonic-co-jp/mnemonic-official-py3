import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FsLightbox } from 'fslightbox-angular';
import { works } from './works.component.data';

@Component({
  standalone: true,
  imports: [CommonModule, RouterModule, FsLightbox],
  styleUrl: './works.component.scss',
  templateUrl: './works.component.html',
})
export class WorksComponent {
  readonly name: string = 'works';
  readonly title: string = '制作実績';
  readonly description: string = '太陽光発電所オーナー向けポータルや認証システムなど、株式会社ニーモニックが手がけた制作実績です。';
  readonly keywords: string = ',制作実績,' + works.map(work => work.title).join(',');
  works = works;
  toggler = signal<boolean>(false);
  slide = signal<number>(0);
  sources = signal<string[]>([]);

  openLightbox(src: string): void {
    const targetWork = this.works.find(work => work.images.some(image => image.src === src));
    if (!targetWork) {
      return;
    }
    this.sources.set(targetWork.images.map(image => image.src));
    this.slide.set(targetWork.images.findIndex(image => image.src === src) + 1);
    this.toggler.set(!this.toggler());
  }
}

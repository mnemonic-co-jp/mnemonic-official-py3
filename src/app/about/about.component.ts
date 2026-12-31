import { Component } from '@angular/core';

@Component({
  standalone: true,
  imports: [],
  templateUrl: './about.component.html',
  styleUrl: './about.component.scss',
})
export class AboutComponent {
  readonly name: string = 'about';
  readonly title: string = 'ニーモニックについて';
  readonly description: string = '株式会社ニーモニックの会社概要と、代表取締役・小林宗明のプロフィールです。';
  readonly keywords: string = ',会社概要';
}

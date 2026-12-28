export interface WorkImage {
  src: string;
  thumb: string;
  alt: string;
}

export interface Work {
  title: string;
  client: string;
  description: string[];
  link?: {
    text: string;
    url: string;
  };
  images: WorkImage[];
}

export const works: Work[] = [
  {
    title: '太陽光発電所オーナー向けポータル「そらいろスコア」',
    client: 'そらいろスコア事務局',
    description: [
      '日本全国の太陽光発電設備の公開データを集約し、マップ検索・スコア表示・参考価格の提示ができるポータルサイトです。収支シミュレーションや FIT 年次報告支援、運営・売却相談への導線も含めて構築しています。',
      '要件定義から設計・実装・導入までを担当。途中で一度サービスを休止した後に新しい環境（Cloud Run + Cloud SQL）で再構築し、原罪もさらなる機能追加を進めています。サーバサイドは FastAPI（Python）、フロントは Angular で実装。'
    ],
    link: {
      text: 'sorasco.com',
      url: 'https://sorasco.com'
    },
    images: [
      {
        src: '/images/works_sorasco-01.jpg',
        thumb: '/images/works_sorasco-01-thumb.jpg',
        alt: 'そらいろスコアのトップページ'
      },
      {
        src: '/images/works_sorasco-02.jpg',
        thumb: '/images/works_sorasco-02-thumb.jpg',
        alt: 'そらいろスコアのマップ検索画面'
      },
      {
        src: '/images/works_sorasco-03.jpg',
        thumb: '/images/works_sorasco-03-thumb.jpg',
        alt: 'そらいろスコアの発電所詳細画面'
      },
      {
        src: '/images/works_sorasco-04.jpg',
        thumb: '/images/works_sorasco-04-thumb.jpg',
        alt: 'そらいろスコアの収支シミュレーション画面'
      }
    ]
  },
  {
    title: 'DBJ Green Building 認証 自己査定システム',
    client: '株式会社日本政策投資銀行',
    description: [
      '政府系金融機関が運営するビルディング認証について、物件オーナーなどが事前に自己査定を行なうことができるサイトです。用途ごとの設問に回答するとおよその認証ランクが確認でき、正式な申し込みや仮評価の依頼にも進めます。',
      '事前コンサルティングやインフラ提案を含めて担当。設問は毎年更新されアセットも追加されるため、現在も継続して対応しています。サーバサイドは Go、フロントは Angular で実装。Google App Engine 上で運用しています。'
    ],
    link: {
      text: 'igb-self-assessment.online',
      url: 'https://igb-self-assessment.online/'
    },
    images: [
      {
        src: '/images/works_igb-self-assessment-01.jpg',
        thumb: '/images/works_igb-self-assessment-01-thumb.jpg',
        alt: 'DBJ Green Building 認証 自己査定システムのトップページ'
      },
      {
        src: '/images/works_igb-self-assessment-02.jpg',
        thumb: '/images/works_igb-self-assessment-02-thumb.jpg',
        alt: 'DBJ Green Building 認証 自己査定システムの設問画面'
      },
      {
        src: '/images/works_igb-self-assessment-03.jpg',
        thumb: '/images/works_igb-self-assessment-03-thumb.jpg',
        alt: 'DBJ Green Building 認証 自己査定システムの結果画面'
      },
      {
        src: '/images/works_igb-self-assessment-04.jpg',
        thumb: '/images/works_igb-self-assessment-04-thumb.jpg',
        alt: 'DBJ Green Building 認証 自己査定システムの仮評価申し込み画面'
      }
    ]
  },
  {
    title: '健康関連商品の販売管理システムおよび公式 EC サイト',
    client: '非公開（入浴剤メーカー）',
    description: [
      '入浴剤をはじめとする健康関連商品を扱う企業の販売管理システムを構築しました。当初は発注・請求管理からスタートし、その後 EC サイトの構築や仕入先向けサイト、請求書 PDF 生成など、機能を段階的に拡張し続けています。',
      '事前コンサルティングやインフラ提案を含めて担当。現在も細かい機能修正など継続して対応しています。サーバサイドは FastAPI（Python）、フロントは Angular で実装。Google App Engine 上で運用しています。'
    ],
    images: [
      {
        src: '/images/works_hottab-01.jpg',
        thumb: '/images/works_hottab-01-thumb.jpg',
        alt: '公式 EC サイトの商品一覧画面'
      },
      {
        src: '/images/works_hottab-02.jpg',
        thumb: '/images/works_hottab-02-thumb.jpg',
        alt: '販売管理システムの発注履歴画面'
      },
      {
        src: '/images/works_hottab-03.jpg',
        thumb: '/images/works_hottab-03-thumb.jpg',
        alt: '販売管理システムの請求処理画面'
      },
      {
        src: '/images/works_hottab-04.jpg',
        thumb: '/images/works_hottab-04-thumb.jpg',
        alt: '販売管理システムの注文データ一覧画面'
      }
    ]
  },
  {
    title: 'レンタル倉庫の賃貸申込サイト',
    client: '非公開（全国展開するレンタル倉庫業者）',
    description: [
      '全国展開するレンタル倉庫業者のウェブサイト経由で入る契約申し込みを受け付けるサイトです。既存の顧客管理システムと連携し、申込者の情報を円滑に取り込めるようにしています。',
      '事前コンサルティングやインフラ提案を含めて担当。サーバサイドは Go、フロントは Angular で実装。Google App Engine 上で運用しています。'
    ],
    images: [
      {
        src: '/images/works_landpia-register-01.jpg',
        thumb: '/images/works_landpia-register-01-thumb.jpg',
        alt: 'レンタル倉庫の契約申し込み画面'
      },
      {
        src: '/images/works_landpia-register-02.jpg',
        thumb: '/images/works_landpia-register-02-thumb.jpg',
        alt: 'レンタル倉庫の本人確認書類登録画面'
      }
    ]
  }
];

export interface SeriesConfig {
  extraMonitoredCollectionId?: string;
  rollingDatesFrom?: string;
  foreignSeriesId: string;
  qualityProfileId: number;
  library: boolean;
}

export const SERIES: SeriesConfig[] = [
  {
    foreignSeriesId: '46f7c8eb-6891-8ecd-ab8e-198078e4c0e9',
    library: true,
    qualityProfileId: 4,
  },
  {
    foreignSeriesId: 'a22ac950-94a7-81c5-966b-48e0e53da583',
    library: true,
    qualityProfileId: 4,
  },
  {
    foreignSeriesId: 'd4e34ef9-2fc7-8cff-9dc3-e54efc83e0c1',
    library: true,
    qualityProfileId: 4,
  },
  {
    foreignSeriesId: 'f71acf94-d800-89d6-8e53-48d3e4e91a85',
    library: false,
    qualityProfileId: 4,
  },
  {
    foreignSeriesId: '461aa5d3-6fb6-8463-b21a-4f50b12ab306',
    library: false,
    qualityProfileId: 4,
  },
  {
    foreignSeriesId: '2bd006fa-d41a-8b97-b044-b37b01e70a93',
    qualityProfileId: 4,
    library: true,
  },
  {
    foreignSeriesId: 'cf2eb6e3-7ec7-80bc-af67-f5616aa9252e',
    library: true,
    qualityProfileId: 4,
  },
  {
    foreignSeriesId: 'de5e0000-0000-8000-8000-000000000001',
    rollingDatesFrom: '2026-01-05',
    library: true,
    qualityProfileId: 4,
  },
  {
    foreignSeriesId: '10940343-88ae-80eb-9cac-28363ef2197a',
    library: true,
    qualityProfileId: 4,
  },
  {
    foreignSeriesId: 'cc25a5c0-69e5-8746-9438-3ba5fe520a17',
    library: true,
    qualityProfileId: 4,
  },
  {
    foreignSeriesId: 'c196b756-3dbf-88f6-9a59-56b8385aaf7b',
    library: true,
    qualityProfileId: 4,
  },
  {
    foreignSeriesId: '527b1c91-f4ba-8f42-a039-5c66f34994b6',
    library: true,
    qualityProfileId: 4,
  },
  {
    foreignSeriesId: '75148231-2037-8a6b-97da-20b874b5d486',
    library: false,
    qualityProfileId: 4,
  },
  {
    foreignSeriesId: 'cbd79c7e-13c2-8bce-869b-9dda4cbc7739',
    library: false,
    qualityProfileId: 4,
  },
  {
    foreignSeriesId: '6e93bbd6-035a-83d9-bddc-4f4016903348',
    library: false,
    qualityProfileId: 4,
  },
  {
    foreignSeriesId: 'd8dbb0ff-46ab-829c-8d9c-cc03d4df0173',
    library: false,
    qualityProfileId: 4,
  },
  {
    foreignSeriesId: '14e7ae13-69c9-84a6-bca7-ad4f30666583',
    library: false,
    qualityProfileId: 4,
  },
  {
    foreignSeriesId: '5d8a6ac1-afe1-830d-a54b-fda29733f1bc',
    library: false,
    qualityProfileId: 4,
  },
  {
    foreignSeriesId: '2bbf0b89-7810-8896-9190-e02d0d313b34',
    library: false,
    qualityProfileId: 4,
  },
  {
    foreignSeriesId: 'c668d6ea-112a-80c3-8c54-f224e5c68b98',
    library: false,
    qualityProfileId: 4,
  },
];

import { GLOBAL_DELAY_PROFILE_ORDER, ROOT_FOLDER } from '../constants';
import { JsonObject, JsonValue, Protocol } from '../DemoTypes';
import { seedProvider } from '../providers/providers';
import { qualityDefinitions } from '../qualities/model';
import { defaultQualityProfiles, PROFILE_IDS } from '../qualities/profiles';
import { Collections } from './items';

export const INDEXERS: {
  id: number;
  name: string;
  protocol: Protocol;
  implementation: string;
  values: Record<string, JsonValue>;
}[] = [
  {
    id: 1,
    name: 'Speech Bubble Indexer',
    protocol: 'usenet',
    implementation: 'Newznab',
    values: { baseUrl: 'https://speechbubble.example', apiKey: 'demo' },
  },
  {
    id: 2,
    name: 'Inkwell Indexer',
    protocol: 'usenet',
    implementation: 'Newznab',
    values: { baseUrl: 'https://inkwell.example', apiKey: 'demo' },
  },
  {
    id: 3,
    name: 'Screentone Indexer',
    protocol: 'torrent',
    implementation: 'Torznab',
    values: { baseUrl: 'https://screentone.example', apiKey: 'demo' },
  },
  {
    id: 4,
    name: 'Sweatdrop Indexer',
    protocol: 'torrent',
    implementation: 'Torznab',
    values: { baseUrl: 'https://sweatdrop.example', apiKey: 'demo' },
  },
];

export const DOWNLOAD_CLIENTS: Record<Protocol, string> = {
  usenet: 'Wobbly Teapot',
  torrent: 'Grumpy Toaster',
};

function compact<T>(items: (T | null)[]) {
  return items.filter((item): item is T => item !== null);
}

function seedSpecification(
  name: string,
  implementation: string,
  value: JsonValue,
  extra: JsonObject = {}
): JsonObject {
  return {
    name,
    implementation,
    negate: false,
    required: false,
    fields: [{ name: 'value', value }],
    ...extra,
  };
}

export function seedCollections(): Collections {
  return {
    tag: [
      { id: 1, label: 'kids' },
      { id: 2, label: '4k' },
    ],
    indexer: compact(
      INDEXERS.map((indexer) =>
        seedProvider(
          'indexer',
          indexer.implementation,
          indexer.id,
          indexer.name,
          {
            enableRss: true,
            enableAutomaticSearch: true,
            enableInteractiveSearch: true,
          },
          indexer.values
        )
      )
    ),
    downloadclient: compact([
      seedProvider(
        'downloadclient',
        'Sabnzbd',
        1,
        DOWNLOAD_CLIENTS.usenet,
        {},
        {
          host: 'wobbly-teapot',
          apiKey: 'demo',
        }
      ),
      seedProvider(
        'downloadclient',
        'QBittorrent',
        2,
        DOWNLOAD_CLIENTS.torrent,
        {},
        {
          host: 'grumpy-toaster',
          username: 'admin',
          password: 'demo',
        }
      ),
    ]),
    importlist: compact([
      seedProvider(
        'importlist',
        'PlexImport',
        1,
        'Plex Watchlist',
        {
          rootFolderPath: ROOT_FOLDER,
          qualityProfileId: PROFILE_IDS.medium,
        },
        { accessToken: 'demo' }
      ),
    ]),
    connection: compact([
      seedProvider(
        'connection',
        'Discord',
        1,
        'Discord',
        {
          onGrab: true,
          onDownload: true,
          onUpgrade: true,
          onImportComplete: true,
          onHealthIssue: true,
          onHealthRestored: true,
          onApplicationUpdate: true,
        },
        { webHookUrl: 'https://discord.com/api/webhooks/demo' }
      ),
      seedProvider(
        'connection',
        'PlexServer',
        2,
        'Plex Media Server',
        {
          onDownload: true,
          onUpgrade: true,
          onRename: true,
          onSeriesDelete: true,
          onWorkFileDelete: true,
          onWorkFileDeleteForUpgrade: true,
        },
        { host: 'plex', authToken: 'demo' }
      ),
    ]),
    pluginsource: [],
    metadata: compact(
      [
        ['ComicTagsMetadata', 'Comic Tags'],
        ['XbmcMetadata', 'Kodi (XBMC) / Emby'],
        ['RoksboxMetadata', 'Roksbox'],
        ['WdtvMetadata', 'WDTV'],
        ['PlexMetadata', 'Plex'],
      ].map(([implementation, name], index) =>
        seedProvider(
          'metadata',
          implementation,
          index + 1,
          name,
          { enable: index === 0 },
          {}
        )
      )
    ),
    customformat: [
      {
        id: 1,
        name: 'Digital release',
        includeCustomFormatWhenRenaming: false,
        specifications: [
          seedSpecification(
            'Digital',
            'ReleaseTitleSpecification',
            '\\bdigital\\b',
            { required: true }
          ),
          seedSpecification('Exclude ELQ', 'ResolutionSpecification', 1, {
            negate: true,
            required: true,
          }),
        ],
      },
      {
        id: 2,
        name: 'Repack/Proper',
        includeCustomFormatWhenRenaming: true,
        specifications: [
          seedSpecification(
            'Repack',
            'ReleaseTitleSpecification',
            '\\b(repack|proper)\\b'
          ),
        ],
      },
    ],
    delayprofile: [
      {
        id: 1,
        items: [
          { protocol: 'usenet', name: 'Usenet', allowed: true, delay: 0 },
          { protocol: 'torrent', name: 'Torrent', allowed: true, delay: 0 },
        ],
        bypassIfHighestQuality: true,
        bypassIfAboveCustomFormatScore: false,
        minimumCustomFormatScore: 0,
        order: GLOBAL_DELAY_PROFILE_ORDER,
        tags: [],
      },
    ],
    releaseprofile: [
      {
        id: 1,
        name: 'Hardcoded subtitles',
        enabled: true,
        required: [],
        ignored: ['HC', 'hardsub'],
        releaseDateRestriction: false,
        releaseDateGracePeriod: 0,
        allowVolumePackWithoutAllChaptersReleased: false,
        indexerIds: [],
        tags: [],
        excludedTags: [],
      },
    ],
    remotepathmapping: [],
    rootfolder: [{ id: 1, path: ROOT_FOLDER }],
    autotagging: [
      {
        id: 1,
        name: 'Kids',
        removeTagsAutomatically: true,
        tags: [1],
        specifications: [
          seedSpecification('Family', 'GenreSpecification', [
            'Animation',
            'Family',
            'Children',
          ]),
        ],
      },
    ],
    customfilter: [],
    importlistexclusion: [
      {
        id: 1,
        foreignSeriesId: 'a937304b-008a-824c-82f6-5faa29a138c8',
        title: 'Little Nemo in Slumberland',
      },
      {
        id: 2,
        foreignSeriesId: 'e91c6d49-ebf5-8f04-aecf-f808a27829c7',
        title: 'Krazy Kat',
      },
    ],
    qualityprofile: defaultQualityProfiles(),
    qualitydefinition: qualityDefinitions(),
  };
}

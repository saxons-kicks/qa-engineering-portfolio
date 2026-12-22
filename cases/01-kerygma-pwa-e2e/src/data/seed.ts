import type { SeedData } from './models';

export const SEED_IDS = {
  sermonMordomia: '11111111-1111-4111-8111-111111111111',
  sermonInedito: '22222222-2222-4222-8222-222222222222',
  seriesMordomia: '33333333-3333-4333-8333-333333333333',
  churchJardimEsperanca: '44444444-4444-4444-8444-444444444444',
  resourceAdministrador: '55555555-5555-4555-8555-555555555555',
} as const;

const CREATED_AT = '2026-10-01T10:00:00.000Z';
const UPDATED_AT = '2026-11-01T10:00:00.000Z';

const mordomiaBlocks: SeedData['sermons'][number]['blocks'] = [
  {
    id: 'block-opening',
    type: 'opening',
    title: 'Abertura',
    content: 'Bem-vindos! Hoje vamos refletir sobre o que significa administrar aquilo que Deus confia a nós.',
    generateSlide: true,
    order: 0,
    estimatedSeconds: 180,
  },
  {
    id: 'block-verse',
    type: 'verse',
    title: 'Texto Base',
    content:
      'Trazei todos os dízimos à casa do tesouro, para que haja mantimento na minha casa; e provai-me nisto, diz o Senhor dos Exércitos.',
    reference: 'Malaquias 3:10',
    generateSlide: true,
    order: 1,
    estimatedSeconds: 240,
  },
  {
    id: 'block-point',
    type: 'point',
    title: 'Administradores da Graça',
    content:
      'Reconhecer que tudo pertence a Deus muda a forma como administramos tempo, talentos e recursos.',
    generateSlide: true,
    order: 2,
    estimatedSeconds: 600,
  },
  {
    id: 'block-appeal',
    type: 'appeal',
    title: 'Um convite à fidelidade',
    content: 'O que você tem administrado com as próprias mãos e precisa entregar a Deus hoje?',
    generateSlide: true,
    order: 3,
    estimatedSeconds: 180,
  },
];

const mordomiaSlides: SeedData['sermons'][number]['slides'] = [
  {
    id: 'slide-cover',
    blockId: 'block-opening',
    layout: 'cover',
    title: 'Mordomia Cristã',
    subtitle: 'Administradores da Graça',
    body: 'Texto-base: Malaquias 3:10',
    speakerNotes: 'Nota do orador: abrir com uma pergunta sobre fidelidade.',
  },
  {
    id: 'slide-verse',
    blockId: 'block-verse',
    layout: 'verse',
    title: 'Texto Base',
    body:
      'Trazei todos os dízimos à casa do tesouro, para que haja mantimento na minha casa; e provai-me nisto, diz o Senhor dos Exércitos.',
    footer: 'Malaquias 3:10',
    speakerNotes: 'Nota do orador: ler o texto completo com ênfase na promessa.',
  },
  {
    id: 'slide-point',
    blockId: 'block-point',
    layout: 'bullets',
    title: 'Três marcas do administrador fiel',
    body:
      '1. Reconhece que tudo pertence a Deus\n2. Administra com transparência\n3. Investe no que permanece',
    speakerNotes: 'Nota do orador: contar a ilustração do administrador da fazenda.',
  },
  {
    id: 'slide-appeal',
    blockId: 'block-appeal',
    layout: 'appeal',
    title: 'Um convite à fidelidade',
    body: 'O que você tem administrado com as próprias mãos?',
    speakerNotes: 'Nota do orador: terminar com oração e um compromisso concreto.',
  },
];

const ineditoBlocks: SeedData['sermons'][number]['blocks'] = [
  {
    id: 'block-inedito-opening',
    type: 'opening',
    title: 'Abertura',
    content: 'Um convite para reencontrar esperança em meio às pressões da semana.',
    generateSlide: true,
    order: 0,
    estimatedSeconds: 180,
  },
  {
    id: 'block-inedito-verse',
    type: 'verse',
    title: 'Texto Base',
    content:
      'Ora, o Deus de esperança vos encha de todo o gozo e paz em crença, para que abundeis em esperança.',
    reference: 'Romanos 15:13',
    generateSlide: true,
    order: 1,
    estimatedSeconds: 240,
  },
  {
    id: 'block-inedito-appeal',
    type: 'appeal',
    title: 'Esperança que transborda',
    content: 'A esperança cristã não é otimismo; é confiança fundamentada no caráter de Deus.',
    generateSlide: true,
    order: 2,
    estimatedSeconds: 420,
  },
];

const ineditoSlides: SeedData['sermons'][number]['slides'] = [
  {
    id: 'slide-inedito-cover',
    blockId: 'block-inedito-opening',
    layout: 'cover',
    title: 'Sermão Inédito de Esperança',
    subtitle: 'Romanos 15:13',
    body: 'Um convite para reencontrar esperança.',
    speakerNotes: 'Nota do orador: este sermão ainda não foi pregado nesta igreja.',
  },
  {
    id: 'slide-inedito-verse',
    blockId: 'block-inedito-verse',
    layout: 'verse',
    title: 'Texto Base',
    body: 'Ora, o Deus de esperança vos encha de todo o gozo e paz em crença.',
    footer: 'Romanos 15:13',
    speakerNotes: 'Nota do orador: destacar a fonte da esperança.',
  },
  {
    id: 'slide-inedito-appeal',
    blockId: 'block-inedito-appeal',
    layout: 'appeal',
    title: 'Esperança que transborda',
    body: 'Onde você precisa voltar a esperar hoje?',
    speakerNotes: 'Nota do orador: concluir com um convite à confiança prática.',
  },
];

export const seedData: SeedData = {
  settings: [
    {
      id: 'default',
      locale: 'pt-BR',
      uiTheme: 'dark',
      preacherName: 'QA Portfolio',
      defaultContext: 'iasd',
      wordsPerMinute: 130,
      defaultThemeId: 'sanctuary-dark',
      activeBibleId: 'blivre',
      occasions: ['Culto Divino', 'Culto de Oração', 'Pequeno Grupo', 'Escola Sabatina'],
    },
  ],
  series: [
    {
      id: SEED_IDS.seriesMordomia,
      title: 'Mordomia',
      description: 'Série determinística sobre fidelidade e administração cristã.',
      themeTag: 'mordomia',
      color: '#f59e0b',
      createdAt: CREATED_AT,
      updatedAt: UPDATED_AT,
    },
  ],
  churches: [
    {
      id: SEED_IDS.churchJardimEsperanca,
      name: 'IASD Jardim Esperança',
      city: 'São Paulo',
      district: 'Zona Sul',
      audienceProfile: 'Famílias e jovens adultos',
      notes: 'Igreja determinística usada pelo Case 01.',
      presetContext: 'iasd',
      createdAt: CREATED_AT,
      updatedAt: UPDATED_AT,
    },
  ],
  preachingLogs: [],
  resources: [
    {
      id: SEED_IDS.resourceAdministrador,
      type: 'illustration',
      title: 'O Administrador da Fazenda',
      content:
        'Um administrador fiel não é aquele que acumula, mas aquele que cuida bem do que recebeu para servir.',
      source: 'Ilustração clássica de mordomia',
      tags: ['mordomia', 'fidelidade'],
      createdAt: CREATED_AT,
      updatedAt: UPDATED_AT,
    },
  ],
  sermons: [
    {
      id: SEED_IDS.sermonMordomia,
      title: 'Mordomia Cristã: Administradores da Graça',
      subtitle: 'Fidelidade que transforma o cotidiano',
      status: 'ready',
      mainScripture: 'Malaquias 3:10',
      tags: ['mordomia', 'fidelidade'],
      seriesId: SEED_IDS.seriesMordomia,
      seriesOrder: 1,
      themeId: 'sanctuary-dark',
      authorName: 'QA Portfolio',
      targetDurationMin: 32,
      blocks: mordomiaBlocks,
      slides: mordomiaSlides,
      versions: [
        {
          id: 'version-v1',
          label: 'v1 · inicial',
          notes: 'Versão determinística criada pelo seed do Case 01.',
          createdAt: CREATED_AT,
          themeId: 'sanctuary-dark',
          blocksSnapshot: mordomiaBlocks,
          slidesSnapshot: mordomiaSlides,
        },
      ],
      activeVersionLabel: 'v1 · inicial',
      createdAt: CREATED_AT,
      updatedAt: UPDATED_AT,
    },
    {
      id: SEED_IDS.sermonInedito,
      title: 'Sermão Inédito de Esperança',
      subtitle: 'Romanos 15:13',
      status: 'draft',
      mainScripture: 'Romanos 15:13',
      tags: ['esperança', 'inedito'],
      themeId: 'editorial-light',
      authorName: 'QA Portfolio',
      targetDurationMin: 28,
      blocks: ineditoBlocks,
      slides: ineditoSlides,
      versions: [],
      createdAt: CREATED_AT,
      updatedAt: UPDATED_AT,
    },
  ],
};

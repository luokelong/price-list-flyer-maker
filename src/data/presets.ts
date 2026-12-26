import type { IndustryPreset, PriceListFormState, ServiceSection } from '../types/print';

export const MAX_SECTIONS = 3;
export const MAX_TOTAL_ITEMS = 15;
export const MAX_ITEMS_PER_SECTION = 12;

export const LIMITS = {
  studioName: 40,
  heading: 30,
  footerText: 60,
  sectionTitle: 36,
  itemName: 42,
  itemPrice: 16,
  itemNote: 56,
} as const;

export const INDUSTRY_PRESETS: IndustryPreset[] = [
  {
    id: 'nail-beauty',
    label: 'Nail & Beauty',
    studioName: 'Beauty Studio',
    heading: 'PRICE LIST',
    footerText: 'WWW.YOURSTUDIO.COM',
    sections: [
      {
        id: 'sec-nails',
        title: 'NAIL SERVICES',
        items: [
          {
            id: 'item-1',
            name: 'MANICURE',
            price: '$65',
            note: '45 min · Cuticle care & gel polish',
          },
          {
            id: 'item-2',
            name: 'PEDICURE',
            price: '$65',
            note: '55 min · Warm soak, scrub & polish',
          },
          {
            id: 'item-3',
            name: 'DESIGN ADD-ON',
            price: '$25',
            note: 'Custom nail art or chrome finish',
          },
          {
            id: 'item-4',
            name: 'FRENCH',
            price: '$75',
            note: '50 min · Hand-painted sheer tips',
          },
          {
            id: 'item-5',
            name: 'SPA PEDICURE',
            price: '$85',
            note: '70 min · Mask & extended massage',
          },
        ],
      },
    ],
  },
  {
    id: 'hair-salon',
    label: 'Hair Salon',
    studioName: 'Atelier Hair',
    heading: 'SERVICE MENU',
    footerText: 'BOOKING@ATELIERHAIR.COM  ·  (555) 234-8910',
    sections: [
      {
        id: 'sec-cut',
        title: 'CUT & STYLING',
        items: [
          {
            id: 'hair-1',
            name: "WOMEN'S HAIRCUT",
            price: '$75',
            note: '60 min · Wash & signature blowout',
          },
          {
            id: 'hair-2',
            name: 'SIGNATURE BLOWOUT',
            price: '$55',
            note: '45 min · Smooth or soft waves',
          },
          {
            id: 'hair-3',
            name: 'EVENT UPDO',
            price: '$95',
            note: '60 min · Bridal & formal styling',
          },
        ],
      },
      {
        id: 'sec-color',
        title: 'COLOR & CARE',
        items: [
          {
            id: 'hair-4',
            name: 'FULL BALAYAGE',
            price: '$210',
            note: 'Includes custom gloss toner',
          },
          {
            id: 'hair-5',
            name: 'ROOT TOUCH-UP',
            price: '$95',
            note: 'Single-process coverage',
          },
          {
            id: 'hair-6',
            name: 'KERATIN MASK',
            price: '$45',
            note: 'Deep moisture add-on treatment',
          },
        ],
      },
    ],
  },
  {
    id: 'lash-brow',
    label: 'Lash & Brow',
    studioName: 'Velvet Lash Bar',
    heading: 'PRICE LIST',
    footerText: '@VELVETLASHBAR  ·  WWW.VELVETLASH.COM',
    sections: [
      {
        id: 'sec-lashes',
        title: 'LASH EXTENSIONS',
        items: [
          {
            id: 'lash-1',
            name: 'CLASSIC FULL SET',
            price: '$130',
            note: '90 min · Natural 1:1 definition',
          },
          {
            id: 'lash-2',
            name: 'HYBRID FULL SET',
            price: '$155',
            note: '110 min · Soft textured fullness',
          },
          {
            id: 'lash-3',
            name: '2–3 WEEK FILL',
            price: '$75',
            note: '60 min · Returning clients only',
          },
        ],
      },
      {
        id: 'sec-brows',
        title: 'BROW STUDIO',
        items: [
          {
            id: 'brow-1',
            name: 'BROW LAMINATION & TINT',
            price: '$85',
            note: '45 min · Sculpted feathered lift',
          },
          {
            id: 'brow-2',
            name: 'PRECISION BROW WAX',
            price: '$28',
            note: '20 min · Custom mapping & trim',
          },
        ],
      },
    ],
  },
  {
    id: 'spa-massage',
    label: 'Spa & Massage',
    studioName: 'Solace Day Spa',
    heading: 'TREATMENT MENU',
    footerText: 'WWW.SOLACEDAYSPA.COM  ·  BY APPOINTMENT',
    sections: [
      {
        id: 'sec-massage',
        title: 'MASSAGE THERAPY',
        items: [
          {
            id: 'spa-1',
            name: 'SWEDISH RELAXATION',
            price: '$110',
            note: '60 min · Gentle restorative pressure',
          },
          {
            id: 'spa-2',
            name: 'DEEP TISSUE RELIEF',
            price: '$130',
            note: '60 min · Targeted tension release',
          },
          {
            id: 'spa-3',
            name: 'HOT STONE RITUAL',
            price: '$150',
            note: '75 min · Warm basalt stones & aromatherapy',
          },
        ],
      },
      {
        id: 'sec-facial',
        title: 'FACIAL CARE',
        items: [
          {
            id: 'spa-4',
            name: 'HYDRATING GLOW FACIAL',
            price: '$125',
            note: '60 min · Enzyme peel & LED therapy',
          },
          {
            id: 'spa-5',
            name: 'SCULPTING GUA SHA',
            price: '$95',
            note: '45 min · Lymphatic lift & botanical oil',
          },
        ],
      },
    ],
  },
  {
    id: 'cafe-bakery',
    label: 'Cafe & Bakery',
    studioName: 'Maison Crumb',
    heading: 'DAILY MENU',
    footerText: 'OPEN DAILY 7AM – 4PM  ·  @MAISONCRUMB',
    sections: [
      {
        id: 'sec-pastries',
        title: 'ARTISAN PASTRIES',
        items: [
          {
            id: 'cafe-1',
            name: 'BUTTER CROISSANT',
            price: '$4.75',
            note: 'Cultured French butter, baked fresh',
          },
          {
            id: 'cafe-2',
            name: 'ALMOND BOSTOCK',
            price: '$5.50',
            note: 'Orange blossom syrup & frangipane',
          },
          {
            id: 'cafe-3',
            name: 'CARDAMOM KNOT',
            price: '$5.25',
            note: 'Freshly ground green cardamom',
          },
        ],
      },
      {
        id: 'sec-coffee',
        title: 'ESPRESSO BAR',
        items: [
          {
            id: 'cafe-4',
            name: 'HOUSE LATTE',
            price: '$5.50',
            note: 'Hot or iced · Oat or almond +$0.75',
          },
          {
            id: 'cafe-5',
            name: 'MATCHA CREAM',
            price: '$6.00',
            note: 'Ceremonial Uji matcha, lightly sweetened',
          },
          {
            id: 'cafe-6',
            name: 'COLD BREW',
            price: '$4.50',
            note: '18-hour single-origin steep',
          },
        ],
      },
    ],
  },
];

export function cloneSections(sections: ServiceSection[]): ServiceSection[] {
  return sections.map((section) => ({
    id: section.id,
    title: section.title,
    items: section.items.map((item) => ({
      id: item.id,
      name: item.name,
      price: item.price,
      note: item.note,
    })),
  }));
}

export function createDefaultFormState(): PriceListFormState {
  const defaultPreset = INDUSTRY_PRESETS[0];
  return {
    studioName: defaultPreset.studioName,
    heading: defaultPreset.heading,
    footerText: defaultPreset.footerText,
    sections: cloneSections(defaultPreset.sections),
    paperSize: 'letter',
    themeId: 'ink-saver',
  };
}

/** Single source of truth for the copyright year: always the current year, never hard-coded. */
export const getCopyrightYear = (now: Date = new Date()): number => now.getFullYear();
export const OWNER = 'Alankar Janawalekar';
export const copyrightLine = (now?: Date) => `© ${getCopyrightYear(now)} ${OWNER}. All Rights Reserved.`;
export const brandCopyrightLine = (now?: Date) => `PETALOGIC © ${getCopyrightYear(now)} ${OWNER}.`;

export const LINKS = {
  email: 'alankarjan@gmail.com',
  emailHref: 'mailto:alankarjan@gmail.com',
  phone: '+91 9152730741',
  whatsapp: 'https://wa.me/919152730741',
  instagram: 'https://www.instagram.com/alankar.jan',
  github: 'https://github.com/luciferjan',
  linkedin: 'https://linkedin.com/in/alankar-jan',
  portfolio: 'https://luciferjan.github.io/alankarjan-portfolio/',
  portfolioRepo: 'https://github.com/luciferjan/alankarjan-portfolio',
  datalens: 'https://github.com/luciferjan/DataLens',
} as const;

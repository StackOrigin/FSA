/** Production origin for canonical / social URLs. */
export const SITE_URL = 'https://futurestarsacademy.edu.np';

const SCHOOL_NAME = 'Future Stars Academy';
const HOME_TITLE = 'Future Stars Academy | English School in Lubhu, Lalitpur, Nepal';
const HOME_DESCRIPTION =
  'Future Stars Academy in Lubhu, Lalitpur — nurturing young learners with quality English-medium education, notices, gallery and admissions information.';

const ROUTES: Record<string, { title: string; description: string }> = {
  '/': { title: HOME_TITLE, description: HOME_DESCRIPTION },
  '/about': {
    title: `About Us | ${SCHOOL_NAME}`,
    description: `Learn about ${SCHOOL_NAME} in Lubhu, Lalitpur — our story, values and the learning environment we create for every child.`,
  },
  '/notice': {
    title: `Notices | ${SCHOOL_NAME}`,
    description: `Latest school notices, holidays and announcements from ${SCHOOL_NAME}, Lubhu, Lalitpur.`,
  },
  '/admissions': {
    title: `Admissions | ${SCHOOL_NAME}`,
    description: `Admission information, process and enquiry details for ${SCHOOL_NAME} in Lubhu, Lalitpur.`,
  },
  '/events': {
    title: `Events | ${SCHOOL_NAME}`,
    description: `School events, celebrations and activities at ${SCHOOL_NAME}, Lubhu, Lalitpur.`,
  },
  '/gallery': {
    title: `Gallery | ${SCHOOL_NAME}`,
    description: `Photos of school life, classrooms, events and achievements at ${SCHOOL_NAME}, Lubhu, Lalitpur.`,
  },
  '/contact': {
    title: `Contact | ${SCHOOL_NAME}`,
    description: `Contact ${SCHOOL_NAME}, Lubhu, Lalitpur — phone, email, location and school hours.`,
  },
};

function upsertMeta(selector: string, attribute: 'content' | 'href', value: string) {
  let element = document.head.querySelector(selector);
  if (!element) {
    element = document.createElement(selector.startsWith('link') ? 'link' : 'meta');
    if (selector.startsWith('link')) {
      element.setAttribute('rel', 'canonical');
    } else {
      const nameMatch = selector.match(/\[(?:name|property)="([^"]+)"/);
      if (nameMatch) {
        element.setAttribute(selector.includes('property=') ? 'property' : 'name', nameMatch[1]);
      }
    }
    document.head.appendChild(element);
  }
  element.setAttribute(attribute, value);
}

/** Applies per-route title, description, canonical and social tags. Admin routes are left alone. */
export function applyRouteSeo(pathname: string): void {
  if (pathname.startsWith('/admin')) return;

  const route = ROUTES[pathname] ?? ROUTES['/'];
  const url = `${SITE_URL}${pathname === '/' ? '/' : pathname}`;

  document.title = route.title;
  upsertMeta('meta[name="description"]', 'content', route.description);
  upsertMeta('link[rel="canonical"]', 'href', url);
  upsertMeta('meta[property="og:title"]', 'content', route.title);
  upsertMeta('meta[property="og:description"]', 'content', route.description);
  upsertMeta('meta[property="og:url"]', 'content', url);
  upsertMeta('meta[name="twitter:title"]', 'content', route.title);
  upsertMeta('meta[name="twitter:description"]', 'content', route.description);
  upsertMeta('meta[name="twitter:url"]', 'content', url);
}

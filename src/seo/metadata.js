import { posts, getPost } from '../blog/posts'
import { projects } from '../data/projects'
import { getImageMeta } from '../data/imageMeta'

export const SITE_URL = 'https://ahsan.foo'
export const SITE_NAME = 'Ahsan Ahmed'
export const DEFAULT_IMAGE = `${SITE_URL}/og-image.png?v=2`

export function getImageDimensions(src) {
  const meta = getImageMeta(src)
  return {
    width: meta.width || 1200,
    height: meta.height || 630,
  }
}

const PERSON_ID = `${SITE_URL}/#person`
const WEBSITE_ID = `${SITE_URL}/#website`

const AUTHOR = {
  '@type': 'Person',
  '@id': PERSON_ID,
  name: SITE_NAME,
  alternateName: ['InSynchronous', 'ahsan.foo'],
  url: `${SITE_URL}/`,
  image: DEFAULT_IMAGE,
  description:
    'SF Bay Area engineer building STM32 flight computers, spacecraft simulations, C++ rendering engines, PCBs, and open-source software under the handle InSynchronous.',
  sameAs: [
    'https://github.com/InSynchronous',
    'https://www.linkedin.com/in/ahsan-ahmed-646664371/',
  ],
  jobTitle: 'Aerospace, Simulation, Robotics & Graphics Programmer',
  knowsAbout: [
    'Aerospace engineering',
    'Flight computers',
    'STM32',
    'Embedded systems',
    'PCB design',
    'KiCad',
    'Robotics',
    'Orbital mechanics',
    'Spacecraft simulation',
    'C++',
    'OpenGL',
    'bgfx',
    'Graphics programming',
    'Verilog',
    'FPGA',
  ],
  email: 'me@ahsan.foo',
  address: {
    '@type': 'PostalAddress',
    addressLocality: 'SF Bay Area',
    addressRegion: 'CA',
    addressCountry: 'US',
  },
}

const AUTHOR_REF = {
  '@type': 'Person',
  '@id': PERSON_ID,
  name: SITE_NAME,
  url: `${SITE_URL}/`,
}

function breadcrumbs(items) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, item], i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name,
      item,
    })),
  }
}

const GAME_META = {
  '/tictactoe': {
    title: 'Tic-Tac-Toe',
    description:
      'Play tic-tac-toe against a bot or a friend over WebRTC with a room code. No accounts, no server, in-browser.',
  },
  '/connect4': {
    title: 'Connect 4',
    description:
      'Play Connect 4 against a bot or peer-to-peer with a room code. Drop pieces, first to four in any direction wins.',
  },
  '/2048': {
    title: '2048',
    description:
      'Slide and merge tiles to reach 2048 and keep going. A solo browser puzzle with best score saved locally.',
  },
  '/snake': {
    title: 'Snake',
    description:
      'Classic Snake on a 17×17 grid. Use arrow keys, WASD, swipe, or the on-screen pad. Best score saved locally.',
  },
  '/chess': {
    title: 'Chess',
    description:
      'Play chess against a bot, locally pass-and-play, or peer-to-peer with a room code. Full legal move checking and time controls.',
  },
  '/carrom': {
    title: 'Carrom',
    description:
      'Play carrom against the bot, two players on one screen, or peer-to-peer with a room code. Pocket coins and cover the queen.',
  },
  '/soccer': {
    title: 'Soccer',
    description:
      'A fast browser soccer game: drag to move, run into the ball to dribble, release to flick a shot. First to five beats the CPU.',
  },
  '/wave': {
    title: 'Wave',
    description:
      'Geometry Dash-style wave game: hold to climb, release to dive, and thread rising-speed gaps for a high score.',
  },
  '/tower-defence': {
    title: 'Tower Defence',
    description:
      'Build dart, cannon, frost, and sniper towers along a serpentine path to pop endless enemy waves and defend the base.',
  },
}

const STATIC_META = {
  '/': {
    title: 'Ahsan Ahmed | Flight Computers, Simulation & C++ Graphics',
    description:
      'Ahsan Ahmed (InSynchronous) builds STM32 flight computers, spacecraft simulations, robotics, C++ graphics engines, and PCBs in the SF Bay Area. Projects include OrbitalX, UltraHawk, Ballistic, and RendrX.',
    jsonLd: [
      AUTHOR,
      {
        '@type': 'WebSite',
        '@id': WEBSITE_ID,
        name: SITE_NAME,
        alternateName: ['ahsan.foo', 'InSynchronous'],
        url: `${SITE_URL}/`,
        author: AUTHOR_REF,
        publisher: AUTHOR_REF,
      },
    ],
  },
  '/blog': {
    title: 'Blog',
    description:
      'Writing on AI, C++, graphics programming, native desktop apps, and homelabbing by Ahsan Ahmed.',
    jsonLd: [
      {
        '@type': 'Blog',
        name: `${SITE_NAME} | Blog`,
        url: `${SITE_URL}/blog/`,
        author: AUTHOR_REF,
        blogPost: posts
          .filter((p) => !p.draft)
          .map((p) => ({
            '@type': 'BlogPosting',
            headline: p.title,
            description: p.summary,
            datePublished: p.date,
            url: `${SITE_URL}/blog/${p.slug}/`,
          })),
      },
      breadcrumbs([
        ['Home', `${SITE_URL}/`],
        ['Blog', `${SITE_URL}/blog/`],
      ]),
    ],
  },
  '/projects': {
    title: 'Projects',
    description:
      'Open-source hardware and software by Ahsan Ahmed: STM32-H7 flight computers, PCBs, C++ raytracers, voxel engines, orbital simulators, and agent tooling.',
    jsonLd: [
      {
        '@type': 'CollectionPage',
        name: `${SITE_NAME} | Projects`,
        url: `${SITE_URL}/projects/`,
        author: AUTHOR_REF,
        about: projects.map((p) => ({
          '@type': 'CreativeWork',
          name: p.title,
          description: p.description,
          url: `${SITE_URL}/projects/${p.slug}/`,
        })),
      },
      breadcrumbs([
        ['Home', `${SITE_URL}/`],
        ['Projects', `${SITE_URL}/projects/`],
      ]),
    ],
  },
  '/games': {
    title: 'Games',
    description:
      'Browser games by Ahsan Ahmed: peer-to-peer chess, tic-tac-toe, Connect 4 and carrom, plus soccer, tower defence, 2048, Snake, Wave, and blackjack.',
    noindex: true,
    jsonLd: [
      {
        '@type': 'CollectionPage',
        name: `${SITE_NAME} | Games`,
        url: `${SITE_URL}/games/`,
      },
    ],
  },
  '/horn': {
    title: "Gabriel's Horn",
    description:
      "Gabriel's horn: a surface with finite volume and infinite surface area. Slide the cut and watch the volume converge toward π.",
    jsonLd: [
      {
        '@type': 'WebPage',
        name: "Gabriel's Horn | Ahsan Ahmed",
        url: `${SITE_URL}/horn/`,
        mainEntity: {
          '@type': 'Thing',
          name: "Gabriel's Horn",
          description: 'A surface of revolution with finite volume and infinite surface area.',
        },
      },
    ],
  },
}

for (const [route, meta] of Object.entries(GAME_META)) {
  STATIC_META[route] = {
    ...meta,
    noindex: true,
    jsonLd: [
      {
        '@type': 'WebApplication',
        name: `${meta.title} | Ahsan Ahmed`,
        url: `${SITE_URL}${route}/`,
        description: meta.description,
        applicationCategory: 'GameApplication',
        operatingSystem: 'Web',
        author: { '@type': 'Person', name: SITE_NAME },
      },
    ],
  }
}

function normalizePath(pathname) {
  if (!pathname) return '/'
  let p = pathname.split('?')[0].split('#')[0]
  if (!p.startsWith('/')) p = `/${p}`
  if (p.length > 1 && p.endsWith('/')) p = p.slice(0, -1)
  return p
}

export function canonicalFor(pathname) {
  const path = normalizePath(pathname)
  return path === '/' ? `${SITE_URL}/` : `${SITE_URL}${path}/`
}

export function getRouteMeta(pathname) {
  const path = normalizePath(pathname)
  const staticMeta = STATIC_META[path]
  if (staticMeta) {
    return {
      title:
        path === '/'
          ? staticMeta.title
          : `${staticMeta.title} | ${SITE_NAME}`,
      description: staticMeta.description,
      canonical: canonicalFor(path),
      image: DEFAULT_IMAGE,
      imageAlt: `${SITE_NAME}: aerospace, simulation, robotics, graphics programming, circuit design`,
      type: 'website',
      noindex: Boolean(staticMeta.noindex),
      jsonLd: [{ '@context': 'https://schema.org', '@graph': staticMeta.jsonLd }],
    }
  }

  const blogMatch = /^\/blog\/([^/]+)$/.exec(path)
  if (blogMatch) {
    const post = getPost(blogMatch[1])
    if (post) {
      return {
        title: `${post.title} | ${SITE_NAME}`,
        description: post.summary,
        canonical: canonicalFor(path),
        image: DEFAULT_IMAGE,
        imageAlt: post.title,
        type: 'article',
        noindex: post.draft,
        article: {
          publishedTime: post.date,
          author: SITE_NAME,
          tags: post.tags,
        },
        jsonLd: [
          {
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'BlogPosting',
                headline: post.title,
                description: post.summary,
                datePublished: post.date,
                dateModified: post.date,
                author: AUTHOR_REF,
                publisher: AUTHOR_REF,
                image: DEFAULT_IMAGE,
                mainEntityOfPage: { '@type': 'WebPage', '@id': canonicalFor(path) },
                keywords: post.tags.join(', '),
                url: canonicalFor(path),
              },
              breadcrumbs([
                ['Home', `${SITE_URL}/`],
                ['Blog', `${SITE_URL}/blog/`],
                [post.title, canonicalFor(path)],
              ]),
            ],
          },
        ],
      }
    }
  }

  const projectMatch = /^\/projects\/([^/]+)$/.exec(path)
  if (projectMatch) {
    const project = projects.find((p) => p.slug === projectMatch[1])
    if (project) {
      const image = project.image.startsWith('http')
        ? project.image
        : `${SITE_URL}/${project.image.replace(/^\//, '')}`
      return {
        title: `${project.title} | ${SITE_NAME}`,
        description: project.description,
        canonical: canonicalFor(path),
        image,
        imageAlt: project.alt,
        type: 'article',
        noindex: false,
        jsonLd: [
          {
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'CreativeWork',
                name: project.title,
                description: project.description,
                url: canonicalFor(path),
                image,
                codeRepository: project.url,
                author: AUTHOR_REF,
                keywords: project.tech.join(', '),
              },
              breadcrumbs([
                ['Home', `${SITE_URL}/`],
                ['Projects', `${SITE_URL}/projects/`],
                [project.title, canonicalFor(path)],
              ]),
            ],
          },
        ],
      }
    }
  }

  return {
    title: `Page not found | ${SITE_NAME}`,
    description: 'The page you were looking for could not be found.',
    canonical: '',
    image: DEFAULT_IMAGE,
    imageAlt: SITE_NAME,
    type: 'website',
    noindex: true,
    jsonLd: [],
  }
}

export function isKnownPath(pathname) {
  const path = normalizePath(pathname)
  if (STATIC_META[path]) return true
  const blogMatch = /^\/blog\/([^/]+)$/.exec(path)
  if (blogMatch && getPost(blogMatch[1])) return true
  const projectMatch = /^\/projects\/([^/]+)$/.exec(path)
  return Boolean(projectMatch && projects.find((p) => p.slug === projectMatch[1]))
}

// Indexable routes: these are prerendered and listed in sitemap.xml.
export function getPrerenderPaths() {
  return [
    '/',
    '/blog/',
    '/projects/',
    '/horn/',
    ...posts.filter((p) => !p.draft).map((p) => `/blog/${p.slug}/`),
    ...projects.map((p) => `/projects/${p.slug}/`),
  ]
}

// Hidden games hub and game pages: prerendered so direct loads work, marked
// noindex, and left out of sitemap.xml and site navigation.
export function getSecretPaths() {
  return ['/games/', ...Object.keys(GAME_META).map((p) => `${p}/`)]
}

export function getStaticAppPages() {
  return [
    { path: '/neural/', title: 'MNIST Neural Network | Ahsan Ahmed', description: 'An animated black-and-white walkthrough of a real MNIST convolutional neural network: kernels, feature maps, flattening, and dense layers.', lastmod: '2026-12-25' },
  ]
}

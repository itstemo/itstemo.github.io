export const defaultLang = 'en';

export const ui = {
  en: {
    'nav.about': 'About',
    'nav.blog': 'Blog',
    'nav.contact': 'Contact',
    'meta.description': 'Temo Ojeda — data, software, and agaves.',
    'home.tagline': 'Data, software, and agaves.',
    'work.title': 'Selected projects',
    'work.barbechero': 'Barbechero',
    'work.barbechero.description': 'I built a bilingual field guide to our family’s mezcal. Each lot has a page for the agave, the place it grew, and the person who distilled it.',
    'work.maza': 'Daily Cash at Maza',
    'work.maza.description': 'I built the backend that calculated interest on savings, paid it into customers’ accounts, and let them know it had arrived.',
    'work.lyft': 'Real-time features at Lyft',
    'work.lyft.description': 'I built pipelines that turned rider and driver activity into signals for dynamic pricing and driver incentives.',
    'work.stripe': 'Dashboard previews at Stripe',
    'work.stripe.description': 'As an intern, I updated Stripe’s feature flag system and built a tool for engineers to preview changes to the Dashboard.',
    'nav.language': 'Cambiar a español',
    'nav.theme': 'Switch theme',
    'about.title': 'About',
    'about.p1':
      "I'm Temo. I spend most of my time working with data and software, and most of the " +
      'rest of it around agaves: growing them, learning about them, and appreciating what ' +
      'gets made from them.',
    'about.p2':
      "I'm currently a software engineer at Spotify. Before that I was at Lyft, working on " +
      'data infrastructure and real-time ML features, and at Maza, a consumer fintech ' +
      'startup, as a product engineer.',
    'about.p3':
      'This site is where those meet: notes on data and engineering, and the ' +
      'occasional dispatch from the agave world.',
    'contact.title': 'Contact',
    'contact.intro': 'The best way to reach me:',
    'blog.title': 'Blog',
  },
  es: {
    'nav.about': 'Acerca',
    'nav.blog': 'Blog',
    'nav.contact': 'Contacto',
    'meta.description': 'Temo Ojeda — datos, software y agaves.',
    'home.tagline': 'Datos, software y agaves.',
    'work.title': 'Proyectos seleccionados',
    'work.barbechero': 'Barbechero',
    'work.barbechero.description': 'Hice una guía bilingüe del mezcal de mi familia. Cada lote tiene una página sobre el agave, la tierra donde creció y la persona que lo destiló.',
    'work.maza': 'Daily Cash en Maza',
    'work.maza.description': 'Desarrollé el sistema que calculaba los intereses del ahorro, los abonaba a cada cuenta y avisaba a los clientes cuando recibían el depósito.',
    'work.lyft': 'Datos en tiempo real en Lyft',
    'work.lyft.description': 'Desarrollé procesos que convertían la actividad de pasajeros y conductores en señales para ajustar tarifas e incentivos en tiempo real.',
    'work.stripe': 'Vistas previas en Stripe',
    'work.stripe.description': 'Durante mis prácticas, actualicé el sistema que activaba funciones y creé una herramienta para que el equipo pudiera previsualizar cambios en el Dashboard.',
    'nav.language': 'Switch to English',
    'nav.theme': 'Cambiar tema',
    'about.title': 'Acerca',
    'about.p1':
      'Soy Temo. Paso la mayor parte de mi tiempo trabajando con datos y software, y casi ' +
      'todo el resto alrededor de los agaves: cultivándolos, aprendiendo sobre ellos ' +
      'y apreciando lo que podemos hacer con ellos.',
    'about.p2':
      'Actualmente soy ingeniero de software en Spotify. Antes estuve en Lyft, trabajando ' +
      'en infraestructura de datos y funcionalidades de ML en tiempo real, y en Maza, una ' +
      'startup de fintech como ingeniero de producto.',
    'about.p3':
      'Este sitio es el punto medio: notas sobre datos e ingeniería, y algún ' +
      'que otro post del mundo agavero.',
    'contact.title': 'Contacto',
    'contact.intro': 'La mejor manera de contactarme:',
    'blog.title': 'Blog',
  },
} as const;

export type Lang = keyof typeof ui;

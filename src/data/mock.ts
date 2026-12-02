export interface Club {
  name: string;
  category: string;
  members: number;
  nextActivity: {
    title: string;
    day: string;
    date: string;
    time: string;
    location: string;
  };
}

export const CLUB: Club = {
  name: 'Padel Social SD',
  category: 'Comunidad deportiva',
  members: 128,
  nextActivity: {
    title: 'Encuentro de pádel',
    day: 'Sábado',
    date: '09',
    time: '9:00 AM',
    location: 'Cancha 2 · Padel Social SD',
  },
};

export interface Rule {
  id: number;
  title: string;
  summary: string;
  content: string[];
  keyPoints?: string[];
}

export const RULES: Rule[] = [
  {
    id: 1,
    title: 'Respeto y convivencia',
    summary: 'La base de todo lo que hacemos en el club.',
    content: [
      'Tratamos a cada persona con respeto, independientemente de su nivel de juego, experiencia o rol dentro de la comunidad.',
      'Los espacios del club son compartidos: cuidamos el lenguaje, la puntualidad y la actitud para que todos se sientan bienvenidos.',
    ],
  },
  {
    id: 2,
    title: 'Puntualidad',
    summary: 'Respetar el tiempo de los demás también es jugar en equipo.',
    content: [
      'Llegamos a la cancha al menos diez minutos antes del inicio de cada actividad para calentar y organizar los turnos.',
      'Si surge un imprevisto, avisamos con antelación por el canal del club para que el grupo pueda reorganizarse.',
    ],
  },
  {
    id: 3,
    title: 'Juego limpio',
    summary: 'Competimos con intensidad, pero siempre con honestidad.',
    content: [
      'Cantamos las pelotas dudosas con honestidad y respetamos las decisiones de los compañeros y del equipo rival.',
      'Ganar no justifica faltar al respeto. La deportividad está por encima del resultado.',
    ],
  },
  {
    id: 4,
    title: 'Trabajo en equipo',
    summary: 'Cómo jugamos, decidimos y nos apoyamos dentro y fuera de la cancha.',
    content: [
      'En CodexClub entendemos el trabajo en equipo como la disposición de cada miembro a poner el objetivo colectivo por delante del protagonismo individual.',
      'Durante los encuentros, cada jugador cuida la rotación, comunica sus decisiones y acompaña a quien necesita apoyo. Los desacuerdos se resuelven con diálogo y respeto, nunca con gestos o comentarios despectivos.',
      'Al finalizar la actividad, el equipo dedica unos minutos a reconocer lo que funcionó y a proponer una mejora concreta para la próxima vez.',
    ],
    keyPoints: [
      'Rota con tus compañeros y avisa antes de cambiar de pareja.',
      'Comparte el marcador y celebra los puntos del equipo.',
      'Cierra cada encuentro con un agradecimiento y una mejora.',
    ],
  },
  {
    id: 5,
    title: 'Uso de instalaciones',
    summary: 'Cuidamos el espacio que nos reúne.',
    content: [
      'Dejamos las canchas y zonas comunes en las mismas condiciones en las que nos gustaría encontrarlas.',
      'El material del club se comparte y se devuelve en su lugar. Cualquier desperfecto se comunica para poder repararlo a tiempo.',
    ],
  },
];

export interface Member {
  id: string;
  name: string;
  initials: string;
  role: string;
  tone: 'green' | 'blue' | 'navy';
}

export const MEMBERS: Member[] = [
  {
    id: 'carlos',
    name: 'Carlos Martínez',
    initials: 'CM',
    role: 'Jugador · Nivel 4',
    tone: 'blue',
  },
  {
    id: 'laura',
    name: 'Laura Pérez',
    initials: 'LP',
    role: 'Capitana de equipo',
    tone: 'green',
  },
  {
    id: 'andres',
    name: 'Andrés Gómez',
    initials: 'AG',
    role: 'Miembro nuevo',
    tone: 'navy',
  },
];

export interface Activity {
  id: string;
  title: string;
  date: string;
  meta: string;
  type: string;
  tone: 'green' | 'blue' | 'navy';
}

export const RECENT_ACTIVITIES: Activity[] = [
  {
    id: 'activity-1',
    title: 'Encuentro de pádel',
    date: 'Sábado, 9:00 AM',
    meta: 'Cancha 2',
    type: 'Asistencia',
    tone: 'green',
  },
  {
    id: 'activity-2',
    title: 'Clínica de técnica',
    date: 'Miércoles, 7:00 PM',
    meta: 'Cancha 1',
    type: 'Clínica',
    tone: 'blue',
  },
  {
    id: 'activity-3',
    title: 'After match',
    date: 'Viernes, 8:30 PM',
    meta: 'Terraza del club',
    type: 'Social',
    tone: 'navy',
  },
];

export const MCP_LINK = 'https://mcp.codexclub.app/clubs/padel-social-sd';
export const MCP_LINK_LABEL = 'mcp.codexclub.app/padel-social-sd';

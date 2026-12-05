/**
 * Casos de estudio de la tesis doctoral (UNAM, 2026).
 *
 * Todo lo que hay en este archivo está reportado en la tesis: corpus en
 * Metodología (Tabla «Corpus de la fase de evaluación colectiva») y fases en
 * Resultados (§ «Profundización de los casos»). No son grabaciones de las
 * sesiones ni métricas calculadas por la plataforma: no añadir aquí cifras que
 * la tesis no contenga.
 */

export interface ThesisCasePhase {
  name: string;
  minutes: string;
  summary: string;
}

export interface ThesisCaseStudy {
  id: string;
  caseNumber: 1 | 2 | 3;
  work: string;
  aesthetic: string;
  modality: 'Presencial' | 'En línea';
  venue: string;
  date: string;
  participants: string;
  durationMinutes: number;
  network: string;
  phases: ThesisCasePhase[];
  emergentRoles: string[];
  source: string;
}

export const THESIS_SOURCE_NOTE =
  'Datos reportados en la tesis doctoral (UNAM, 2026). No son grabaciones de las sesiones ni métricas calculadas por la plataforma.';

export const THESIS_CORPUS_SUMMARY = {
  period: 'noviembre de 2025',
  workshopArtists: 15,
  activeParticipants: 20,
  writtenSurveys: 20,
  videoInterviews: 12,
  source: 'Tesis, cap. Metodología, tabla «Corpus de la fase de evaluación colectiva».',
};

export const THESIS_CASE_STUDIES: ThesisCaseStudy[] = [
  {
    id: 'tesis-caso-1-muro',
    caseNumber: 1,
    work: 'El Muro',
    aesthetic: 'Estética de la saturación',
    modality: 'Presencial',
    venue: 'CEAM, Conservatorio Estatal de Moscú',
    date: '12 de noviembre de 2025',
    participants: '6 activos (de 12 asistentes)',
    durationMinutes: 30,
    network: 'Público en sala (CEAM); el autor coordinó a distancia desde Nanjing',
    phases: [
      {
        name: 'Divergencia caótica',
        minutes: '0–8',
        summary:
          'Creación masiva de objetos (pirámides FM y cubos AM): más de 80 objetos en los primeros 5 minutos; el espectro se satura.',
      },
      {
        name: 'Sincronización de fase',
        minutes: '8–15',
        summary:
          'Organización no verbal: los agudos se desplazan a la periferia y los graves se concentran en el origen.',
      },
      {
        name: 'Estado estacionario',
        minutes: '15–25',
        summary:
          'Cristaliza el «Muro»: ruido filtrado, modulación de anillo y batimientos; se modula entrando y saliendo de las zonas de reverberación.',
      },
      {
        name: 'Colapso crítico',
        minutes: '25–30',
        summary:
          'Un participante elimina los osciladores centrales; la densidad cae a cero y la sesión termina en silencio.',
      },
    ],
    emergentRoles: ['Polinizadores (reorganizan los agudos hacia la periferia)', 'Saboteador (borra el centro y cierra la pieza)'],
    source: 'Tesis, cap. Resultados, § Caso 1.',
  },
  {
    id: 'tesis-caso-2-totem',
    caseNumber: 2,
    work: 'El Tótem',
    aesthetic: 'Estética ritual',
    modality: 'En línea',
    venue: 'Taller Diáspora: Bogotá, Ciudad de México, Berlín y Nanjing',
    date: 'noviembre de 2025',
    participants: '6',
    durationMinutes: 35,
    network: 'Red intercontinental, latencia de hasta 240 ms',
    phases: [
      {
        name: 'Divergencia caótica',
        minutes: '0–5',
        summary: 'La latencia impide coordinar pulsos; frustración inicial y dispersión.',
      },
      {
        name: 'Sincronización de fase',
        minutes: '5–12',
        summary: 'Se abandona el eje del tiempo por el eje de la altura (Y): los objetos se apilan.',
      },
      {
        name: 'Estado estacionario',
        minutes: '12–28',
        summary:
          'Emerge el «Tótem»: drones graves en la base, secuencias modales con afinaciones tradicionales colombianas en medio, nubes granulares arriba. Para oírlo completo hay que volar a lo largo del tótem.',
      },
      {
        name: 'Colapso crítico',
        minutes: '28–35',
        summary: 'El retardo acumulado en la sincronización lleva a desactivar los audios de forma consensuada.',
      },
    ],
    emergentRoles: ['Estratos por lugar: México en la base, Bogotá en medio, Berlín y Nanjing arriba'],
    source: 'Tesis, cap. Resultados, § Caso 2.',
  },
  {
    id: 'tesis-caso-3-jardin',
    caseNumber: 3,
    work: 'El Jardín',
    aesthetic: 'Estética del vacío',
    modality: 'Presencial',
    venue: 'Universidad de las Artes de Nanjing (NUA)',
    date: 'noviembre de 2025',
    participants: '8',
    durationMinutes: 35,
    network: 'Red local',
    phases: [
      {
        name: 'Divergencia caótica',
        minutes: '0–10',
        summary: 'Creación mínima (menos de 5 objetos): el grupo navega en silencio y escucha.',
      },
      {
        name: 'Sincronización de fase',
        minutes: '10–18',
        summary: 'Cada participante reclama un área amplia y coloca un solo objeto, lejos de los demás.',
      },
      {
        name: 'Estado estacionario',
        minutes: '18–30',
        summary:
          'Archipiélago de sonido: islas separadas por silencio, que funciona como vacío (Ma). Componer es viajar de una isla a otra.',
      },
      {
        name: 'Colapso crítico',
        minutes: '30–35',
        summary: 'Desconexión gradual; las islas quedan guardadas en la base de datos.',
      },
    ],
    emergentRoles: [],
    source: 'Tesis, cap. Resultados, § Caso 3.',
  },
];

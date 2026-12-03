export const VOICE_CLIPS = {
  enabled: true,
  basePath: './audio',
  format: 'mp3', // 'mp3' oder 'm4a'
  completeFile: '10-complete',
};

export const EXERCISES = [
  {
    id: 'lymphatic-hops',
    name: 'Lymphatic Hops',
    cue: 'Locker auf den Fußballen federn, Arme entspannt ausschütteln.',
    image: './images/01-lymphatic-hops.jpg',
    audioFile: '01-lymphatic-hops',
    isometric: false,
    video: null,
  },
  {
    id: 'body-waves',
    name: 'Body Waves',
    cue: 'Nach vorn beugen, Arme zurück – dann wellenförmig aufrichten.',
    image: './images/02-body-waves.jpg',
    audioFile: '02-body-waves',
    isometric: false,
    video: null,
  },
  {
    id: 'trunk-twists',
    name: 'Trunk Twists',
    cue: 'Knie weich, Oberkörper drehen, Arme locker mitschwingen.',
    image: './images/03-trunk-twists.jpg',
    audioFile: '03-trunk-twists',
    isometric: false,
    video: null,
  },
  {
    id: 'arm-waves',
    name: 'Arm Waves',
    cue: 'Arme im Wechsel weich über den Kopf heben und senken.',
    image: './images/04-arm-waves.jpg',
    audioFile: '04-arm-waves',
    isometric: false,
    video: null,
  },
  {
    id: 'dead-arms',
    name: 'Dead Arms',
    cue: 'Schultern lösen – aus der Hüfte drehen, Arme passiv pendeln.',
    image: './images/05-dead-arms.jpg',
    audioFile: '05-dead-arms',
    isometric: false,
    video: null,
  },
  {
    id: 'golf-swings',
    name: 'Golf Swings',
    cue: 'Hüfte und Ferse eindrehen, Arme diagonal nach oben schwingen.',
    image: './images/06-golf-swings.jpg',
    audioFile: '06-golf-swings',
    isometric: false,
    video: null,
  },
  {
    id: 'marches',
    name: 'Marches',
    cue: 'Auf der Stelle marschieren, Knie hoch und Arme weit öffnen.',
    image: './images/07-marches.jpg',
    audioFile: '07-marches',
    isometric: false,
    video: null,
  },
  {
    id: 'ballet-squats',
    name: 'Ballet Squats',
    cue: 'Breiter Stand, großer Armkreis über Kopf und tief in die Plié-Beuge.',
    image: './images/08-ballet-squats.jpg',
    audioFile: '08-ballet-squats',
    isometric: false,
    video: null,
  },
  {
    id: 'horseback-stance',
    name: 'Horseback Stance',
    cue: 'Tiefer, breiter Reiterstand, Knie nach außen, Hände vor der Brust.',
    image: './images/09-horseback-stance.jpg',
    audioFile: '09-horseback-stance',
    isometric: true,
    video: null,
  },
];

export function getExerciseAudioUrl(exercise) {
  if (!VOICE_CLIPS.enabled || !exercise?.audioFile) return null;
  return `${VOICE_CLIPS.basePath}/${exercise.audioFile}.${VOICE_CLIPS.format}`;
}

export function getCompleteAudioUrl() {
  if (!VOICE_CLIPS.enabled || !VOICE_CLIPS.completeFile) return null;
  return `${VOICE_CLIPS.basePath}/${VOICE_CLIPS.completeFile}.${VOICE_CLIPS.format}`;
}

export const DEFAULT_SETTINGS = {
  workSeconds: 60,
  restSeconds: 4,
  soundEnabled: true,
  voiceEnabled: true,
};

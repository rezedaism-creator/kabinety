export const lesson = {
  id: 'test-fr',
  date: '2026-12-10',
  title: 'Le petit déjeuner',
  subtitle: '',
  book: '',
  art: 'house',
  vocab: [['le pain', 'хлеб'], ['le lait', 'молоко']],
  topics: [{
    id: 'present', title: 'Настоящее время', rules: ['Je mange, tu manges. Je bois, tu bois.'],
    examples: [['Je mange du pain.', 'Я ем хлеб.'], ['Tu bois du lait.', 'Вы пьёте молоко.']],
    exercises: [],
  }],
  vocabularyExercises: [],
  errors: [],
  final: { title: '', paragraphs: [], gaps: [] },
  warmup: {
    title: 'Разминка',
    instruction: 'Выполните шесть заданий на слова и формы глаголов.',
    items: [
      { q: 'Выберите слово «хлеб».', options: ['le pain', 'le lait'], answers: ['le pain'] },
      { q: 'Как переводится le lait?', options: ['хлеб', 'молоко'], answers: ['молоко'] },
      { q: 'Соберите фразу «Я ем хлеб».', pieces: ['Je mange', 'du pain.'], answers: ['Je mange du pain.'] },
      { q: 'Tu ___ du lait.', options: ['manges', 'bois'], answers: ['bois'] },
      { q: 'Je ___ du pain.', answers: ['mange'], explanation: 'С je пишется mange.' },
      { q: 'Tu ___ du pain.', options: ['mange', 'manges'], answers: ['manges'] },
    ],
  },
};

const { warmup, ...ordinary } = lesson;
export const ordinaryLesson = { ...ordinary, id: 'test-ordinary', title: 'Le pain et le lait' };

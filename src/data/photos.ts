/**
 * Stand-in portraits, made by an AI image model from a short description (an
 * age, clothes for the job, a cream background) and never from anyone's
 * likeness: they are not photos of the real people. Each is
 * `public/people/<id>.jpg`; drop a real photo in under the same name to
 * replace one.
 */
export const WITH_PHOTO: ReadonlySet<string> = new Set<string>([
  'an',
  'chanqijun',
  'chewyingtian',
  'chloe',
  'chweehuining',
  'danzeltan',
  'davy',
  'desmondchang',
  'eddielee',
  'engellahii',
  'eunice',
  'farah-izzati',
  'fonghaobin',
  'gohmeeling',
  'gohzixuan',
  'imran',
  'ivvi',
  'jason-wong',
  'kelly',
  'khookwoktsu',
  'kim',
  'kokchewling',
  'leekwansern',
  'limyongkent',
  'limzhixuan',
  'lookpohlei',
  'loong',
  'low',
  'ngmengxiang',
  'nur-aina',
  'quahchuen',
  'sayzhengqiang',
  'shannesslow',
  'siew-fang',
  'siewziching',
  'tan-mei-xin',
  'tangwinnie',
  'tanjiwei',
  'tanshimin',
  'teokoknian',
  'thongguehling',
  'vins',
  'yapboonming',
  'yongsetyee',
])

export const photoOf = (id?: string): string | undefined =>
  id && WITH_PHOTO.has(id) ? `${import.meta.env.BASE_URL}people/${id}.jpg` : undefined

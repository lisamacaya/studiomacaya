// Codes and dimensions follow the desktop review sheets. Reserve the image
// space before lazy loading so a return visit lands on the same design.
export type Design = {
  code: string
  title: string
  width: number
  height: number
}

type Study = [code: string, title: string, height: number]
function studies(title: string, width: number, rows: Study[]) {
  return {
    title,
    designs: rows.map(([code, title, height]) => ({ code, title, width, height })),
  }
}

export const groups = [
  studies('The website', 1440, [
    ['S1', 'Current website', 900],
    ['S2', 'Original wordmark', 900],
    ['S3', 'Room', 900],
    ['S4', 'Threshold', 1000],
    ['S5', 'Threshold in motion', 900],
  ]),
  studies('Early studies', 1320, [
    ['P01', 'Four o’clock', 925],
    ['P02', 'The sample table', 905],
    ['P03', 'Room index', 858],
    ['P04', 'A letter from Lisa', 903],
    ['P04A', 'The clay spread', 850],
    ['P04B', 'A pair of rooms', 850],
    ['P04C', 'The kitchen arch', 850],
    ['P05', 'Room for living', 968],
    ['P06', 'Made of', 1124],
    ['P07', 'A day at home', 472],
    ['P08', 'Sightline', 1023],
    ['P09', 'Monograph', 827],
  ]),
  studies('Further directions', 1280, [
    ['W1', 'The piano stays', 832],
    ['W2', 'Save the tile!', 805],
    ['W3', 'The Ensemble', 768],
    ['W4', 'Instructions for a Room', 801],
    ['W5', 'The Vantage', 626],
    ['W6', 'The Director’s Cut', 762],
    ['W7', 'Myriorama', 996],
    ['W8', 'Stet', 710],
    ['T1', 'Elevations in Matter', 682],
    ['T2', 'Before the Photograph', 823],
    ['T3', 'Rooms Before They Exist', 800],
    ['T4', 'Before Form', 786],
  ]),
  ...[1, 2, 3, 4].map(round => ({
    title: 'Round ' + round,
    designs: Array.from('ABCDEFGHIJKL', letter => ({
      code: round === 1 ? letter : round + letter,
      title: '',
      width: 1440,
      height: 900,
    })),
  })),
]
export const designs: Design[] = groups.flatMap(group => group.designs)
export const imagePath = (code: string) => '/review/images/' + code + '.jpg'

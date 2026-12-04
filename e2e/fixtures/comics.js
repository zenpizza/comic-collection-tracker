// The test user's collection (COM-58): 14 series, enough to scroll the title
// list, with creators shared across series for the creator views. No covers
// and no ComicVine ids, so opening a comic never calls ComicVine.

const credit = (name, ...roles) => ({ name, roles })

const run = (series, publisher, year, issues, credits) =>
  issues.map((issueNumber) => ({ series, publisher, year, issueNumber: String(issueNumber), credits }))

export const FIXTURE_COMICS = [
  ...run('Thor', 'Marvel', 1983, [337, 338, 340, 341], [credit('Walt Simonson', 'writer', 'artist')]),
  ...run('X-Factor', 'Marvel', 1986, [10, 11, 12], [credit('Louise Simonson', 'writer'), credit('Walt Simonson', 'penciler')]),
  ...run('The Uncanny X-Men', 'Marvel', 1980, [137, 138, 139, 140, 141], [credit('Chris Claremont', 'writer'), credit('John Byrne', 'penciler'), credit('Terry Austin', 'inker')]),
  ...run('The New Mutants', 'Marvel', 1983, [1, 2, 3], [credit('Chris Claremont', 'writer'), credit('Bob McLeod', 'penciler')]),
  ...run('Daredevil', 'Marvel', 1982, [181, 182, 183, 184, 185], [credit('Frank Miller', 'writer', 'penciler'), credit('Klaus Janson', 'inker')]),
  ...run('Batman', 'DC Comics', 1987, [404, 405, 406, 407], [credit('Frank Miller', 'writer'), credit('David Mazzucchelli', 'artist')]),
  ...run('Fantastic Four', 'Marvel', 1981, [232, 233, 234, 235], [credit('John Byrne', 'writer', 'penciler')]),
  ...run('Alpha Flight', 'Marvel', 1983, [1, 2, 3], [credit('John Byrne', 'writer', 'penciler')]),
  ...run('Power Pack', 'Marvel', 1984, [1, 2], [credit('Louise Simonson', 'writer'), credit('June Brigman', 'penciler')]),
  ...run('Moon Knight', 'Marvel', 1980, [1, 2], [credit('Doug Moench', 'writer'), credit('Bill Sienkiewicz', 'artist')]),
  ...run('Elektra: Assassin', 'Marvel', 1986, [1, 2], [credit('Frank Miller', 'writer'), credit('Bill Sienkiewicz', 'artist')]),
  // Looked up, nobody credited
  ...run('Star Wars', 'Marvel', 1977, [1], []),
  // Never looked up
  ...run('Advanced Radioactive Black Belt Hamsters', 'Eclipse', 1986, [7], null),
  ...run('Akira', 'Epic', 1988, [1], null),
]

export const FIXTURE_SERIES_COUNT = new Set(FIXTURE_COMICS.map((c) => c.series)).size

export const fixtureKey = (c) => `${c.series.toLowerCase()}|${String(c.issueNumber).toLowerCase()}`

import { blankPerson } from "./tree";
import type { Person, Tree } from "./types";

type Seed = Partial<Person> & { id: string };

const seeds: Seed[] = [
  // Generation 1
  { id: "arthur", firstName: "Arthur", lastName: "Bennett", secondLastName: "Ward", gender: "male", birthDate: "1921-03-14", deathDate: "1998-11-02", birthPlace: "York, England", partnerIds: ["eleanor"], notes: "Carpenter. Built the family house on Elm Street by hand." },
  { id: "eleanor", firstName: "Eleanor", lastName: "Hayes", secondLastName: "Clark", gender: "female", birthDate: "1924-07-30", deathDate: "2011-01-19", birthPlace: "Leeds, England", partnerIds: ["arthur"], notes: "Taught piano for over forty years." },
  { id: "henry", firstName: "Henry", lastName: "Lowell", secondLastName: "Price", gender: "male", birthDate: "1926-02-08", deathDate: "2004-06-21", birthPlace: "Boston, USA", partnerIds: ["margaret"] },
  { id: "margaret", firstName: "Margaret", lastName: "Reed", secondLastName: "Moore", gender: "female", birthDate: "1929-10-12", deathDate: "2015-09-03", birthPlace: "Portland, USA", partnerIds: ["henry"] },

  // Generation 2
  { id: "robert", firstName: "Robert", lastName: "Bennett", secondLastName: "Hayes", gender: "male", birthDate: "1948-05-22", birthPlace: "York, England", parentIds: ["arthur", "eleanor"], partnerIds: ["susan"] },
  { id: "susan", firstName: "Susan", lastName: "Lowell", secondLastName: "Reed", gender: "female", birthDate: "1950-09-17", birthPlace: "Boston, USA", parentIds: ["henry", "margaret"], partnerIds: ["robert"], notes: "Met Robert at a conference in Edinburgh." },
  { id: "catherine", firstName: "Catherine", lastName: "Bennett", secondLastName: "Hayes", gender: "female", birthDate: "1951-12-01", birthPlace: "York, England", parentIds: ["arthur", "eleanor"], partnerIds: ["david"] },
  { id: "david", firstName: "David", lastName: "Ortiz", secondLastName: "Navarro", gender: "male", birthDate: "1949-04-04", birthPlace: "Seville, Spain", partnerIds: ["catherine"] },
  { id: "james", firstName: "James", lastName: "Bennett", secondLastName: "Hayes", gender: "male", birthDate: "1955-08-09", deathDate: "2020-03-28", birthPlace: "York, England", parentIds: ["arthur", "eleanor"], partnerIds: ["helen", "clara"], partnerStatus: { helen: "divorced" }, notes: "Sailed around the world twice." },
  { id: "helen", firstName: "Helen", lastName: "Moss", secondLastName: "Grant", gender: "female", birthDate: "1957-02-27", birthPlace: "Bristol, England", partnerIds: ["james"], partnerStatus: { james: "divorced" }, notes: "Married James in 1980; divorced in 1989." },
  { id: "clara", firstName: "Clara", lastName: "Vidal", secondLastName: "Soler", gender: "female", birthDate: "1960-05-06", birthPlace: "Valencia, Spain", partnerIds: ["james"] },

  // Generation 3
  { id: "michael", firstName: "Michael", lastName: "Bennett", secondLastName: "Lowell", gender: "male", birthDate: "1975-02-11", birthPlace: "London, England", parentIds: ["robert", "susan"], partnerIds: ["priya"] },
  { id: "priya", firstName: "Priya", lastName: "Shah", secondLastName: "Mehta", gender: "female", birthDate: "1977-06-25", birthPlace: "Mumbai, India", partnerIds: ["michael"] },
  { id: "laura", firstName: "Laura", lastName: "Bennett", secondLastName: "Lowell", gender: "female", birthDate: "1978-10-03", birthPlace: "London, England", parentIds: ["robert", "susan"] },
  { id: "sofia", firstName: "Sofia", lastName: "Ortiz", secondLastName: "Bennett", gender: "female", birthDate: "1980-01-15", birthPlace: "Madrid, Spain", parentIds: ["catherine", "david"], partnerIds: ["ethan"] },
  { id: "ethan", firstName: "Ethan", lastName: "Clarke", secondLastName: "Doyle", gender: "male", birthDate: "1979-11-30", birthPlace: "Dublin, Ireland", partnerIds: ["sofia"] },
  { id: "daniel", firstName: "Daniel", lastName: "Ortiz", secondLastName: "Bennett", gender: "male", birthDate: "1983-07-19", birthPlace: "Madrid, Spain", parentIds: ["catherine", "david"] },

  { id: "tom", firstName: "Tom", lastName: "Bennett", secondLastName: "Moss", gender: "male", birthDate: "1982-08-14", birthPlace: "Bristol, England", parentIds: ["james", "helen"] },

  // Generation 4
  { id: "oliver", firstName: "Oliver", lastName: "Bennett", secondLastName: "Shah", gender: "male", birthDate: "2005-04-02", birthPlace: "London, England", parentIds: ["michael", "priya"] },
  { id: "maya", firstName: "Maya", lastName: "Bennett", secondLastName: "Shah", gender: "female", birthDate: "2008-09-12", birthPlace: "London, England", parentIds: ["michael", "priya"] },
  { id: "ava", firstName: "Ava", lastName: "Clarke", secondLastName: "Ortiz", gender: "female", birthDate: "2011-03-08", birthPlace: "Dublin, Ireland", parentIds: ["sofia", "ethan"] },
  { id: "leo", firstName: "Leo", lastName: "Clarke", secondLastName: "Ortiz", gender: "male", birthDate: "2014-12-20", birthPlace: "Dublin, Ireland", parentIds: ["sofia", "ethan"] },
];

export function sampleTree(): Tree {
  return {
    name: "The Bennett Family",
    people: Object.fromEntries(seeds.map((s) => [s.id, blankPerson(s.id, s)])),
  };
}
